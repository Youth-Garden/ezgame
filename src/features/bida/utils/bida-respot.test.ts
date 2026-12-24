import { describe, expect, it } from "bun:test";
import type { BidaBall } from "../types";
import {
  BALL_RADIUS,
  createInitialRack,
  PLAY_AREA,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";
import { respawnCueBall, respotEightBall } from "./bida-simulation";

const CENTER_Y = TABLE_HEIGHT / 2;
const FOOT_SPOT_X = TABLE_WIDTH * 0.68;
const HEAD_SPOT_X = TABLE_WIDTH * 0.25;

/** Table with the 8-ball and cue ball down and the given balls placed. */
function tableWith(positions: Array<[x: number, y: number]>): BidaBall[] {
  return createInitialRack().map((ball) => {
    const slot = ball.id - 1 - (ball.id > 8 ? 1 : 0);
    const position = ball.id === 0 || ball.id === 8 ? null : positions[slot];
    return position
      ? { ...ball, x: position[0], y: position[1] }
      : { ...ball, isPocketed: true };
  });
}

const ballById = (balls: BidaBall[], ballId: number) =>
  balls.find((ball) => ball.id === ballId)!;

function smallestGap(balls: BidaBall[], ballId: number): number {
  const placed = ballById(balls, ballId);
  return Math.min(
    ...balls
      .filter((ball) => ball.id !== ballId && !ball.isPocketed)
      .map((ball) => Math.hypot(ball.x - placed.x, ball.y - placed.y)),
  );
}

describe("respotting a ball (AC-17)", () => {
  it("uses the spot itself when it is free", () => {
    const eightBall = ballById(respotEightBall(tableWith([[100, 100]])), 8);
    expect([eightBall.x, eightBall.y]).toEqual([FOOT_SPOT_X, CENTER_Y]);
    expect(eightBall.isPocketed).toBe(false);
  });

  it("moves the 8-ball toward the foot cushion when the spot is taken", () => {
    const balls = respotEightBall(
      tableWith([
        [FOOT_SPOT_X + 3, CENTER_Y - 4],
        [FOOT_SPOT_X + 35, CENTER_Y + 10],
      ]),
    );
    const eightBall = ballById(balls, 8);
    expect(smallestGap(balls, 8)).toBeGreaterThanOrEqual(BALL_RADIUS * 2);
    expect(eightBall.x).toBeGreaterThan(FOOT_SPOT_X);
    expect(eightBall.y).toBe(CENTER_Y);
  });

  it("goes toward the head when the foot side is full", () => {
    const line: Array<[number, number]> = [];
    for (let x = FOOT_SPOT_X; x < PLAY_AREA.right; x += BALL_RADIUS * 2) {
      line.push([x, CENTER_Y]);
    }
    const balls = respotEightBall(tableWith(line));
    expect(smallestGap(balls, 8)).toBeGreaterThanOrEqual(BALL_RADIUS * 2);
    expect(ballById(balls, 8).x).toBeLessThan(FOOT_SPOT_X);
  });

  it("never respawns the cue ball on another ball", () => {
    const balls = respawnCueBall(tableWith([[HEAD_SPOT_X, CENTER_Y]]));
    expect(smallestGap(balls, 0)).toBeGreaterThanOrEqual(BALL_RADIUS * 2);
    expect(ballById(balls, 0).isPocketed).toBe(false);
  });
});
