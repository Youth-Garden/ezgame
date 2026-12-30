import { describe, expect, it } from "bun:test";
import { createPoolSimulation } from "./bida-engine";
import { createInitialRack } from "./bida-physics";
import {
  createShotRunner,
  MAX_SHOT_STEPS,
  MAX_STEPS_PER_FRAME,
  STEP_MS,
} from "./bida-shot-runner";

interface Shot {
  angle: number;
  power: number;
  englishX: number;
  englishY: number;
}

const SHOTS: Shot[] = [
  { angle: 0, power: 100, englishX: 0, englishY: 0 },
  { angle: 0.012, power: 87, englishX: 0.4, englishY: -0.6 },
  { angle: 2.4, power: 55, englishX: -0.7, englishY: 0.3 },
];
const DISPLAY_RATES = [30, 60, 120, 144];

function playShot(shot: Shot, displayHz: number) {
  const rack = createInitialRack();
  const simulation = createPoolSimulation(rack);
  simulation.applyShot(shot.angle, shot.power, shot.englishX, shot.englishY);
  const runner = createShotRunner(simulation, rack);
  const frameMs = 1000 / displayHz;
  let frames = 0;
  while (frames < 100_000) {
    const { isSettled } = runner.advance(5000 + frames * frameMs);
    frames += 1;
    if (isSettled) break;
  }
  return {
    balls: runner.getBalls(),
    result: runner.getResult(),
    seconds: (frames * frameMs) / 1000,
  };
}

/** No friction, bouncing between the short rails: only the limit ends it. */
function createEndlessRunner() {
  const rack = createInitialRack().slice(0, 1);
  const simulation = createPoolSimulation(rack, {
    constants: { ROLLING_DECEL: 0, E_CUSHION: 1, MU_CUSHION: 0 },
  });
  simulation.applyShot(0, 60);
  return createShotRunner(simulation, rack);
}

describe("shot runner (AC-24)", () => {
  it.each(SHOTS)("ends identically at every display rate: %j", (shot) => {
    const reference = playShot(shot, 60);
    for (const displayHz of DISPLAY_RATES) {
      const played = playShot(shot, displayHz);
      expect(played.balls).toEqual(reference.balls);
      expect(played.result).toEqual(reference.result);
    }
  });

  it("takes the same time at every display rate", () => {
    const reference = playShot(SHOTS[0], 60).seconds;
    for (const displayHz of DISPLAY_RATES) {
      const { seconds } = playShot(SHOTS[0], displayHz);
      expect(Math.abs(seconds - reference)).toBeLessThan(0.1);
    }
  });

  it("does not cut a shot short on a slow device", () => {
    const reference = playShot(SHOTS[0], 60);
    expect(playShot(SHOTS[0], 10).balls).toEqual(reference.balls);
  });

  it("limits the steps after a long pause", () => {
    const rack = createInitialRack();
    let steps = 0;
    const runner = createShotRunner(
      {
        step: () => {
          steps += 1;
          return {
            pocketedIds: [],
            hasCollisions: false,
            isStillMoving: true,
            firstContactBallId: null,
            cushionHitAfterContact: false,
          };
        },
        syncBallPositions: () => {},
      },
      rack,
    );
    runner.advance(0);
    const frame = runner.advance(60_000);
    expect(steps).toBe(MAX_STEPS_PER_FRAME);
    expect(frame.leftoverMs).toBeLessThan(STEP_MS);
    runner.advance(60_000 + STEP_MS * 1.5);
    expect(steps).toBeLessThanOrEqual(MAX_STEPS_PER_FRAME + 2);
  });

  it("counts the cut-off in steps, not in time", () => {
    for (const displayHz of [10, 144]) {
      const runner = createEndlessRunner();
      for (let frame = 0; frame < 100_000; frame += 1) {
        if (runner.advance((frame * 1000) / displayHz).isSettled) break;
      }
      expect(runner.getStepCount()).toBe(MAX_SHOT_STEPS);
    }
  });

  it("carries no velocity into the next turn after a cut-off", () => {
    const runner = createEndlessRunner();
    for (let frame = 0; frame < 5000; frame += 1) {
      if (runner.advance(frame * STEP_MS).isSettled) break;
    }
    const settled = runner.getBalls();
    const nextTurn = createPoolSimulation(settled);
    expect(nextTurn.step().isStillMoving).toBe(false);
    const afterStep = settled.map((ball) => ({ ...ball }));
    nextTurn.syncBallPositions(afterStep);
    expect(afterStep[0].x).toBe(settled[0].x);
    expect(afterStep[0].y).toBe(settled[0].y);
  });

  it("ignores frames after the shot has settled", () => {
    const rack = createInitialRack().slice(0, 1);
    const simulation = createPoolSimulation(rack);
    simulation.applyShot(0, 10);
    const runner = createShotRunner(simulation, rack);
    let time = 0;
    while (!runner.advance(time).isSettled) time += STEP_MS;
    const settled = runner.getBalls();
    runner.advance(time + 1000);
    expect(runner.getBalls()).toBe(settled);
  });
});
