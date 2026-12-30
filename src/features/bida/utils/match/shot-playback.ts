import type { BidaBall } from "../../types";
import type { PendingShot, ShotReport } from "../../types/match";
import {
  createPoolSimulation,
  type BidaPhysicsConstants,
} from "../bida-engine";
import { createShotRunner, type ShotFrame } from "../bida-shot-runner";
import { toTableBalls } from "./engine-shot";

/** A shot shown on a display. It depends only on the shot, never on timing. */
export interface ShotPlayback {
  /** Call once per animation frame with the display timestamp. */
  advance: (frameTime: number) => ShotFrame;
  /** Plays the rest at once and silently, for a tab that is out of view. */
  finish: () => void;
  getBalls: () => BidaBall[];
  getPreviousBalls: () => BidaBall[];
  isSettled: () => boolean;
  /** Null while rolling, and null when the balls did not stop in time. */
  getReport: () => ShotReport | null;
  getStepCount: () => number;
}

export type ShotPlaybackFactory = (
  shot: Pick<PendingShot, "input" | "startBalls">,
) => ShotPlayback;

export function createShotPlayback(
  shot: Pick<PendingShot, "input" | "startBalls">,
  options?: { constants?: Partial<BidaPhysicsConstants> },
): ShotPlayback {
  const startBalls = toTableBalls(shot.startBalls);
  const simulation = createPoolSimulation(startBalls, options);
  const { angle, power, spinX, spinY } = shot.input;
  simulation.applyShot(angle, power, spinX, spinY);
  const runner = createShotRunner(simulation, startBalls);
  let isSettled = false;

  return {
    advance: (frameTime) => {
      const frame = runner.advance(frameTime);
      isSettled = frame.isSettled;
      return frame;
    },
    finish: () => {
      isSettled = runner.finish().isSettled;
    },
    getBalls: runner.getBalls,
    getPreviousBalls: runner.getPreviousBalls,
    isSettled: () => isSettled,
    getReport: runner.getReport,
    getStepCount: runner.getStepCount,
  };
}
