import type { BidaBall } from "../types";
import type { ShotReport } from "../types/match";
import { BIDA_PHYSICS_CONSTANTS, type PoolSimulation } from "./bida-engine";
import type { SimulationStepResult } from "./bida-simulation";

export const STEP_MS = 1000 / BIDA_PHYSICS_CONSTANTS.STEP_HZ;
/** Safety net only: every real shot stops on its own well before 20 s. */
export const MAX_SHOT_STEPS = 20 * BIDA_PHYSICS_CONSTANTS.STEP_HZ;
/** A frame longer than this many steps slows the shot down instead of jumping. */
export const MAX_STEPS_PER_FRAME = 5;

/** Repeated subtraction of 1000/60 drifts; without this a due step slips a frame. */
const ROUNDING_MS = 1e-6;

export interface ShotFrame {
  pocketedIds: number[];
  hasCollisions: boolean;
  /** Time since the last step, for blending between the two snapshots. */
  leftoverMs: number;
  isSettled: boolean;
}

export interface ShotRunner {
  /** Advances to the display timestamp; call once per animation frame. */
  advance: (frameTime: number) => ShotFrame;
  /**
   * Plays the rest of the shot at once, for a tab that went out of view. The
   * frame it returns carries no sound events on purpose.
   */
  finish: () => ShotFrame;
  getBalls: () => BidaBall[];
  getPreviousBalls: () => BidaBall[];
  /** Totals of the whole shot so far, for sound and display. */
  getResult: () => SimulationStepResult;
  /**
   * What the rules need (AC-35). Null until the balls have stopped, and null
   * for good when they did not stop in time: that shot must not be settled.
   */
  getReport: () => ShotReport | null;
  getStepCount: () => number;
}

export type ShotRunnerSimulation = Pick<
  PoolSimulation,
  "step" | "syncBallPositions"
> &
  Partial<Pick<PoolSimulation, "getShotReport">>;

export function stopAllBalls(balls: BidaBall[]): BidaBall[] {
  return balls.map((ball) => ({ ...ball, vx: 0, vy: 0 }));
}

export function createShotRunner(
  simulation: ShotRunnerSimulation,
  initialBalls: BidaBall[],
): ShotRunner {
  let balls = initialBalls;
  let previousBalls = initialBalls;
  let lastFrameTime: number | null = null;
  let accumulatedMs = 0;
  let isSettled = false;
  let hasTimedOut = false;
  let stepCount = 0;
  let result: SimulationStepResult = {
    pocketedIds: [],
    hasCollisions: false,
    isStillMoving: true,
    firstContactBallId: null,
    cushionHitAfterContact: false,
  };

  const runStep = () => {
    const stepResult = simulation.step();
    stepCount += 1;
    const pocketedIds = [...result.pocketedIds, ...stepResult.pocketedIds];
    previousBalls = balls;
    balls = balls.map((ball) => ({ ...ball }));
    simulation.syncBallPositions(balls);
    balls.forEach((ball) => {
      if (pocketedIds.includes(ball.id)) ball.isPocketed = true;
    });
    result = {
      ...stepResult,
      pocketedIds,
      hasCollisions: result.hasCollisions || stepResult.hasCollisions,
    };
    if (!stepResult.isStillMoving) {
      isSettled = true;
    } else if (stepCount >= MAX_SHOT_STEPS) {
      isSettled = true;
      hasTimedOut = true;
    }
    if (isSettled) balls = stopAllBalls(balls);
    return stepResult;
  };

  const advance = (frameTime: number): ShotFrame => {
    const frame: ShotFrame = {
      pocketedIds: [],
      hasCollisions: false,
      leftoverMs: 0,
      isSettled,
    };
    if (isSettled) return frame;

    const elapsedMs = Math.max(0, frameTime - (lastFrameTime ?? frameTime));
    lastFrameTime = frameTime;
    accumulatedMs = Math.min(
      accumulatedMs + elapsedMs,
      MAX_STEPS_PER_FRAME * STEP_MS,
    );

    while (accumulatedMs >= STEP_MS - ROUNDING_MS && !isSettled) {
      accumulatedMs = Math.max(0, accumulatedMs - STEP_MS);
      const stepResult = runStep();
      frame.pocketedIds.push(...stepResult.pocketedIds);
      frame.hasCollisions ||= stepResult.hasCollisions;
    }

    frame.leftoverMs = isSettled ? 0 : accumulatedMs;
    frame.isSettled = isSettled;
    return frame;
  };

  const finish = (): ShotFrame => {
    while (!isSettled) runStep();
    // The renderer blends from the previous snapshot; there is nothing to blend.
    previousBalls = balls;
    return { pocketedIds: [], hasCollisions: false, leftoverMs: 0, isSettled };
  };

  return {
    advance,
    finish,
    getBalls: () => balls,
    getPreviousBalls: () => previousBalls,
    getResult: () => result,
    getReport: () =>
      isSettled && !hasTimedOut ? (simulation.getShotReport?.() ?? null) : null,
    getStepCount: () => stepCount,
  };
}
