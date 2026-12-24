import { describe, it, expect } from "bun:test";
import {
  BIDA_PHYSICS_CONSTANTS,
  createPoolSimulation,
  type PoolSimulation,
} from "./bida-engine";
import {
  BALL_RADIUS,
  PLAY_AREA,
  POCKETS,
  createInitialRack,
} from "./bida-physics";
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

/** Speed in px/s (BidaBall velocities are px-per-frame at 60 fps). */
function speedOf(b: BidaBall): number {
  return Math.hypot(b.vx, b.vy) * 60;
}

function sync(sim: PoolSimulation, balls: BidaBall[]): BidaBall[] {
  sim.syncBallPositions(balls);
  return balls;
}

describe("bida-engine rolling friction", () => {
  it("pure rolling decelerates at the constant ROLLING_DECEL rate", () => {
    // englishY = 0.8 -> tip offset 0.4R -> natural roll from the first substep.
    const balls = [makeBall(0, 150, 220)];
    const sim = createPoolSimulation(balls);
    const v0 = 0.6 * C.MAX_SHOT_SPEED; // power 60 -> 990 px/s
    sim.applyShot(0, 60, 0, 0.8);

    for (let i = 0; i < 30; i++) sim.step(); // 0.5 s
    sync(sim, balls);

    const expectedSpeed = v0 - C.ROLLING_DECEL * 0.5; // 915 px/s
    expect(Math.abs(speedOf(balls[0]) - expectedSpeed)).toBeLessThan(
      expectedSpeed * 0.03,
    );
    const expectedTravel = v0 * 0.5 - 0.5 * C.ROLLING_DECEL * 0.25; // 476.25 px
    expect(Math.abs(balls[0].x - 150 - expectedTravel)).toBeLessThan(
      expectedTravel * 0.03,
    );
    expect(balls[0].y).toBe(220);
  });

  it("a rolling ball stops in finite time and stays stopped", () => {
    const balls = [makeBall(0, 420, 220)];
    const sim = createPoolSimulation(balls);
    sim.applyShot(0, 12, 0, 0.8); // v0 = 198 px/s, stop after ~1.3 s

    let stoppedAt = -1;
    for (let i = 0; i < 240; i++) {
      const result = sim.step();
      sync(sim, balls);
      if (stoppedAt < 0 && speedOf(balls[0]) === 0 && !result.isStillMoving) {
        stoppedAt = i;
      }
    }
    expect(stoppedAt).toBeGreaterThanOrEqual(0);
    expect(stoppedAt).toBeLessThan(180); // < 3 simulated seconds

    const restX = balls[0].x;
    for (let i = 0; i < 30; i++) sim.step();
    sync(sim, balls);
    expect(speedOf(balls[0])).toBe(0);
    expect(balls[0].x).toBe(restX);
  });
});

describe("bida-engine collisions", () => {
  it("stun shot: cue transfers >= 80% of its impact speed to the target", () => {
    const balls = [makeBall(0, 300, 220), makeBall(1, 500, 220)];
    const sim = createPoolSimulation(balls);
    sim.applyShot(0, 50, 0, 0); // centre hit, no english

    let cueBefore = 0;
    let cueAfter = -1;
    let targetAfter = 0;
    let contactId: number | null = null;
    for (let i = 0; i < 180 && cueAfter < 0; i++) {
      cueBefore = speedOf(balls[0]);
      const result = sim.step();
      sync(sim, balls);
      if (speedOf(balls[1]) > 1) {
        cueAfter = speedOf(balls[0]);
        targetAfter = speedOf(balls[1]);
        contactId = result.firstContactBallId;
      }
    }
    expect(cueAfter).toBeGreaterThanOrEqual(0);
    expect(contactId).toBe(1);
    expect(targetAfter).toBeGreaterThanOrEqual(0.8 * cueBefore);
    expect(cueAfter).toBeLessThanOrEqual(0.25 * cueBefore);
    // Kinetic energy must not grow through the collision.
    expect(cueAfter * cueAfter + targetAfter * targetAfter).toBeLessThanOrEqual(
      cueBefore * cueBefore * 1.01,
    );
  });

  it("head-on collision reverses both balls at >= 85% of their speed", () => {
    // Initial BidaBall velocities are px/frame: 5 -> 300 px/s each.
    const balls = [
      makeBall(0, 345, 220, { vx: 5 }),
      makeBall(1, 495, 220, { vx: -5 }),
    ];
    const sim = createPoolSimulation(balls);

    let before0 = 0;
    let before1 = 0;
    let reversed = false;
    for (let i = 0; i < 120 && !reversed; i++) {
      before0 = balls[0].vx * 60;
      before1 = balls[1].vx * 60;
      sim.step();
      sync(sim, balls);
      if (balls[0].vx < 0 && balls[1].vx > 0) reversed = true;
    }
    expect(reversed).toBe(true);
    expect(Math.abs(balls[0].vx * 60)).toBeGreaterThanOrEqual(
      0.85 * Math.abs(before0),
    );
    expect(Math.abs(balls[1].vx * 60)).toBeGreaterThanOrEqual(
      0.85 * Math.abs(before1),
    );
  });

  it("cushion rebound keeps E_CUSHION of the normal speed", () => {
    const balls = [makeBall(0, 420, 220)];
    const sim = createPoolSimulation(balls);
    sim.applyShot(0, 30, 0, 0.8); // rolling straight at the right cushion

    let prevVx = 0;
    let ratio = -1;
    let cushionAfterContact: boolean | null = null;
    for (let i = 0; i < 300 && ratio < 0; i++) {
      prevVx = balls[0].vx * 60;
      const result = sim.step();
      sync(sim, balls);
      if (balls[0].vx < 0) {
        ratio = Math.abs(balls[0].vx * 60) / prevVx;
        cushionAfterContact = result.cushionHitAfterContact;
      }
    }
    expect(ratio).toBeGreaterThanOrEqual(C.E_CUSHION * 0.9);
    expect(ratio).toBeLessThanOrEqual(C.E_CUSHION * 1.1);
    // No ball was contacted first, so a cushion hit must not count as
    // "cushion hit after contact".
    expect(cushionAfterContact).toBe(false);
  });
});

describe("bida-engine table integrity", () => {
  it("break shot: no tunneling out of the play area and no residual overlap", () => {
    const balls = createInitialRack();
    const sim = createPoolSimulation(balls);
    sim.applyShot(0, 100, 0, 0);

    const pocketed = new Set<number>();
    for (let i = 0; i < 600; i++) {
      const result = sim.step();
      result.pocketedIds.forEach((id) => pocketed.add(id));
      if (i % 10 === 0) {
        sync(sim, balls);
        for (const b of balls) {
          if (pocketed.has(b.id)) continue;
          // Balls resting in a pocket jaw may sit past the cushion nose
          // line; they are exempt from the strict play-area bounds.
          const inJaw = POCKETS.some(
            (p) => Math.hypot(b.x - p.x, b.y - p.y) < p.radius + 16,
          );
          if (inJaw) continue;
          expect(b.x).toBeGreaterThanOrEqual(PLAY_AREA.left - 2);
          expect(b.x).toBeLessThanOrEqual(PLAY_AREA.right + 2);
          expect(b.y).toBeGreaterThanOrEqual(PLAY_AREA.top - 2);
          expect(b.y).toBeLessThanOrEqual(PLAY_AREA.bottom + 2);
        }
      }
    }

    sync(sim, balls);
    const inPlay = balls.filter((b) => !pocketed.has(b.id));
    for (let i = 0; i < inPlay.length; i++) {
      for (let j = i + 1; j < inPlay.length; j++) {
        const dist = Math.hypot(
          inPlay[i].x - inPlay[j].x,
          inPlay[i].y - inPlay[j].y,
        );
        expect(dist).toBeGreaterThanOrEqual(2 * BALL_RADIUS - 1);
      }
    }
  });

  it("a ball shot straight at a corner pocket drops in", () => {
    // 80 px from the top-left pocket centre, on the diagonal line to it.
    const pocket = POCKETS[0];
    const startX = pocket.x + 56.6;
    const startY = pocket.y + 56.6;
    const balls = [makeBall(0, startX, startY)];
    const sim = createPoolSimulation(balls);
    const angle = Math.atan2(pocket.y - startY, pocket.x - startX);
    sim.applyShot(angle, 30, 0, 0);

    const pocketed: number[] = [];
    for (let i = 0; i < 120 && pocketed.length === 0; i++) {
      pocketed.push(...sim.step().pocketedIds);
    }
    expect(pocketed).toContain(0);
  });

  it("is deterministic: identical shots give identical outcomes", () => {
    const runOnce = () => {
      const balls = createInitialRack();
      const sim = createPoolSimulation(balls);
      sim.applyShot(0.3, 85, 0.2, -0.3);
      for (let i = 0; i < 300; i++) sim.step();
      sync(sim, balls);
      return balls;
    };
    expect(runOnce()).toEqual(runOnce());
  });
});
