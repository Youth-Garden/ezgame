import { describe, it, expect } from "bun:test";
import {
  BIDA_PHYSICS_CONSTANTS,
  createPoolSimulation,
  type PoolSimulation,
} from "./bida-engine";
import { BALL_RADIUS, createInitialRack } from "./bida-physics";
import { BidaBall, BidaBallType } from "../types";

const C = BIDA_PHYSICS_CONSTANTS;

function makeBall(
  id: number,
  x: number,
  y: number,
  opts: Partial<BidaBall> = {},
): BidaBall {
  return {
    id,
    type: id === 0 ? BidaBallType.CUE : BidaBallType.SOLIDS,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    color: "#ffffff",
    isPocketed: false,
    ...opts,
  };
}

/** Velocities in px/s (BidaBall stores px-per-frame at 60 fps). */
function speedOf(b: BidaBall): number {
  return Math.hypot(b.vx, b.vy) * 60;
}
function vxOf(b: BidaBall): number {
  return b.vx * 60;
}
function sync(sim: PoolSimulation, balls: BidaBall[]): BidaBall[] {
  sim.syncBallPositions(balls);
  return balls;
}

describe("analytic: sliding friction and inertia (I = (2/5) m R^2)", () => {
  it("centre hit reaches pure rolling at exactly 5/7 of v0", () => {
    const balls = [makeBall(0, 150, 220)];
    const sim = createPoolSimulation(balls);
    const v0 = 0.6 * C.MAX_SHOT_SPEED; // 990 px/s
    sim.applyShot(0, 60, 0, 0);

    // Mid-slide (t = 1/3 s): the centre decelerates at SLIDING_DECEL.
    for (let i = 0; i < 20; i++) sim.step();
    sync(sim, balls);
    const slidingSpeed = speedOf(balls[0]);
    expect(Math.abs(slidingSpeed - (v0 - C.SLIDING_DECEL / 3))).toBeLessThan(
      v0 * 0.02,
    );

    // Slip dies at t = v0 / ((7/2) * SLIDING_DECEL) = 0.629 s (~38 steps);
    // by then the speed must be 5/7 * v0 (minus a sub-step of rolling decel).
    for (let i = 0; i < 18; i++) sim.step();
    sync(sim, balls);
    const rollingSpeed = speedOf(balls[0]);
    const expected = (5 / 7) * v0;
    expect(Math.abs(rollingSpeed - expected)).toBeLessThan(expected * 0.02);
  });

  it("side spin alone does not bend the cloth path (no masse on flat cloth)", () => {
    const runPath = (englishX: number): BidaBall => {
      const balls = [makeBall(0, 150, 220)];
      const sim = createPoolSimulation(balls);
      sim.applyShot(0, 40, englishX, 0.8); // natural roll, pure side spin
      for (let i = 0; i < 55; i++) sim.step();
      sync(sim, balls);
      return balls[0];
    };
    const plus = runPath(1);
    const minus = runPath(-1);
    expect(plus.y).toBe(220);
    expect(minus.y).toBe(220);
    expect(plus.x).toBe(minus.x);
  });
});

/** Runs a head-on shot at a stationary target and tracks the cue ball. */
function headOnShot(englishY: number) {
  const balls = [makeBall(0, 300, 220), makeBall(1, 500, 220)];
  const sim = createPoolSimulation(balls);
  sim.applyShot(0, 50, 0, englishY);
  let contactX = -1;
  let minXAfter = Number.POSITIVE_INFINITY;
  let maxXAfter = Number.NEGATIVE_INFINITY;
  let minVxAfter = Number.POSITIVE_INFINITY;
  for (let i = 0; i < 240; i++) {
    sim.step();
    sync(sim, balls);
    if (contactX < 0) {
      if (speedOf(balls[1]) > 1) contactX = balls[0].x;
    } else {
      minXAfter = Math.min(minXAfter, balls[0].x);
      maxXAfter = Math.max(maxXAfter, balls[0].x);
      minVxAfter = Math.min(minVxAfter, vxOf(balls[0]));
    }
  }
  return { contactX, minXAfter, maxXAfter, minVxAfter };
}

describe("analytic: follow / draw through a head-on collision", () => {
  it("max draw: cue ball reverses and pulls back well past the contact point", () => {
    const shot = headOnShot(-1);
    expect(shot.contactX).toBeGreaterThan(0);
    expect(shot.minVxAfter).toBeLessThan(-50);
    expect(shot.minXAfter).toBeLessThan(shot.contactX - 100);
  });

  it("max follow: cue ball drives forward past the contact point", () => {
    const shot = headOnShot(1);
    expect(shot.contactX).toBeGreaterThan(0);
    expect(shot.maxXAfter).toBeGreaterThan(shot.contactX + 60);
  });

  it("head-on collision conserves momentum and never gains energy", () => {
    const balls = [makeBall(0, 300, 220), makeBall(1, 500, 220)];
    const sim = createPoolSimulation(balls);
    sim.applyShot(0, 50, 0, 0.8); // rolling, so cloth losses stay tiny
    sim.step();
    sync(sim, balls);

    let momentumBefore = 0;
    let momentumAfter = -1;
    let energyBefore = 0;
    let energyAfter = 0;
    let targetAfter = 0;
    for (let i = 0; i < 120 && momentumAfter < 0; i++) {
      const cueBefore = vxOf(balls[0]);
      sim.step();
      sync(sim, balls);
      if (speedOf(balls[1]) > 1) {
        momentumBefore = cueBefore;
        momentumAfter = vxOf(balls[0]) + vxOf(balls[1]);
        energyBefore = cueBefore * cueBefore;
        energyAfter = vxOf(balls[0]) ** 2 + vxOf(balls[1]) ** 2;
        targetAfter = vxOf(balls[1]);
      }
    }
    expect(momentumAfter).toBeGreaterThanOrEqual(0);
    expect(Math.abs(momentumAfter - momentumBefore)).toBeLessThanOrEqual(
      0.03 * momentumBefore,
    );
    expect(energyAfter).toBeLessThanOrEqual(energyBefore * 1.01);
    // Equal masses: the target leaves with (1 + E_BALL) / 2 of the impact speed.
    expect(
      Math.abs(targetAfter - momentumBefore * ((1 + C.E_BALL) / 2)),
    ).toBeLessThanOrEqual(0.05 * momentumBefore);
  });
});

/**
 * Fires a rolling ball at the top/bottom cushion at 60 degrees with pure
 * side spin and returns vx right after the rebound step.
 */
function cushionReboundVx(
  side: "top" | "bottom",
  englishX: number,
  start: { x: number; y: number },
  angleDegrees: number,
  power: number,
): number {
  const angle = (side === "top" ? -1 : 1) * (angleDegrees * (Math.PI / 180));
  const balls = [makeBall(0, start.x, start.y)];
  const sim = createPoolSimulation(balls);
  sim.applyShot(angle, power, englishX, 0.8);
  let prevVy = 0;
  for (let i = 0; i < 240; i++) {
    sim.step();
    sync(sim, balls);
    const vy = balls[0].vy * 60;
    if (prevVy !== 0 && Math.sign(vy) !== Math.sign(prevVy)) {
      return vxOf(balls[0]);
    }
    if (vy !== 0) prevVy = vy;
  }
  return Number.NaN;
}

describe("analytic: cushion friction and standing spin", () => {
  it("side spin kicks the rebound in opposite directions on opposite cushions", () => {
    const topPlus = cushionReboundVx("top", 1, { x: 420, y: 300 }, 60, 40);
    const topMinus = cushionReboundVx("top", -1, { x: 420, y: 300 }, 60, 40);
    expect(topPlus).toBeLessThan(topMinus - 50);

    const bottomPlus = cushionReboundVx(
      "bottom",
      1,
      { x: 420, y: 140 },
      60,
      40,
    );
    const bottomMinus = cushionReboundVx(
      "bottom",
      -1,
      { x: 420, y: 140 },
      60,
      40,
    );
    expect(bottomPlus).toBeGreaterThan(bottomMinus + 50);
  });

  it("standing spin decays: an early cushion hit keeps more english than a late one", () => {
    const early = cushionReboundVx("top", 1, { x: 200, y: 150 }, 80, 30);
    const late = cushionReboundVx("top", 1, { x: 200, y: 385 }, 80, 30);
    // Both kicks are strong enough to reverse the tangential direction...
    expect(early).toBeLessThan(0);
    // ...and the later hit (spin decayed ~0.6 s longer) kicks less.
    expect(early).toBeLessThan(late);
  });

  it("max english simulation stays finite and comes to a full stop", () => {
    const balls = [makeBall(0, 420, 220)];
    const sim = createPoolSimulation(balls);
    sim.applyShot(0.7, 25, 1, 0.8);
    let stillMoving = true;
    for (let i = 0; i < 300; i++) {
      const result = sim.step();
      stillMoving = result.isStillMoving;
      sync(sim, balls);
      if (i % 50 === 0) {
        expect(Number.isFinite(balls[0].x)).toBe(true);
        expect(Number.isFinite(balls[0].y)).toBe(true);
        expect(Number.isFinite(balls[0].vx)).toBe(true);
        expect(Number.isFinite(balls[0].vy)).toBe(true);
      }
    }
    expect(stillMoving).toBe(false);
    expect(speedOf(balls[0])).toBe(0);
  });
});

describe("analytic: determinism", () => {
  it("identical break simulations agree exactly", () => {
    const run = () => {
      const balls = createInitialRack();
      const sim = createPoolSimulation(balls);
      sim.applyShot(0, 100, 0.3, -0.4);
      const pocketed: number[] = [];
      for (let i = 0; i < 600; i++) {
        pocketed.push(...sim.step().pocketedIds);
      }
      sim.syncBallPositions(balls);
      return {
        pocketed,
        balls: balls.map((b) => ({
          id: b.id,
          x: b.x,
          y: b.y,
          vx: b.vx,
          vy: b.vy,
        })),
      };
    };
    expect(run()).toEqual(run());
  });
});
