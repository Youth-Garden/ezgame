import type { PendingShot, ShotReport } from "../../types/match";
import { BIDA_PHYSICS_CONSTANTS, createPoolSimulation } from "../bida-engine";
import { createInitialRack } from "../bida-physics";

/** Every real shot stops well before this; see AC-28. */
export const MAX_SHOT_SECONDS = 20;
const MAX_STEPS = MAX_SHOT_SECONDS * BIDA_PHYSICS_CONSTANTS.STEP_HZ;

/**
 * Plays a shot without a display, for the server, the bot and tests. Null
 * means that the balls did not stop in time: that is a fault to log, never a
 * result to settle.
 */
export function simulateShot(
  shot: Pick<PendingShot, "input" | "startBalls">,
): ShotReport | null {
  const balls = createInitialRack().map((rackBall) => {
    const start = shot.startBalls.find((ball) => ball.id === rackBall.id);
    return start
      ? { ...rackBall, x: start.x, y: start.y, isPocketed: start.pocketed }
      : { ...rackBall, isPocketed: true };
  });
  const simulation = createPoolSimulation(balls);
  const { angle, power, spinX, spinY } = shot.input;
  simulation.applyShot(angle, power, spinX, spinY);
  for (let step = 0; step < MAX_STEPS; step += 1) {
    if (!simulation.step().isStillMoving) return simulation.getShotReport();
  }
  return null;
}
