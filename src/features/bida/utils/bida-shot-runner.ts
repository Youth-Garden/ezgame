import type { BidaBall } from "../types";
import { BIDA_PHYSICS_CONSTANTS } from "./bida-engine";
import type { BidaSimulation, SimulationStepResult } from "./bida-simulation";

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
  getBalls: () => BidaBall[];
  getPreviousBalls: () => BidaBall[];
  /** Outcome of the whole shot so far, for the rules. */
  getResult: () => SimulationStepResult;
  getStepCount: () => number;
}

export function stopAllBalls(balls: BidaBall[]): BidaBall[] {
  return balls.map((ball) => ({ ...ball, vx: 0, vy: 0 }));
}

export function createShotRunner(
  simulation: Pick<BidaSimulation, "step" | "syncBallPositions">,
  initialBalls: BidaBall[],
): ShotRunner {
  let balls = initialBalls;
  let previousBalls = initialBalls;
  let lastFrameTime: number | null = null;
  let accumulatedMs = 0;
  let isSettled = false;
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
      isSettled = !stepResult.isStillMoving || stepCount >= MAX_SHOT_STEPS;
    }

    if (isSettled) balls = stopAllBalls(balls);
    frame.leftoverMs = isSettled ? 0 : accumulatedMs;
    frame.isSettled = isSettled;
    return frame;
  };

  return {
    advance,
    getBalls: () => balls,
    getPreviousBalls: () => previousBalls,
    getResult: () => result,
    getStepCount: () => stepCount,
  };
}
