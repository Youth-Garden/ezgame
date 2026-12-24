import { describe, expect, it } from "bun:test";
import { BIDA_PHYSICS_CONSTANTS } from "./bida-engine";
import { BALL_RADIUS } from "./bida-physics";
import { createBalls, playSubsteps, type TestShot } from "./physics-test-kit";

/**
 * Expected values come from the formulas in the comments. After a retune,
 * calculate them again from the formula; never copy the engine's output.
 */
const SLIDING = 450;
const ROLLING = 95;
const BALL_RESTITUTION = 0.95;
const CUSHION_RESTITUTION = 0.8;
const MAX_SPEED = 1650;
const SUBSTEP = 1 / 240;
const DIAMETER = 2 * BALL_RADIUS;

const powerFor = (speed: number) => (speed / MAX_SPEED) * 100;
const toDegrees = (radians: number) => (radians * 180) / Math.PI;

function expectWithin(actual: number, expected: number, tolerance: number) {
  expect(Math.abs(actual / expected - 1)).toBeLessThanOrEqual(tolerance);
}

it("the derivations below use the constants of the engine", () => {
  expect(BIDA_PHYSICS_CONSTANTS).toMatchObject({
    SLIDING_DECEL: SLIDING,
    ROLLING_DECEL: ROLLING,
    E_BALL: BALL_RESTITUTION,
    E_CUSHION: CUSHION_RESTITUTION,
    MAX_SHOT_SPEED: MAX_SPEED,
    SUBSTEP_HZ: 240,
  });
});

describe("sliding and rolling", () => {
  it("AC-29: a centre hit at 300 units/s rolls at 5/7 and stops at 290.7", () => {
    // Friction slows the centre by a and speeds up the surface by (5/2) a,
    // so v0 - a t = (5/2) a t: rolling starts at t = 2 v0 / (7 a) with 5/7 v0.
    // Sliding: (v0^2 - (5/7 v0)^2) / (2 * 450) = 49.0.
    // Rolling: (5/7 v0)^2 / (2 * 95) = 241.7. Together 290.7.
    const speed = 300;
    const rollingSpeed = (5 / 7) * speed;
    const distance =
      (speed ** 2 - rollingSpeed ** 2) / (2 * SLIDING) +
      rollingSpeed ** 2 / (2 * ROLLING);
    expect(distance).toBeCloseTo(290.7, 1);

    let speedAtRolling: number | null = null;
    let travelled = 0;
    playSubsteps(
      createBalls([{ id: 0, x: 200, y: 220 }]),
      { angle: 0, power: powerFor(speed) },
      (frame) => {
        const cue = frame.get(0)!;
        const slip = Math.abs(cue.vx - BALL_RADIUS * cue.wy);
        if (speedAtRolling === null && slip < 1e-6) speedAtRolling = cue.vx;
        travelled = cue.x - 200;
      },
    );
    expectWithin(speedAtRolling!, rollingSpeed, 0.01);
    expectWithin(travelled, distance, 0.02);
  });
});

describe("ball to ball", () => {
  it("AC-30: a stunned head-on hit shares the speed 0.975 to 0.025", () => {
    // Momentum: a + b = v. Restitution: b - a = 0.95 v.
    // So the target gets (1 + 0.95) / 2 and the cue ball (1 - 0.95) / 2.
    for (const speed of [200, 600, 1200, 1600]) {
      let hit: { cue: number; target: number; incoming: number } | null = null;
      playSubsteps(
        createBalls([
          { id: 0, x: 300, y: 220 },
          { id: 1, x: 300 + DIAMETER + 0.5, y: 220 },
        ]),
        { angle: 0, power: powerFor(speed) },
        (frame, substep) => {
          const target = frame.get(1)!;
          if (hit || target.vx === 0) return;
          hit = {
            cue: frame.get(0)!.vx,
            target: target.vx,
            // Sliding friction acted in every substep up to the contact.
            incoming: speed - SLIDING * SUBSTEP * substep,
          };
        },
        { maxSteps: 5 },
      );
      expectWithin(hit!.target, hit!.incoming * 0.975, 0.01);
      expectWithin(hit!.cue, hit!.incoming * 0.025, 0.01);
    }
  });

  it("AC-32: a stunned 30-degree cut follows the two contact directions", () => {
    // Without friction the target leaves along the line of centres and the
    // cue ball at a right angle to it. The cue ball keeps sin 30 = 0.5 v
    // along the tangent and (1 - 0.95) / 2 * cos 30 = 0.022 v along the line,
    // so it is off by atan(0.022 / 0.5) = 2.5 degrees. Friction between the
    // balls adds at most atan(0.05) = 2.9 degrees to the target.
    const cut = Math.PI / 6;
    for (const speed of [200, 400, 800, 1200, 1600]) {
      for (let phase = 0; phase < 1; phase += 0.125) {
        const gap = 1 + phase * speed * SUBSTEP;
        let directions: { cue: number; target: number } | null = null;
        playSubsteps(
          createBalls([
            { id: 0, x: 400 - DIAMETER * Math.cos(cut) - gap, y: 220 },
            { id: 1, x: 400, y: 220 - DIAMETER * Math.sin(cut) },
          ]),
          { angle: 0, power: powerFor(speed) },
          (frame) => {
            const cue = frame.get(0)!;
            const target = frame.get(1)!;
            if (directions || target.vx === 0) return;
            directions = {
              cue: toDegrees(Math.atan2(cue.vy, cue.vx)),
              target: toDegrees(Math.atan2(target.vy, target.vx)),
            };
          },
          { maxSteps: 5 },
        );
        expect(Math.abs(directions!.target + 30)).toBeLessThanOrEqual(4);
        expect(Math.abs(directions!.cue - 60)).toBeLessThanOrEqual(6);
      }
    }
  });

  it("AC-33: follow, stun and draw finish ahead, near and behind", () => {
    const finish = (spinY: number) => {
      const start = 300;
      let cueX = start;
      playSubsteps(
        createBalls([
          { id: 0, x: start, y: 220 },
          { id: 1, x: start + DIAMETER + 1, y: 220 },
        ]),
        { angle: 0, power: powerFor(500), spinY },
        (frame) => {
          cueX = frame.get(0)!.x;
        },
        // Before the target can come back from the cushion.
        { maxSteps: 60 },
      );
      return cueX - (start + 1);
    };
    // Spin R w = (5/4) spinY v0 becomes speed: the ball ends up rolling at
    // (5 * speed + 2 * R w) / 7 with almost no speed left after the contact.
    // spinY 0.8: 2/7 v0 = 143 units/s forward; -0.8: the same backwards.
    expect(finish(0.8)).toBeGreaterThan(2 * DIAMETER);
    expect(Math.abs(finish(0))).toBeLessThan(DIAMETER / 2);
    expect(finish(-0.8)).toBeLessThan(-2 * DIAMETER);
  });
});

describe("cushions", () => {
  function rebound(shot: TestShot) {
    let result: { vx: number; vy: number; incoming: number } | null = null;
    let previousSpeed = 0;
    playSubsteps(
      createBalls([{ id: 0, x: 250, y: 200 }]),
      shot,
      (frame) => {
        const cue = frame.get(0)!;
        if (!result && cue.vy > 0) {
          result = { vx: cue.vx, vy: cue.vy, incoming: previousSpeed };
        }
        previousSpeed = Math.hypot(cue.vx, cue.vy);
      },
      { maxSteps: 240 },
    );
    return result!;
  }

  it("AC-31: a right-angle hit returns at 0.80 of its speed", () => {
    // Rolling from the start (tip offset 0.4 R), so the last loss before the
    // cushion is one substep of rolling friction: 95 / 240 = 0.4 units/s.
    for (const speed of [300, 600, 1200, 1600]) {
      const { vx, vy, incoming } = rebound({
        angle: -Math.PI / 2,
        power: powerFor(speed),
        spinY: 0.8,
      });
      const contactSpeed = incoming - ROLLING * SUBSTEP;
      expectWithin(vy, contactSpeed * CUSHION_RESTITUTION, 0.01);
      expect(Math.abs(vx)).toBeLessThan(1e-6);
    }
  });

  it("AC-33: left and right spin turn the rebound opposite ways", () => {
    const shot = { angle: -Math.PI / 2, power: 40, spinY: 0.8 };
    const right = rebound({ ...shot, spinX: 1 });
    const left = rebound({ ...shot, spinX: -1 });
    expect(Math.abs(right.vx)).toBeGreaterThan(50);
    expect(right.vx).toBeCloseTo(-left.vx, 6);
  });
});
