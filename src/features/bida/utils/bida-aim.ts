import {
  BALL_RADIUS,
  PLAY_AREA,
  POCKETS,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";
import { BIDA_PHYSICS_CONSTANTS } from "./bida-engine";
import {
  JAW_CONTACT_DISTANCE,
  JAW_TIPS,
  LEFT_RIGHT_SEGMENTS,
  TOP_BOTTOM_SEGMENTS,
} from "./bida-rails";
import { BidaBall, BidaBallType } from "../types";

export interface AimPoint {
  x: number;
  y: number;
}

export interface AimGuides {
  aimLine: {
    start: AimPoint;
    end: AimPoint;
    color: string;
    opacity: number;
  };
  ghostBall: (AimPoint & { color: string; opacity: number }) | null;
  isIllegalTarget: boolean;
  targetGuide: { points: AimPoint[]; color: string } | null;
  cueTangent: { points: AimPoint[]; color: string } | null;
  foulMarker: AimPoint | null;
}

export interface ComputeAimGuidesParams {
  cueBall: BidaBall;
  cueAngle: number;
  power: number;
  englishX: number;
  englishY: number;
  balls: BidaBall[];
  myGroup?: BidaBallType | null;
}

const AIM_LINE_COLOR = "#ffffff";
const ILLEGAL_COLOR = "#f43f5e";
const POCKET_GUIDE_COLOR = "#22c55e";
const CUSHION_GUIDE_COLOR = "#f59e0b";
const TARGET_GUIDE_COLOR = "#38bdf8";
const TANGENT_COLOR = "#facc15";

const PHYSICS = BIDA_PHYSICS_CONSTANTS;

// Ball-centre travel bounds: a ball centre reflects off the cushion nose
// lines inset by one radius from the play-area edges.
const CENTER_MIN_X = PLAY_AREA.left + BALL_RADIUS;
const CENTER_MAX_X = PLAY_AREA.right - BALL_RADIUS;
const CENTER_MIN_Y = PLAY_AREA.top + BALL_RADIUS;
const CENTER_MAX_Y = PLAY_AREA.bottom - BALL_RADIUS;

interface PocketMouth {
  pocketId: string;
  center: AimPoint;
  radius: number;
  jawA: AimPoint;
  jawB: AimPoint;
}

/**
 * Builds the pocket mouth segment in ball-centre space. The jaw points are
 * where the pocket circle meets the cushion nose lines (play-area edges);
 * each jaw is then shifted one ball radius along its edge, away from the
 * pocket centre, because the guide traces the ball CENTRE: the centre
 * crosses this segment exactly when the ball drops.
 */
function buildPocketMouths(): PocketMouth[] {
  return POCKETS.map((pocket) => {
    const isSidePocket = Math.abs(pocket.x - TABLE_WIDTH / 2) < 1;
    const edgeY =
      pocket.y < TABLE_HEIGHT / 2 ? PLAY_AREA.top : PLAY_AREA.bottom;
    const edgeX = pocket.x < TABLE_WIDTH / 2 ? PLAY_AREA.left : PLAY_AREA.right;

    const jaws: AimPoint[] = [];
    const alongEdgeY = pocket.y - edgeY;
    const halfChordY = Math.sqrt(
      Math.max(0, pocket.radius * pocket.radius - alongEdgeY * alongEdgeY),
    );
    if (isSidePocket) {
      jaws.push({ x: pocket.x - halfChordY, y: edgeY });
      jaws.push({ x: pocket.x + halfChordY, y: edgeY });
    } else {
      const jawX = pocket.x + (edgeX > pocket.x ? halfChordY : -halfChordY);
      jaws.push({ x: jawX, y: edgeY });
      const alongEdgeX = pocket.x - edgeX;
      const halfChordX = Math.sqrt(
        Math.max(0, pocket.radius * pocket.radius - alongEdgeX * alongEdgeX),
      );
      const jawY = pocket.y + (edgeY > pocket.y ? halfChordX : -halfChordX);
      jaws.push({ x: edgeX, y: jawY });
    }

    const centreJaws = jaws.map((jaw) => {
      if (Math.abs(jaw.y - edgeY) < 0.01 && !isSidePocket && jaw.x === edgeX) {
        return {
          x: jaw.x,
          y: jaw.y + Math.sign(jaw.y - pocket.y) * BALL_RADIUS,
        };
      }
      if (Math.abs(jaw.y - edgeY) < 0.01) {
        return {
          x: jaw.x + Math.sign(jaw.x - pocket.x) * BALL_RADIUS,
          y: jaw.y,
        };
      }
      return {
        x: jaw.x,
        y: jaw.y + Math.sign(jaw.y - pocket.y) * BALL_RADIUS,
      };
    });

    return {
      pocketId: pocket.id,
      center: { x: pocket.x, y: pocket.y },
      radius: pocket.radius,
      jawA: centreJaws[0],
      jawB: centreJaws[1],
    };
  });
}

const POCKET_MOUTHS = buildPocketMouths();

/** Ray vs segment: returns the ray parameter t of the crossing, or null. */
function raySegmentCrossing(
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  segAx: number,
  segAy: number,
  segBx: number,
  segBy: number,
): number | null {
  const edgeX = segBx - segAx;
  const edgeY = segBy - segAy;
  const denom = dirX * edgeY - dirY * edgeX;
  if (Math.abs(denom) < 1e-9) return null;
  const relX = segAx - startX;
  const relY = segAy - startY;
  const t = (relX * edgeY - relY * edgeX) / denom;
  const segParam = (relX * dirY - relY * dirX) / denom;
  if (t > 0 && segParam >= 0 && segParam <= 1) return t;
  return null;
}

export interface TableRaycastHit {
  kind: "cushion" | "pocket";
  /** Distance along the ray to the hit (mouth crossing / capture approach). */
  dist: number;
  /** Where the guide ends: cushion contact point, or the pocket centre. */
  point: AimPoint;
  /** Cushion normal pointing back into the table (null for pockets). */
  normal: AimPoint | null;
  pocketId: string | null;
}

/**
 * Shared table raycast in ball-centre space, used by both the main aim line
 * and the target-ball trajectory. The ray is tested against the real cushion
 * nose segments (with the pocket mouths as gaps) and against every pocket,
 * either by crossing its mouth segment or by passing within the engine's
 * capture radius (0.85 * pocket radius, see bida-engine.ts) of its centre.
 * The nearest hit wins, so a ball rattling off a jaw is predicted as a
 * cushion hit exactly when the engine would reflect it first.
 */
export function raycastTable(
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  maxDist: number,
): TableRaycastHit | null {
  let best: TableRaycastHit | null = null;
  const consider = (hit: TableRaycastHit) => {
    if (
      hit.dist > 0 &&
      hit.dist <= maxDist &&
      (!best || hit.dist < best.dist)
    ) {
      best = hit;
    }
  };

  if (dirY < -1e-9) {
    const dist = (CENTER_MIN_Y - startY) / dirY;
    const hitX = startX + dirX * dist;
    if (
      TOP_BOTTOM_SEGMENTS.some(
        ([segStart, segEnd]) => hitX >= segStart && hitX <= segEnd,
      )
    ) {
      consider({
        kind: "cushion",
        dist,
        point: { x: hitX, y: CENTER_MIN_Y },
        normal: { x: 0, y: 1 },
        pocketId: null,
      });
    }
  }
  if (dirY > 1e-9) {
    const dist = (CENTER_MAX_Y - startY) / dirY;
    const hitX = startX + dirX * dist;
    if (
      TOP_BOTTOM_SEGMENTS.some(
        ([segStart, segEnd]) => hitX >= segStart && hitX <= segEnd,
      )
    ) {
      consider({
        kind: "cushion",
        dist,
        point: { x: hitX, y: CENTER_MAX_Y },
        normal: { x: 0, y: -1 },
        pocketId: null,
      });
    }
  }
  if (dirX < -1e-9) {
    const dist = (CENTER_MIN_X - startX) / dirX;
    const hitY = startY + dirY * dist;
    if (
      LEFT_RIGHT_SEGMENTS.some(
        ([segStart, segEnd]) => hitY >= segStart && hitY <= segEnd,
      )
    ) {
      consider({
        kind: "cushion",
        dist,
        point: { x: CENTER_MIN_X, y: hitY },
        normal: { x: 1, y: 0 },
        pocketId: null,
      });
    }
  }
  if (dirX > 1e-9) {
    const dist = (CENTER_MAX_X - startX) / dirX;
    const hitY = startY + dirY * dist;
    if (
      LEFT_RIGHT_SEGMENTS.some(
        ([segStart, segEnd]) => hitY >= segStart && hitY <= segEnd,
      )
    ) {
      consider({
        kind: "cushion",
        dist,
        point: { x: CENTER_MAX_X, y: hitY },
        normal: { x: -1, y: 0 },
        pocketId: null,
      });
    }
  }

  for (const tip of JAW_TIPS) {
    const relX = tip.x - startX;
    const relY = tip.y - startY;
    const proj = relX * dirX + relY * dirY;
    const missSq = relX * relX + relY * relY - proj * proj;
    if (proj <= 0 || missSq >= JAW_CONTACT_DISTANCE ** 2) continue;
    const dist = proj - Math.sqrt(JAW_CONTACT_DISTANCE ** 2 - missSq);
    const point = { x: startX + dirX * dist, y: startY + dirY * dist };
    consider({
      kind: "cushion",
      dist,
      point,
      normal: {
        x: (point.x - tip.x) / JAW_CONTACT_DISTANCE,
        y: (point.y - tip.y) / JAW_CONTACT_DISTANCE,
      },
      pocketId: null,
    });
  }

  for (const mouth of POCKET_MOUTHS) {
    const relX = mouth.center.x - startX;
    const relY = mouth.center.y - startY;
    const proj = relX * dirX + relY * dirY;
    if (proj <= 0) continue;

    const crossing = raySegmentCrossing(
      startX,
      startY,
      dirX,
      dirY,
      mouth.jawA.x,
      mouth.jawA.y,
      mouth.jawB.x,
      mouth.jawB.y,
    );
    if (crossing !== null) {
      consider({
        kind: "pocket",
        dist: crossing,
        point: { x: mouth.center.x, y: mouth.center.y },
        normal: null,
        pocketId: mouth.pocketId,
      });
    }

    // A ball already inside the jaw (past the mouth segment) never crosses
    // it on the way in; the engine still captures it once its centre comes
    // within 0.85 * radius of the pocket centre.
    const captureRadius = mouth.radius * 0.85;
    const perpSq = relX * relX + relY * relY - proj * proj;
    if (perpSq < captureRadius * captureRadius) {
      const approach = proj - Math.sqrt(captureRadius * captureRadius - perpSq);
      if (approach > 0) {
        consider({
          kind: "pocket",
          dist: approach,
          point: { x: mouth.center.x, y: mouth.center.y },
          normal: null,
          pocketId: mouth.pocketId,
        });
      }
    }
  }

  return best;
}

/**
 * Accurately traces the trajectory of the target ball, detecting whether it
 * hits a table cushion rail (reflecting the guide line with realistic
 * bounce) or enters a pocket cleanly.
 */
export function calculateTargetTrajectory(
  startX: number,
  startY: number,
  dirX: number,
  dirY: number,
  maxLen: number,
): {
  points: Array<{ x: number; y: number }>;
  isPocket: boolean;
  isCushion: boolean;
} {
  const points: Array<{ x: number; y: number }> = [{ x: startX, y: startY }];

  const hit = raycastTable(startX, startY, dirX, dirY, maxLen);

  if (!hit) {
    points.push({ x: startX + dirX * maxLen, y: startY + dirY * maxLen });
    return { points, isPocket: false, isCushion: false };
  }

  points.push(hit.point);

  if (hit.kind === "pocket") {
    return { points, isPocket: true, isCushion: false };
  }

  if (hit.normal) {
    // Reflect bounce line: v_refl = v - 2 * (v . n) * n
    const dot = dirX * hit.normal.x + dirY * hit.normal.y;
    const reflX = dirX - 2 * dot * hit.normal.x;
    const reflY = dirY - 2 * dot * hit.normal.y;
    const bounceLen = Math.max(30, Math.min(100, maxLen - hit.dist));
    points.push({
      x: hit.point.x + reflX * bounceLen,
      y: hit.point.y + reflY * bounceLen,
    });
    return { points, isPocket: false, isCushion: true };
  }

  return { points, isPocket: false, isCushion: false };
}

export interface CueContactState {
  /** Cue ball speed at the moment of contact, px/s. */
  speed: number;
  /**
   * Spin scalar along the shot axis at contact, rad/s: the angular velocity
   * is spinK * (-dirY, dirX) in (wx, wy), exactly as applyShot sets it.
   */
  spinK: number;
}

/**
 * Estimates the cue ball's slide/roll state when it reaches the target ball,
 * using the engine's own slip model (see applyShot and advanceBallOnCloth in
 * bida-engine.ts): the tip offset englishY * 0.5R gives the initial slip
 * u0 = v0 * (1 - 1.25 * englishY), sliding friction kills slip at
 * (7/2) * SLIDING_DECEL (so a centre hit reaches pure rolling at 5/7 v0),
 * then ROLLING_DECEL takes over. englishY = 0.8 is the natural-roll offset.
 */
export function predictCueStateAtContact(
  power: number,
  englishY: number,
  travelDist: number,
): CueContactState {
  const v0 = (Math.max(power, 0) / 100) * PHYSICS.MAX_SHOT_SPEED;
  if (v0 <= 0) return { speed: 0, spinK: 0 };

  const slideDecel = PHYSICS.SLIDING_DECEL;
  const rollDecel = PHYSICS.ROLLING_DECEL;
  const slip0 = v0 * (1 - 1.25 * englishY);

  if (Math.abs(slip0) < 1e-6) {
    const speed = Math.sqrt(Math.max(0, v0 * v0 - 2 * rollDecel * travelDist));
    return { speed, spinK: speed / BALL_RADIUS };
  }

  const slipSign = Math.sign(slip0);
  const slideTime = Math.abs(slip0) / (3.5 * slideDecel);
  const slideEndSpeed = v0 - slip0 / 3.5;
  const slideDist = ((v0 + slideEndSpeed) / 2) * slideTime;

  if (travelDist <= slideDist) {
    const speed = Math.sqrt(
      Math.max(0, v0 * v0 - 2 * slipSign * slideDecel * travelDist),
    );
    const elapsed = (v0 - speed) / (slipSign * slideDecel);
    const slip = slip0 - slipSign * 3.5 * slideDecel * elapsed;
    return { speed, spinK: (speed - slip) / BALL_RADIUS };
  }

  const speed = Math.sqrt(
    Math.max(
      0,
      slideEndSpeed * slideEndSpeed - 2 * rollDecel * (travelDist - slideDist),
    ),
  );
  return { speed, spinK: speed / BALL_RADIUS };
}

/**
 * Integrates the cue ball's post-collision path with the same cloth substep
 * math as the engine (advanceBallOnCloth in bida-engine.ts), so the guide
 * curves the way the shot will actually play: excess topspin (follow) drives
 * the ball forward after contact, backspin (draw) drags it back, and a stun
 * hit runs out along the tangent. Side spin never bends the path on cloth in
 * the engine (it only feeds cushion rebound), so it plays no part here.
 * The path stops at the cushion nose lines.
 */
function integrateCueBallPath(
  start: AimPoint,
  velX: number,
  velY: number,
  spinWx: number,
  spinWy: number,
  maxTravel: number,
): AimPoint[] {
  const points: AimPoint[] = [{ x: start.x, y: start.y }];
  let posX = start.x;
  let posY = start.y;
  let curVelX = velX;
  let curVelY = velY;
  let curSpinX = spinWx;
  let curSpinY = spinWy;
  const dt = 1 / 120;
  let travelled = 0;

  for (let stepIndex = 0; stepIndex < 200; stepIndex++) {
    const slipX = curVelX - BALL_RADIUS * curSpinY;
    const slipY = curVelY + BALL_RADIUS * curSpinX;
    const slip = Math.hypot(slipX, slipY);

    if (slip > PHYSICS.SLIDING_DECEL * dt * 3.5) {
      const unitX = slipX / slip;
      const unitY = slipY / slip;
      curVelX -= unitX * PHYSICS.SLIDING_DECEL * dt;
      curVelY -= unitY * PHYSICS.SLIDING_DECEL * dt;
      const torqueStep = ((5 * PHYSICS.SLIDING_DECEL) / (2 * BALL_RADIUS)) * dt;
      curSpinX += -unitY * torqueStep;
      curSpinY += unitX * torqueStep;
    } else {
      curVelX -= (2 / 7) * slipX;
      curVelY -= (2 / 7) * slipY;
      const speed = Math.hypot(curVelX, curVelY);
      if (speed <= PHYSICS.STOP_SPEED) break;
      const newSpeed = Math.max(0, speed - PHYSICS.ROLLING_DECEL * dt);
      const scale = newSpeed / speed;
      curVelX *= scale;
      curVelY *= scale;
      curSpinX = -curVelY / BALL_RADIUS;
      curSpinY = curVelX / BALL_RADIUS;
    }

    posX += curVelX * dt;
    posY += curVelY * dt;
    travelled += Math.hypot(curVelX, curVelY) * dt;

    if (
      posX < CENTER_MIN_X ||
      posX > CENTER_MAX_X ||
      posY < CENTER_MIN_Y ||
      posY > CENTER_MAX_Y
    ) {
      break;
    }
    if (stepIndex % 2 === 1) points.push({ x: posX, y: posY });
    if (travelled >= maxTravel) break;
  }

  const lastPoint = points[points.length - 1];
  if (Math.hypot(posX - lastPoint.x, posY - lastPoint.y) > 0.5) {
    points.push({ x: posX, y: posY });
  }
  return points;
}

function clampValue(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

function polylineLength(points: AimPoint[]): number {
  let total = 0;
  for (let idx = 1; idx < points.length; idx++) {
    total += Math.hypot(
      points[idx].x - points[idx - 1].x,
      points[idx].y - points[idx - 1].y,
    );
  }
  return total;
}

/**
 * Pure-2D aim computation. Returns plain guide data for the renderer to draw;
 * no scene, mesh or canvas state is touched here.
 */
export function computeAimGuides({
  cueBall,
  cueAngle,
  power,
  englishX,
  englishY,
  balls,
  myGroup,
}: ComputeAimGuidesParams): AimGuides {
  // Side spin (englishX) only feeds cushion rebound in the engine; it does
  // not bend the cue ball's cloth path, so the guides ignore it.
  void englishX;
  const cosA = Math.cos(cueAngle);
  const sinA = Math.sin(cueAngle);
  // While the player is still lining up (power not charged yet) predict with
  // a mid-strength shot so the guide lengths stay meaningful.
  const effectivePower = power > 0 ? power : 60;

  // Main aim ray against the real cushion segments and pocket mouths: a ray
  // through a mouth ends at the pocket centre instead of stopping at the
  // rectangle wall in front of the pocket.
  const rayHit = raycastTable(cueBall.x, cueBall.y, cosA, sinA, 1500);

  let closestHitDist = rayHit ? rayHit.dist : 1500;
  let ghostPos: AimPoint | null = null;
  let targetBallHit: BidaBall | null = null;

  for (const target of balls) {
    if (target.id === 0 || target.isPocketed) continue;
    const deltaX = target.x - cueBall.x;
    const deltaY = target.y - cueBall.y;
    const distAlongAim = deltaX * cosA + deltaY * sinA;

    if (distAlongAim > 0 && distAlongAim < closestHitDist + BALL_RADIUS * 2) {
      const perpDist = Math.abs(deltaX * -sinA + deltaY * cosA);
      const collisionThreshold = BALL_RADIUS * 2;
      if (perpDist <= collisionThreshold) {
        const hitDist =
          distAlongAim -
          Math.sqrt(Math.max(0, collisionThreshold ** 2 - perpDist ** 2));
        if (hitDist > 0 && hitDist < closestHitDist) {
          closestHitDist = hitDist;
          targetBallHit = target;
          ghostPos = {
            x: cueBall.x + cosA * hitDist,
            y: cueBall.y + sinA * hitDist,
          };
        }
      }
    }
  }

  const aimEnd: AimPoint =
    targetBallHit && ghostPos
      ? ghostPos
      : rayHit
        ? rayHit.point
        : {
            x: cueBall.x + cosA * closestHitDist,
            y: cueBall.y + sinA * closestHitDist,
          };

  // Check if aiming at an illegal ball (opponent's ball, or 8-ball before clearing)
  let isIllegalTarget = false;
  const target = targetBallHit;
  if (target && myGroup) {
    const myRemainingBalls = balls.filter(
      (b) => b.type === myGroup && !b.isPocketed,
    ).length;
    const legalTargetType =
      myRemainingBalls === 0 ? BidaBallType.EIGHT_BALL : myGroup;
    if (target.type !== legalTargetType) {
      isIllegalTarget = true;
    }
  } else if (target && !myGroup && target.id === 8) {
    // 8-ball cannot be targeted first on open table
    isIllegalTarget = true;
  }

  const guides: AimGuides = {
    aimLine: {
      start: { x: cueBall.x, y: cueBall.y },
      end: aimEnd,
      color: isIllegalTarget ? ILLEGAL_COLOR : AIM_LINE_COLOR,
      opacity: isIllegalTarget ? 0.95 : 0.85,
    },
    ghostBall: null,
    isIllegalTarget,
    targetGuide: null,
    cueTangent: null,
    foulMarker: null,
  };

  if (ghostPos !== null && targetBallHit !== null) {
    const activeGhost: AimPoint = ghostPos;
    const targetBall: BidaBall = targetBallHit;

    guides.ghostBall = {
      x: activeGhost.x,
      y: activeGhost.y,
      color: isIllegalTarget ? ILLEGAL_COLOR : AIM_LINE_COLOR,
      opacity: isIllegalTarget ? 0.75 : 0.5,
    };

    if (isIllegalTarget) {
      // Ban icon sits on the aim line right in front of the target ball
      const iconOffsetDist = BALL_RADIUS + 9;
      guides.foulMarker = {
        x: targetBall.x - cosA * iconOffsetDist,
        y: targetBall.y - sinA * iconOffsetDist,
      };
    }

    // Target path along the center-to-center collision normal
    const normalX = targetBall.x - activeGhost.x;
    const normalY = targetBall.y - activeGhost.y;
    const normalLen = Math.hypot(normalX, normalY);

    if (normalLen > 0.001) {
      const dirX = normalX / normalLen;
      const dirY = normalY / normalLen;

      // Predicted cue state at contact drives both guide lengths: the
      // target ball leaves at (1 + E_BALL) / 2 of the normal component,
      // and both lengths scale with the speeds actually remaining.
      const contact = predictCueStateAtContact(
        effectivePower,
        englishY,
        closestHitDist,
      );
      const cosCut = Math.max(0, cosA * dirX + sinA * dirY);
      const targetSpeed = contact.speed * cosCut * ((1 + PHYSICS.E_BALL) / 2);
      const maxTargetLineLen = isIllegalTarget
        ? 40
        : clampValue(40 + targetSpeed * 0.34, 70, 330);

      const trajectory = calculateTargetTrajectory(
        targetBall.x,
        targetBall.y,
        dirX,
        dirY,
        maxTargetLineLen,
      );

      const guideColor = isIllegalTarget
        ? ILLEGAL_COLOR
        : trajectory.isPocket
          ? POCKET_GUIDE_COLOR
          : trajectory.isCushion
            ? CUSHION_GUIDE_COLOR
            : TARGET_GUIDE_COLOR;
      guides.targetGuide = { points: trajectory.points, color: guideColor };

      // Cue ball path after contact: the normal impulse removes
      // (1 + E_BALL) / 2 of the normal component (equal masses, same model
      // as the engine, so the cue keeps (1 - E_BALL) / 2 of it); tangential
      // component and spin carry through the collision, then the cloth slip
      // integration curves the path.
      const normalSpeed = contact.speed * cosCut;
      const postVelX =
        cosA * contact.speed - dirX * normalSpeed * ((1 + PHYSICS.E_BALL) / 2);
      const postVelY =
        sinA * contact.speed - dirY * normalSpeed * ((1 + PHYSICS.E_BALL) / 2);
      const postSpeed = Math.hypot(postVelX, postVelY);

      if (postSpeed > PHYSICS.STOP_SPEED) {
        const spinWx = contact.spinK * -sinA;
        const spinWy = contact.spinK * cosA;
        const maxTravel = clampValue(30 + postSpeed * 0.3, 40, 250);
        const cuePath = integrateCueBallPath(
          activeGhost,
          postVelX,
          postVelY,
          spinWx,
          spinWy,
          maxTravel,
        );
        if (cuePath.length >= 2 && polylineLength(cuePath) >= 10) {
          guides.cueTangent = { points: cuePath, color: TANGENT_COLOR };
        }
      }
    }
  }

  return guides;
}
