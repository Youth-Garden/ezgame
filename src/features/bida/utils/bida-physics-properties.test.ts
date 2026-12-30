import { describe, expect, it } from "bun:test";
import type { BallState } from "./bida-engine";
import { BALL_RADIUS } from "./bida-physics";
import {
  createBalls,
  playSubsteps,
  type SubstepFrame,
} from "./physics-test-kit";
import { createRandom, createSeededShot } from "./seeded-shots";

const DIAMETER = 2 * BALL_RADIUS;

/** Per unit of mass; a solid ball has I = (2/5) m R^2. */
const energyOf = (ball: Readonly<BallState>) =>
  (ball.vx ** 2 + ball.vy ** 2) / 2 +
  (BALL_RADIUS ** 2 * (ball.wx ** 2 + ball.wy ** 2 + ball.wz ** 2)) / 5;

function totalEnergy(frame: SubstepFrame): number {
  let total = 0;
  frame.forEach((ball) => {
    if (!ball.pocketed) total += energyOf(ball);
  });
  return total;
}

describe("physics that holds for every shot", () => {
  it("AC-25: a collision keeps the total momentum", () => {
    // The cloth takes momentum all the time, so its friction is turned off to
    // look at the collision alone.
    const constants = { SLIDING_DECEL: 0, ROLLING_DECEL: 0, SPIN_DECAY_Z: 0 };
    let collisions = 0;
    for (let seed = 1; seed <= 300; seed += 1) {
      const random = createRandom(seed);
      const velocity = () => (random() - 0.5) * 2 * 1600;
      const angle = random() * 2 * Math.PI;
      const gap = DIAMETER + 1;
      const first = { vx: velocity(), vy: velocity() };
      const second = { vx: velocity(), vy: velocity() };
      const balls = createBalls([
        { id: 1, x: 420, y: 220, ...first },
        {
          id: 2,
          x: 420 + Math.cos(angle) * gap,
          y: 220 + Math.sin(angle) * gap,
          ...second,
        },
      ]);
      const before = {
        x: first.vx + second.vx,
        y: first.vy + second.vy,
      };
      const { report } = playSubsteps(
        balls,
        null,
        (frame) => {
          const [ballOne, ballTwo] = [frame.get(1)!, frame.get(2)!];
          const change = Math.hypot(
            ballOne.vx + ballTwo.vx - before.x,
            ballOne.vy + ballTwo.vy - before.y,
          );
          expect(change).toBeLessThan(0.001 * Math.hypot(before.x, before.y));
        },
        { maxSteps: 2, constants },
      );
      expect(report.cushionContacts).toEqual([]);
      collisions += report.impacts.length;
    }
    expect(collisions).toBeGreaterThan(100);
  });

  it("AC-26: energy including spin never increases", () => {
    let largestGain = 0;
    for (let seed = 0; seed < 60; seed += 1) {
      const { balls, shot } = createSeededShot(seed);
      let previous = Infinity;
      playSubsteps(balls, shot, (frame) => {
        const energy = totalEnergy(frame);
        if (previous > 0) {
          largestGain = Math.max(largestGain, energy / previous - 1);
        } else {
          expect(energy).toBe(0);
        }
        previous = energy;
      });
    }
    expect(largestGain).toBeLessThanOrEqual(1e-6);
  });

  it("AC-28: every shot stops within 20 seconds", () => {
    for (let seed = 1000; seed < 1060; seed += 1) {
      const { balls, shot } = createSeededShot(seed);
      const { isStopped, steps } = playSubsteps(balls, shot, () => {});
      expect(isStopped).toBe(true);
      expect(steps / 60).toBeLessThan(20);
    }
    // The longest shots: full power, rolling at once, with all the side spin.
    for (const angle of [0, 0.5, 1.57, 2.9]) {
      const { balls } = createSeededShot(0);
      const shot = { angle, power: 100, spinX: 0.6, spinY: 0.8 };
      expect(playSubsteps(balls, shot, () => {}).isStopped).toBe(true);
    }
  });
});
