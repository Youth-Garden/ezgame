import type { BidaBall } from "../types";
import {
  createPoolSimulation,
  type BallState,
  type BidaPhysicsConstants,
} from "./bida-engine";
import { createInitialRack } from "./bida-physics";

/** Records the engine after every substep, for the physics tests. */

export interface Placement {
  id: number;
  x: number;
  y: number;
  /** Units per second. */
  vx?: number;
  vy?: number;
}

export interface TestShot {
  angle: number;
  power: number;
  spinX?: number;
  spinY?: number;
}

export function createBalls(placements: Placement[]): BidaBall[] {
  const rack = createInitialRack();
  return placements.map(({ id, x, y, vx = 0, vy = 0 }) => ({
    ...rack[0],
    ...rack.find((ball) => ball.id === id),
    x,
    y,
    vx: vx / 60,
    vy: vy / 60,
  }));
}

export type SubstepFrame = ReadonlyMap<number, Readonly<BallState>>;

export function playSubsteps(
  balls: BidaBall[],
  shot: TestShot | null,
  onFrame: (frame: SubstepFrame, substep: number) => void,
  options: {
    maxSteps?: number;
    constants?: Partial<BidaPhysicsConstants>;
  } = {},
) {
  let substep = 0;
  const simulation = createPoolSimulation(balls, {
    constants: options.constants,
    onSubstep: (frame) => {
      substep += 1;
      onFrame(frame, substep);
    },
  });
  if (shot) {
    simulation.applyShot(shot.angle, shot.power, shot.spinX, shot.spinY);
  }
  const maxSteps = options.maxSteps ?? 1200;
  let isStopped = false;
  let steps = 0;
  while (!isStopped && steps < maxSteps) {
    isStopped = !simulation.step().isStillMoving;
    steps += 1;
  }
  return { isStopped, steps, report: simulation.getShotReport() };
}
