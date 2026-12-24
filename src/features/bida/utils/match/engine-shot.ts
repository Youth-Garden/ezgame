import type { BidaBall } from "../../types";
import type { MatchBall, PendingShot, ShotReport } from "../../types/match";
import { BIDA_PHYSICS_CONSTANTS, createPoolSimulation } from "../bida-engine";
import { createInitialRack } from "../bida-physics";

/** Every real shot stops well before this; see AC-28. */
export const MAX_SHOT_SECONDS = 20;
const MAX_STEPS = MAX_SHOT_SECONDS * BIDA_PHYSICS_CONSTANTS.STEP_HZ;

/** Match balls with the colours and sizes the engine and the table need. */
export function toTableBalls(matchBalls: MatchBall[]): BidaBall[] {
  return createInitialRack().map((rackBall) => {
    const ball = matchBalls.find((candidate) => candidate.id === rackBall.id);
    return ball
      ? { ...rackBall, x: ball.x, y: ball.y, isPocketed: ball.pocketed }
      : { ...rackBall, isPocketed: true };
  });
}

/**
 * Plays a shot without a display, for the server, the bot and tests. Null
 * means that the balls did not stop in time: that is a fault to log, never a
 * result to settle.
 */
export function simulateShot(
  shot: Pick<PendingShot, "input" | "startBalls">,
): ShotReport | null {
  const simulation = createPoolSimulation(toTableBalls(shot.startBalls));
  const { angle, power, spinX, spinY } = shot.input;
  simulation.applyShot(angle, power, spinX, spinY);
  for (let step = 0; step < MAX_STEPS; step += 1) {
    if (!simulation.step().isStillMoving) return simulation.getShotReport();
  }
  return null;
}
