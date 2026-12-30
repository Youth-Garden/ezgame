import { BALL_RADIUS, PLAY_AREA, POCKETS } from "./bida-physics";
import { BidaBall } from "../types";
import { CushionSide, type ShotReport } from "../types/match";
import {
  JAW_CONTACT_DISTANCE,
  JAW_TIPS,
  LEFT_RIGHT_SEGMENTS,
  TOP_BOTTOM_SEGMENTS,
} from "./bida-rails";
import { createShotRecorder } from "./bida-shot-recorder";
import type { SimulationStepResult } from "./bida-simulation";

/**
 * Custom pool physics engine (replaces the generic matter-js simulation).
 *
 * Model follows pooltool / Dr. Dave (Han 2005) billiards physics, scaled to
 * table pixels (~280 px per metre):
 * - Each ball is either SLIDING (contact-point slip u != 0) or ROLLING.
 *   Sliding friction decelerates the centre at SLIDING_DECEL and torques the
 *   spin so slip dies at (7/2) * SLIDING_DECEL; a centre-hit ball therefore
 *   reaches pure rolling at exactly 5/7 of its initial speed.
 * - Rolling resistance is a CONSTANT deceleration (ROLLING_DECEL), so balls
 *   stop in finite time/distance instead of creeping asymptotically.
 * - Ball-ball collisions exchange normal velocity components with restitution
 *   E_BALL plus a small friction "throw" impulse; spin is unchanged.
 * - Cushions reflect the normal component with E_CUSHION; a friction impulse
 *   acts on the tangential contact slip (centre tangential velocity plus the
 *   wz surface term, whose sign flips between opposite cushions), capped by
 *   the (2/7) grip limit for I = (2/5) m R^2, and torques wz accordingly.
 * - Fixed timestep: step() advances exactly 1/60 s as 4 substeps of 1/240 s,
 *   so the simulation is deterministic and frame-rate independent.
 *
 * SLIDING_DECEL / ROLLING_DECEL below were tuned for game feel by scripted
 * simulation measurement (free rolls, stun/follow/draw, break, throw);
 * bida-tuning.test.ts pins the measured behaviour so retunes stay honest.
 */
export const BIDA_PHYSICS_CONSTANTS = {
  SUBSTEP_HZ: 240,
  STEP_HZ: 60,
  /** Sliding friction deceleration, px/s^2 (~ mu_s * g, mu_s ~ 0.16). */
  SLIDING_DECEL: 450,
  /** Rolling resistance deceleration, px/s^2 (~ mu_r * g, mu_r ~ 0.035 at this scale). */
  ROLLING_DECEL: 95,
  /** Ball-ball coefficient of restitution (pooltool default 0.95). */
  E_BALL: 0.95,
  /** Cushion coefficient of restitution (real cushions 0.75-0.85). */
  E_CUSHION: 0.8,
  /** Ball-ball friction (throw) coefficient. */
  MU_THROW: 0.05,
  /** Cushion friction coefficient (Han 2005; real rails ~0.14-0.2). */
  MU_CUSHION: 0.2,
  /** Below this rolling speed (px/s) a ball is snapped to a full stop. */
  STOP_SPEED: 8,
  /** Cue ball speed at power = 100, px/s. */
  MAX_SHOT_SPEED: 1650,
  /**
   * Linear decay of standing spin wz, rad/s per second. Han spinning
   * friction gives a constant angular deceleration (5 * mu_sp * g) / (2R);
   * 10 rad/s^2 at this scale is mu_sp ~ 0.02 — deliberately slow so english
   * survives the trip to a cushion.
   */
  SPIN_DECAY_Z: 10,
  /** Standing spin at |englishX| = 1, rad/s. */
  SIDE_SPIN_MAX: 30,
};

export type BidaPhysicsConstants = typeof BIDA_PHYSICS_CONSTANTS;

export interface PoolSimulation {
  step: () => SimulationStepResult;
  applyShot: (
    cueAngle: number,
    power: number,
    englishX?: number,
    englishY?: number,
  ) => void;
  syncBallPositions: (balls: BidaBall[]) => void;
  /** Teleport a ball (e.g. ball-in-hand), zeroing velocity and spin. */
  placeBall: (ballId: number, x: number, y: number) => void;
  /** What happened since `applyShot`, for the rules (AC-35). */
  getShotReport: () => ShotReport;
  destroy: () => void;
}

export interface BallState {
  id: number;
  x: number;
  y: number;
  /** Velocity, px/s. */
  vx: number;
  vy: number;
  /** Angular velocity about the in-plane x/y axes, rad/s. */
  wx: number;
  wy: number;
  /** Angular velocity about the vertical axis (side spin), rad/s. */
  wz: number;
  pocketed: boolean;
  /** Accumulated rolling angle for rendering, radians. */
  renderAngle: number;
}

/**
 * How long ago two overlapping balls first touched, from their straight paths
 * in this substep. Null when they do not overlap or are moving apart.
 */
function getTimeSinceContact(
  first: Pick<BallState, "x" | "y" | "vx" | "vy">,
  second: Pick<BallState, "x" | "y" | "vx" | "vy">,
  contactDistance: number,
): number | null {
  const offsetX = second.x - first.x;
  const offsetY = second.y - first.y;
  const velocityX = second.vx - first.vx;
  const velocityY = second.vy - first.vy;
  const overlapTerm = offsetX ** 2 + offsetY ** 2 - contactDistance ** 2;
  const closing = offsetX * velocityX + offsetY * velocityY;
  if (overlapTerm >= 0 || closing >= 0) return null;
  const speedSquared = velocityX ** 2 + velocityY ** 2;
  // Solves |offset - velocity * time| = contactDistance for time > 0.
  return (
    (closing + Math.sqrt(closing ** 2 - speedSquared * overlapTerm)) /
    speedSquared
  );
}

function moveBall(ball: BallState, seconds: number): void {
  ball.x += ball.vx * seconds;
  ball.y += ball.vy * seconds;
}

export function createPoolSimulation(
  initialBalls: BidaBall[],
  options?: {
    constants?: Partial<BidaPhysicsConstants>;
    /** Read-only view after every substep, for physics tests. */
    onSubstep?: (balls: ReadonlyMap<number, Readonly<BallState>>) => void;
  },
): PoolSimulation {
  const C: BidaPhysicsConstants = {
    ...BIDA_PHYSICS_CONSTANTS,
    ...(options?.constants ?? {}),
  };
  const R = BALL_RADIUS;
  const substepsPerStep = Math.round(C.SUBSTEP_HZ / C.STEP_HZ);
  const dt = 1 / C.SUBSTEP_HZ;

  const balls = new Map<number, BallState>();
  initialBalls.forEach((b) => {
    balls.set(b.id, {
      id: b.id,
      x: b.x,
      y: b.y,
      // BidaBall velocities use the legacy px-per-frame (60 fps) semantics.
      vx: (b.vx ?? 0) * 60,
      vy: (b.vy ?? 0) * 60,
      wx: 0,
      wy: 0,
      wz: 0,
      pocketed: b.isPocketed,
      renderAngle: b.rotation ?? 0,
    });
  });

  const recorder = createShotRecorder();

  const slipOf = (b: BallState) => ({
    ux: b.vx - R * b.wy,
    uy: b.vy + R * b.wx,
  });

  /** Advance one ball's cloth interaction (slide/roll friction + spin). */
  const advanceBallOnCloth = (b: BallState) => {
    const { ux, uy } = slipOf(b);
    const slip = Math.hypot(ux, uy);
    // Slip removed per substep while sliding is (7/2) * SLIDING_DECEL * dt;
    // below that remainder the last of the slide ends within this substep.
    if (slip > C.SLIDING_DECEL * dt * 3.5) {
      // Both the friction force and its torque act along the UNIT slip
      // direction; using the raw slip vector here would over-torque the
      // spin by a factor of |u| and destabilise the integration.
      const uxu = ux / slip;
      const uyu = uy / slip;
      b.vx -= uxu * C.SLIDING_DECEL * dt;
      b.vy -= uyu * C.SLIDING_DECEL * dt;
      // Friction torque: d(omega)/dt = (5 * SLIDING_DECEL / (2R)) * (-uyu, uxu).
      // Sign verified analytically: a centre-hit ball (u = (v0, 0)) gains
      // forward rolling spin and reaches pure rolling at 5/7 * v0.
      const k = ((5 * C.SLIDING_DECEL) / (2 * R)) * dt;
      b.wx += -uyu * k;
      b.wy += uxu * k;
    } else {
      // Pure rolling: spin follows velocity, constant rolling deceleration.
      // The slip that is left costs the centre 2/7 of it. Setting the spin
      // without that would add energy (AC-26).
      b.vx -= (2 / 7) * ux;
      b.vy -= (2 / 7) * uy;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed <= C.STOP_SPEED) {
        b.vx = 0;
        b.vy = 0;
        b.wx = 0;
        b.wy = 0;
        b.wz = 0;
      } else {
        const newSpeed = Math.max(0, speed - C.ROLLING_DECEL * dt);
        const scale = newSpeed / speed;
        b.vx *= scale;
        b.vy *= scale;
        b.wx = -b.vy / R;
        b.wy = b.vx / R;
      }
    }

    // Standing spin decays linearly in both phases.
    if (b.wz !== 0) {
      const decay = C.SPIN_DECAY_Z * dt;
      b.wz = Math.abs(b.wz) <= decay ? 0 : b.wz - Math.sign(b.wz) * decay;
    }

    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.renderAngle += (Math.hypot(b.vx, b.vy) / R) * dt;
  };

  /**
   * Cushion friction impulse (Han 2005 rigid-body impact, per unit mass).
   * The tangential contact slip is s = v_t + sigma * R * wz, where sigma is
   * the sign of the wz surface velocity at the contact point (omega x r):
   * +1 for the top and right cushions, -1 for the bottom and left — opposite
   * cushions flip it. The impulse opposes s, is limited by friction
   * MU_CUSHION * (1 + E_CUSHION) * |v_n| and by the grip limit (2/7) * |s|
   * (the impulse that zeroes the contact slip for I = (2/5) m R^2), and it
   * torques the standing spin by sigma * (5 / (2R)) * jt.
   */
  const getCushionFriction = (contactSlip: number, normalSpeed: number) =>
    -Math.sign(contactSlip) *
    Math.min(
      C.MU_CUSHION * (1 + C.E_CUSHION) * normalSpeed,
      (2 / 7) * Math.abs(contactSlip),
    );

  const applyCushionFriction = (
    b: BallState,
    tangentIsX: boolean,
    sigma: 1 | -1,
    normalSpeed: number,
  ) => {
    const tangential = tangentIsX ? b.vx : b.vy;
    const contactSlip = tangential + sigma * R * b.wz;
    const impulse = getCushionFriction(contactSlip, normalSpeed);
    if (tangentIsX) b.vx += impulse;
    else b.vy += impulse;
    b.wz += sigma * ((5 / (2 * R)) * impulse);
  };

  /**
   * When the cue ball reaches several balls in one substep, the pair loop
   * below meets them in ID order. The rules need the one it touched first.
   */
  const recordFirstContact = (active: BallState[]) => {
    const cue = balls.get(0);
    if (!cue || cue.pocketed || recorder.getFirstContactBallId() !== null) {
      return;
    }
    let earliest: { ballId: number; timeAgo: number } | null = null;
    for (const ball of active) {
      if (ball.id === 0 || ball.pocketed) continue;
      const timeAgo = getTimeSinceContact(cue, ball, 2 * R);
      if (timeAgo !== null && (!earliest || timeAgo > earliest.timeAgo)) {
        earliest = { ballId: ball.id, timeAgo };
      }
    }
    if (earliest) {
      const elapsed = Math.min(earliest.timeAgo, dt);
      recorder.recordFirstContact(earliest.ballId, cue.x - cue.vx * elapsed);
    }
  };

  /**
   * Rounded cushion end at a pocket mouth: the same rebound and friction as a
   * straight cushion, but along the line from the jaw to the ball.
   */
  const bounceOffJaws = (b: BallState): boolean => {
    let hasBounced = false;
    for (const tip of JAW_TIPS) {
      const timeAgo = getTimeSinceContact(
        b,
        { x: tip.x, y: tip.y, vx: 0, vy: 0 },
        JAW_CONTACT_DISTANCE,
      );
      const rewind = timeAgo !== null && timeAgo <= dt ? timeAgo : 0;
      moveBall(b, -rewind);
      const dist = Math.hypot(b.x - tip.x, b.y - tip.y);
      if (timeAgo === null && dist >= JAW_CONTACT_DISTANCE) continue;
      const nx = (b.x - tip.x) / dist;
      const ny = (b.y - tip.y) / dist;
      const overlap = Math.max(0, JAW_CONTACT_DISTANCE - dist);
      b.x += nx * overlap;
      b.y += ny * overlap;

      const normalSpeed = -(b.vx * nx + b.vy * ny);
      if (normalSpeed > 0) {
        // Along this tangent the surface moves with +R * wz on every side.
        const tx = ny;
        const ty = -nx;
        const tangential = b.vx * tx + b.vy * ty;
        const impulse = getCushionFriction(tangential + R * b.wz, normalSpeed);
        const newNormal = normalSpeed * C.E_CUSHION;
        b.vx = newNormal * nx + (tangential + impulse) * tx;
        b.vy = newNormal * ny + (tangential + impulse) * ty;
        b.wz += (5 / (2 * R)) * impulse;
        recorder.recordCushion(b.id, tip.side, normalSpeed);
        hasBounced = true;
      }
      moveBall(b, rewind);
    }
    return hasBounced;
  };

  const substep = (
    pocketedIds: number[],
    flags: { hasCollisions: boolean },
  ) => {
    const active: BallState[] = [];
    balls.forEach((b) => {
      if (!b.pocketed) active.push(b);
    });

    active.forEach(advanceBallOnCloth);

    // Pockets: capture once the ball centre is well inside the mouth
    // (0.85 * radius, so a ball merely grazing the mouth edge or resting
    // against a rail near a pocket is not swallowed); once it has crossed
    // the cushion nose line inside a mouth (jaw drop) the capture radius
    // widens, and a ball that has escaped the play area entirely is always
    // collected by the nearest pocket. No magnet pull.
    for (const b of active) {
      const pastNose =
        b.x < PLAY_AREA.left ||
        b.x > PLAY_AREA.right ||
        b.y < PLAY_AREA.top ||
        b.y > PLAY_AREA.bottom;
      const escaped =
        b.x < PLAY_AREA.left - R ||
        b.x > PLAY_AREA.right + R ||
        b.y < PLAY_AREA.top - R ||
        b.y > PLAY_AREA.bottom + R;
      for (const pocket of POCKETS) {
        const dist = Math.hypot(b.x - pocket.x, b.y - pocket.y);
        if (
          dist < pocket.radius * 0.85 ||
          (pastNose && dist < pocket.radius * 1.35) ||
          (escaped && dist < pocket.radius * 2.0)
        ) {
          b.pocketed = true;
          pocketedIds.push(b.id);
          recorder.recordPocket(b.id, pocket.id);
          break;
        }
      }
    }

    recordFirstContact(active);

    // Ball-ball collisions (equal masses).
    for (let i = 0; i < active.length; i++) {
      const a = active[i];
      if (a.pocketed) continue;
      for (let j = i + 1; j < active.length; j++) {
        const c = active[j];
        if (c.pocketed) continue;
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const distSq = dx * dx + dy * dy;
        const minDist = 2 * R;
        if (distSq >= minDist * minDist || distSq === 0) continue;
        // Go back to the moment of contact. The line of centres of balls that
        // already overlap is wrong by up to 8 degrees on a fast cut.
        const timeAgo = getTimeSinceContact(a, c, minDist);
        const rewind = timeAgo !== null && timeAgo <= dt ? timeAgo : 0;
        moveBall(a, -rewind);
        moveBall(c, -rewind);
        const dist = Math.hypot(c.x - a.x, c.y - a.y);
        const nx = (c.x - a.x) / dist;
        const ny = (c.y - a.y) / dist;

        // Separate what overlap is left evenly along the line of centres.
        const overlap = Math.max(0, minDist - dist);
        a.x -= (nx * overlap) / 2;
        a.y -= (ny * overlap) / 2;
        c.x += (nx * overlap) / 2;
        c.y += (ny * overlap) / 2;

        const rvn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
        if (rvn >= 0) continue;

        flags.hasCollisions = true;
        // Only for a cue ball pushed into a ball by the separation above.
        if (a.id === 0) recorder.recordFirstContact(c.id, a.x);
        else if (c.id === 0) recorder.recordFirstContact(a.id, c.x);
        recorder.recordBallImpact(a.id, c.id, -rvn);

        // Normal impulse with restitution (per unit mass, equal masses).
        const jn = (-(1 + C.E_BALL) * rvn) / 2;
        a.vx -= jn * nx;
        a.vy -= jn * ny;
        c.vx += jn * nx;
        c.vy += jn * ny;

        // Throw: friction impulse along the tangent, capped so the relative
        // tangential velocity never reverses sign.
        const tx = -ny;
        const ty = nx;
        const rvt = (c.vx - a.vx) * tx + (c.vy - a.vy) * ty;
        if (rvt !== 0) {
          const jt =
            -Math.sign(rvt) * Math.min(C.MU_THROW * jn, Math.abs(rvt) / 2);
          a.vx -= jt * tx;
          a.vy -= jt * ty;
          c.vx += jt * tx;
          c.vy += jt * ty;
        }
        // Spin is intentionally unchanged by ball-ball contact (baseline).
        moveBall(a, rewind);
        moveBall(c, rewind);
      }
    }

    // Cushions: the PLAY_AREA edges along the straight segments, and a
    // rounded jaw at each end. Between two jaws nothing reflects.
    let cushionHit = false;
    for (const b of active) {
      if (b.pocketed) continue;
      const onTopBottom = TOP_BOTTOM_SEGMENTS.some(
        ([s0, s1]) => b.x >= s0 && b.x <= s1,
      );
      const onLeftRight = LEFT_RIGHT_SEGMENTS.some(
        ([s0, s1]) => b.y >= s0 && b.y <= s1,
      );

      if (onLeftRight && b.x - R < PLAY_AREA.left) {
        b.x = PLAY_AREA.left + R;
        if (b.vx < 0) {
          const normalSpeed = -b.vx;
          b.vx = normalSpeed * C.E_CUSHION;
          applyCushionFriction(b, false, -1, normalSpeed);
          cushionHit = true;
          recorder.recordCushion(b.id, CushionSide.LEFT, normalSpeed);
        }
      } else if (onLeftRight && b.x + R > PLAY_AREA.right) {
        b.x = PLAY_AREA.right - R;
        if (b.vx > 0) {
          const normalSpeed = b.vx;
          b.vx = -normalSpeed * C.E_CUSHION;
          applyCushionFriction(b, false, 1, normalSpeed);
          cushionHit = true;
          recorder.recordCushion(b.id, CushionSide.RIGHT, normalSpeed);
        }
      }

      if (onTopBottom && b.y - R < PLAY_AREA.top) {
        b.y = PLAY_AREA.top + R;
        if (b.vy < 0) {
          const normalSpeed = -b.vy;
          b.vy = normalSpeed * C.E_CUSHION;
          applyCushionFriction(b, true, 1, normalSpeed);
          cushionHit = true;
          recorder.recordCushion(b.id, CushionSide.TOP, normalSpeed);
        }
      } else if (onTopBottom && b.y + R > PLAY_AREA.bottom) {
        b.y = PLAY_AREA.bottom - R;
        if (b.vy > 0) {
          const normalSpeed = b.vy;
          b.vy = -normalSpeed * C.E_CUSHION;
          applyCushionFriction(b, true, -1, normalSpeed);
          cushionHit = true;
          recorder.recordCushion(b.id, CushionSide.BOTTOM, normalSpeed);
        }
      }
    }
    for (const b of active) {
      if (!b.pocketed && bounceOffJaws(b)) cushionHit = true;
    }
    if (cushionHit) flags.hasCollisions = true;
    recorder.endSubstep(active);
    options?.onSubstep?.(balls);
  };

  const step = (): SimulationStepResult => {
    const pocketedIds: number[] = [];
    const flags = { hasCollisions: false };
    for (let s = 0; s < substepsPerStep; s++) {
      substep(pocketedIds, flags);
    }
    recorder.endStep();

    let isStillMoving = false;
    balls.forEach((b) => {
      if (b.pocketed || isStillMoving) return;
      const { ux, uy } = slipOf(b);
      if (Math.hypot(b.vx, b.vy) > 0 || Math.hypot(ux, uy) > 1e-6) {
        isStillMoving = true;
      }
    });

    return {
      pocketedIds,
      hasCollisions: flags.hasCollisions,
      isStillMoving,
      firstContactBallId: recorder.getFirstContactBallId(),
      cushionHitAfterContact: recorder.hasCushionAfterContact(),
    };
  };

  const applyShot = (
    cueAngle: number,
    power: number,
    englishX: number = 0,
    englishY: number = 0,
  ) => {
    recorder.start(balls.values());

    const cue = balls.get(0);
    if (!cue || cue.pocketed) return;

    const v0 = (power / 100) * C.MAX_SHOT_SPEED;
    const dirX = Math.cos(cueAngle);
    const dirY = Math.sin(cueAngle);
    cue.vx = dirX * v0;
    cue.vy = dirY * v0;

    // Follow/draw: cue-tip offset o along the vertical, spin axis = k x v-hat.
    // englishY > 0 = follow (cule), englishY < 0 = draw. Offset 0.4R (englishY
    // = 0.8) is the natural-roll offset: the ball rolls immediately.
    const offset = englishY * 0.5 * R;
    const omegaMag = (5 * v0 * offset) / (2 * R * R);
    cue.wx = omegaMag * -dirY;
    cue.wy = omegaMag * dirX;

    // Side spin (english) about the vertical axis.
    cue.wz = englishX * C.SIDE_SPIN_MAX;
  };

  const syncBallPositions = (target: BidaBall[]) => {
    target.forEach((b) => {
      const s = balls.get(b.id);
      if (!s) return;
      b.x = s.x;
      b.y = s.y;
      // Back to the legacy px-per-frame (60 fps) semantics used by callers.
      b.vx = s.vx / 60;
      b.vy = s.vy / 60;
      b.rotation = s.renderAngle;
    });
  };

  const placeBall = (ballId: number, x: number, y: number) => {
    const b = balls.get(ballId);
    if (!b) return;
    b.x = x;
    b.y = y;
    b.vx = 0;
    b.vy = 0;
    b.wx = 0;
    b.wy = 0;
    b.wz = 0;
    b.pocketed = false;
  };

  const destroy = () => {
    balls.clear();
  };

  return {
    step,
    applyShot,
    syncBallPositions,
    placeBall,
    getShotReport: () => recorder.getReport(balls.values()),
    destroy,
  };
}
