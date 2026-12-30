import { describe, expect, it } from "bun:test";
import {
  BallInHand,
  CushionSide,
  MatchRejection,
  type MatchBall,
  type TablePoint,
} from "../../types/match";
import { BALL_RADIUS, PLAY_AREA } from "../bida-physics";
import {
  findFreePosition,
  findPlacementProblem,
  FOOT_SPOT,
  HEAD_SPOT,
  HEAD_STRING_X,
  isTouchingCushion,
  respotMatchBall,
} from "./table-geometry";

const DIAMETER = BALL_RADIUS * 2;
const LEFT = PLAY_AREA.left + BALL_RADIUS;
const TOP = PLAY_AREA.top + BALL_RADIUS;

const ballAt = (id: number, x: number, y: number): MatchBall => ({
  id,
  x,
  y,
  pocketed: false,
});
const gapTo = (point: TablePoint, balls: TablePoint[]) =>
  Math.min(
    ...balls.map((ball) => Math.hypot(ball.x - point.x, ball.y - point.y)),
  );

describe("cue ball placement", () => {
  const balls = [ballAt(0, 100, 100), ballAt(1, 300, 200)];
  const place = (x: number, y: number, ballInHand = BallInHand.ANYWHERE) =>
    findPlacementProblem({ x, y }, balls, ballInHand);

  it("AC-15: touching a ball or a cushion is allowed, overlapping is not", () => {
    expect(place(300 + DIAMETER, 200)).toBeNull();
    expect(place(300 + DIAMETER - 0.01, 200)).toBe(
      MatchRejection.CUE_BALL_OVERLAPS,
    );
    expect(place(LEFT, TOP)).toBeNull();
    expect(place(LEFT - 0.01, TOP)).toBe(MatchRejection.CUE_BALL_OUT_OF_TABLE);
    expect(place(LEFT, TOP - 0.01)).toBe(MatchRejection.CUE_BALL_OUT_OF_TABLE);
  });

  it("AC-15: the head string limits the cue ball only when restricted", () => {
    const restricted = BallInHand.BEHIND_HEAD_STRING;
    expect(place(HEAD_STRING_X, 200, restricted)).toBeNull();
    expect(place(HEAD_STRING_X + 0.01, 200, restricted)).toBe(
      MatchRejection.CUE_BALL_BEYOND_HEAD_STRING,
    );
    expect(place(HEAD_STRING_X + 0.01, 200)).toBeNull();
  });

  it("AC-15: ignores the cue ball itself and pocketed balls", () => {
    expect(place(101, 100)).toBeNull();
    const pocketed = [{ ...balls[1], pocketed: true }];
    expect(
      findPlacementProblem({ x: 300, y: 200 }, pocketed, BallInHand.ANYWHERE),
    ).toBeNull();
  });

  it("AC-15: refuses broken numbers and a ball that is not in hand", () => {
    expect(place(Number.NaN, 200)).toBe(MatchRejection.CUE_BALL_OUT_OF_TABLE);
    expect(place(400, Infinity)).toBe(MatchRejection.CUE_BALL_OUT_OF_TABLE);
    expect(place(400, 200, BallInHand.NONE)).toBe(
      MatchRejection.CUE_BALL_NOT_IN_HAND,
    );
  });
});

describe("respotting", () => {
  it("AC-17: uses the spot, then the foot side, then the head side", () => {
    expect(findFreePosition([], FOOT_SPOT)).toEqual(FOOT_SPOT);

    const onSpot = [FOOT_SPOT];
    const footSide = findFreePosition(onSpot, FOOT_SPOT);
    expect(footSide.y).toBe(FOOT_SPOT.y);
    expect(footSide.x).toBeGreaterThan(FOOT_SPOT.x);
    expect(footSide.x - FOOT_SPOT.x).toBeLessThan(DIAMETER + 0.2);

    const fullFootSide: TablePoint[] = [];
    for (let x = FOOT_SPOT.x; x < PLAY_AREA.right; x += DIAMETER) {
      fullFootSide.push({ x, y: FOOT_SPOT.y });
    }
    const headSide = findFreePosition(fullFootSide, FOOT_SPOT);
    expect(headSide.x).toBeLessThan(FOOT_SPOT.x);
    expect(gapTo(headSide, fullFootSide)).toBeGreaterThanOrEqual(DIAMETER);
  });

  it("AC-17: a cue ball behind the head string stays behind it", () => {
    const balls = [ballAt(0, 0, 0), ballAt(1, HEAD_SPOT.x, HEAD_SPOT.y)];
    const [cueBall] = respotMatchBall(balls, 0, HEAD_SPOT, HEAD_STRING_X);
    expect(cueBall.x).toBeLessThan(HEAD_STRING_X);
    expect(
      findPlacementProblem(cueBall, balls, BallInHand.BEHIND_HEAD_STRING),
    ).toBeNull();
  });

  it("AC-17: never overlaps, even when the whole axis is blocked", () => {
    const wall: TablePoint[] = [];
    for (let x = LEFT; x <= HEAD_STRING_X + DIAMETER; x += DIAMETER) {
      wall.push({ x, y: HEAD_SPOT.y });
    }
    const position = findFreePosition(wall, HEAD_SPOT, HEAD_STRING_X);
    expect(gapTo(position, wall)).toBeGreaterThanOrEqual(DIAMETER);
    expect(position.x).toBeLessThanOrEqual(HEAD_STRING_X);
    expect(position.y).not.toBe(HEAD_SPOT.y);
  });
});

describe("balls touching a cushion", () => {
  it("AC-13: only a ball resting against that side counts", () => {
    expect(isTouchingCushion({ x: LEFT, y: 200 }, CushionSide.LEFT)).toBe(true);
    expect(isTouchingCushion({ x: LEFT, y: 200 }, CushionSide.TOP)).toBe(false);
    expect(isTouchingCushion({ x: LEFT + 1, y: 200 }, CushionSide.LEFT)).toBe(
      false,
    );
    expect(
      isTouchingCushion(
        { x: 400, y: PLAY_AREA.bottom - BALL_RADIUS },
        CushionSide.BOTTOM,
      ),
    ).toBe(true);
  });
});
