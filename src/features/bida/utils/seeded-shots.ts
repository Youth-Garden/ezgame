import type { MatchBall } from "../types/match";
import type { SubstepFrame, TestShot } from "./physics-test-kit";
import { createBalls, playSubsteps } from "./physics-test-kit";
import {
  BALL_RADIUS,
  createInitialRack,
  PLAY_AREA,
  POCKETS,
} from "./bida-physics";

/** Seeded random shots for the physics tests; a seed always gives the same one. */

const DIAMETER = 2 * BALL_RADIUS;
const MAX_REST_OVERLAP = 0.1;
/** Largest reach of a pocket in the engine, as a multiple of its radius. */
const POCKET_REACH = 2;

export function createRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = Math.imul(state ^ (state >>> 15), state | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 2 ** 32;
  };
}

type Position = Pick<MatchBall, "id" | "x" | "y">;

/** Every fourth seed is a break, the others a scattered table. */
export function createSeededShot(seed: number) {
  const random = createRandom(seed);
  const between = (from: number, to: number) => from + random() * (to - from);
  const randomPoint = (maxX: number) => ({
    x: between(PLAY_AREA.left + BALL_RADIUS, maxX - BALL_RADIUS),
    y: between(PLAY_AREA.top + BALL_RADIUS, PLAY_AREA.bottom - BALL_RADIUS),
  });

  const positions: Position[] = [];
  const isBreak = seed % 4 === 0;
  if (isBreak) {
    const rack = createInitialRack().slice(1);
    positions.push({ id: 0, ...randomPoint(210) }, ...rack);
  } else {
    const ballCount = 2 + Math.floor(random() * 15);
    while (positions.length < ballCount) {
      const point = randomPoint(PLAY_AREA.right);
      const isFree = positions.every(
        (other) => Math.hypot(other.x - point.x, other.y - point.y) >= DIAMETER,
      );
      if (isFree) positions.push({ id: positions.length, ...point });
    }
  }
  const target = positions[1];
  const aim = Math.atan2(target.y - positions[0].y, target.x - positions[0].x);
  const spinAngle = between(0, 2 * Math.PI);
  const spinSize = random();
  const shot: TestShot = {
    angle: isBreak ? aim + between(-0.05, 0.05) : between(-Math.PI, Math.PI),
    power: between(1, 100),
    spinX: Math.cos(spinAngle) * spinSize,
    spinY: Math.sin(spinAngle) * spinSize,
  };
  return { balls: createBalls(positions), shot };
}

function isAtPocket(ball: { x: number; y: number }): boolean {
  return POCKETS.some(
    (pocket) =>
      Math.hypot(ball.x - pocket.x, ball.y - pocket.y) <
      pocket.radius * POCKET_REACH,
  );
}

const getDepthOutside = (ball: { x: number; y: number }) =>
  Math.max(
    PLAY_AREA.left - ball.x,
    ball.x - PLAY_AREA.right,
    PLAY_AREA.top - ball.y,
    ball.y - PLAY_AREA.bottom,
  );

function findFrameProblem(frame: SubstepFrame): string | null {
  const balls = [...frame.values()].filter((ball) => !ball.pocketed);
  for (const [index, ball] of balls.entries()) {
    const values = [
      ball.x,
      ball.y,
      ball.vx,
      ball.vy,
      ball.wx,
      ball.wy,
      ball.wz,
    ];
    if (!values.every(Number.isFinite))
      return `ball ${ball.id}: invalid number`;
    const depth = getDepthOutside(ball);
    if (depth > 0 && !isAtPocket(ball)) {
      return `ball ${ball.id}: went through a cushion`;
    }
    if (depth > BALL_RADIUS) return `ball ${ball.id}: left the table`;
    // To pass through each other, two centres must come closer than this.
    for (const other of balls.slice(index + 1)) {
      if (Math.hypot(ball.x - other.x, ball.y - other.y) < BALL_RADIUS) {
        return `balls ${ball.id} and ${other.id}: went through each other`;
      }
    }
  }
  return null;
}

function findRestProblem(frame: SubstepFrame): string | null {
  const balls = [...frame.values()].filter((ball) => !ball.pocketed);
  for (const [index, ball] of balls.entries()) {
    const overlap = getDepthOutside(ball) + BALL_RADIUS;
    if (overlap > MAX_REST_OVERLAP && !isAtPocket(ball)) {
      return `ball ${ball.id}: rests ${overlap.toFixed(3)} inside a cushion`;
    }
    for (const other of balls.slice(index + 1)) {
      const depth = DIAMETER - Math.hypot(ball.x - other.x, ball.y - other.y);
      if (depth > MAX_REST_OVERLAP) {
        return `balls ${ball.id} and ${other.id}: overlap ${depth.toFixed(3)}`;
      }
    }
  }
  return null;
}

/** Null when the shot keeps every promise of AC-27 and AC-28. */
export function findShotProblem(seed: number): string | null {
  const { balls, shot } = createSeededShot(seed);
  let problem: string | null = null;
  let lastFrame: SubstepFrame = new Map();
  const { isStopped } = playSubsteps(balls, shot, (frame) => {
    problem ??= findFrameProblem(frame);
    lastFrame = frame;
  });
  if (problem) return problem;
  if (!isStopped) return "still moving after 20 seconds";
  return findRestProblem(lastFrame);
}
