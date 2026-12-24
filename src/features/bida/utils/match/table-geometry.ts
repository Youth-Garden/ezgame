import {
  BallInHand,
  CushionSide,
  MatchRejection,
  type MatchBall,
  type TablePoint,
} from "../../types/match";
import {
  BALL_RADIUS,
  PLAY_AREA,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "../bida-physics";

export const HEAD_STRING_X = TABLE_WIDTH * 0.25;
export const HEAD_SPOT: TablePoint = { x: HEAD_STRING_X, y: TABLE_HEIGHT / 2 };
export const FOOT_SPOT: TablePoint = {
  x: TABLE_WIDTH * 0.68,
  y: TABLE_HEIGHT / 2,
};
/** A ball this close to a cushion counts as touching it. */
export const CUSHION_TOUCH_TOLERANCE = 0.1;

const BALL_DIAMETER = BALL_RADIUS * 2;
/** Room for rounding only: touching is legal, overlapping is not. */
const ROUNDING = 1e-6;
/** Gap left when the program itself places a ball next to another one. */
const RESPOT_GAP = 0.1;
const CENTER_BOUNDS = {
  left: PLAY_AREA.left + BALL_RADIUS,
  right: PLAY_AREA.right - BALL_RADIUS,
  top: PLAY_AREA.top + BALL_RADIUS,
  bottom: PLAY_AREA.bottom - BALL_RADIUS,
};

const distanceBetween = (from: TablePoint, to: TablePoint) =>
  Math.hypot(to.x - from.x, to.y - from.y);

/** Null when the cue ball may be played from here (AC-15). */
export function findPlacementProblem(
  position: TablePoint,
  balls: MatchBall[],
  ballInHand: BallInHand,
): MatchRejection | null {
  if (ballInHand === BallInHand.NONE) {
    return MatchRejection.CUE_BALL_NOT_IN_HAND;
  }
  const isInsideTable =
    position.x >= CENTER_BOUNDS.left - ROUNDING &&
    position.x <= CENTER_BOUNDS.right + ROUNDING &&
    position.y >= CENTER_BOUNDS.top - ROUNDING &&
    position.y <= CENTER_BOUNDS.bottom + ROUNDING;
  // Written so that NaN is refused as well.
  if (!isInsideTable) return MatchRejection.CUE_BALL_OUT_OF_TABLE;
  if (
    ballInHand === BallInHand.BEHIND_HEAD_STRING &&
    position.x > HEAD_STRING_X + ROUNDING
  ) {
    return MatchRejection.CUE_BALL_BEYOND_HEAD_STRING;
  }
  const isOverlapping = balls.some(
    (ball) =>
      ball.id !== 0 &&
      !ball.pocketed &&
      distanceBetween(position, ball) < BALL_DIAMETER - ROUNDING,
  );
  return isOverlapping ? MatchRejection.CUE_BALL_OVERLAPS : null;
}

/**
 * Nearest free place for a respotted ball (AC-17): on the long axis toward
 * the foot cushion, then toward the head. `maxX` keeps the cue ball behind
 * the head string when it has to be.
 */
export function findFreePosition(
  obstacles: TablePoint[],
  spot: TablePoint,
  maxX: number = CENTER_BOUNDS.right,
): TablePoint {
  const clearance = BALL_DIAMETER + RESPOT_GAP;
  const isFree = (point: TablePoint) =>
    point.x >= CENTER_BOUNDS.left &&
    point.x <= maxX &&
    obstacles.every(
      (obstacle) => distanceBetween(point, obstacle) >= clearance - ROUNDING,
    );

  // Only the spot and the places touching another ball can be the nearest.
  const candidates = [spot.x];
  obstacles.forEach((obstacle) => {
    const offsetY = Math.abs(obstacle.y - spot.y);
    if (offsetY >= clearance) return;
    const offsetX = Math.sqrt(clearance ** 2 - offsetY ** 2);
    candidates.push(obstacle.x + offsetX, obstacle.x - offsetX);
  });
  const free = candidates.filter((x) => isFree({ x, y: spot.y }));
  const towardFoot = free.filter((x) => x >= spot.x);
  if (towardFoot.length > 0) return { x: Math.min(...towardFoot), y: spot.y };
  if (free.length > 0) return { x: Math.max(...free), y: spot.y };
  return findNearestOffAxis(isFree, spot, maxX);
}

/** The whole axis is blocked, which is only likely behind the head string. */
function findNearestOffAxis(
  isFree: (point: TablePoint) => boolean,
  spot: TablePoint,
  maxX: number,
): TablePoint {
  const gridStep = BALL_RADIUS / 4;
  let nearest: TablePoint | null = null;
  let nearestDistance = Infinity;
  for (let x = maxX; x >= CENTER_BOUNDS.left; x -= gridStep) {
    for (let y = CENTER_BOUNDS.top; y <= CENTER_BOUNDS.bottom; y += gridStep) {
      const distance = distanceBetween(spot, { x, y });
      if (distance < nearestDistance && isFree({ x, y })) {
        nearest = { x, y };
        nearestDistance = distance;
      }
    }
  }
  if (!nearest) throw new Error("No free position on the table");
  return nearest;
}

/** Puts a ball back on its spot, or on the nearest free place. */
export function respotMatchBall(
  balls: MatchBall[],
  ballId: number,
  spot: TablePoint,
  maxX?: number,
): MatchBall[] {
  const obstacles = balls.filter(
    (ball) => ball.id !== ballId && !ball.pocketed,
  );
  const position = findFreePosition(obstacles, spot, maxX);
  return balls.map((ball) =>
    ball.id === ballId ? { ...ball, ...position, pocketed: false } : ball,
  );
}

export function isTouchingCushion(
  position: TablePoint,
  side: CushionSide,
): boolean {
  const gapBySide: Record<CushionSide, number> = {
    [CushionSide.LEFT]: position.x - CENTER_BOUNDS.left,
    [CushionSide.RIGHT]: CENTER_BOUNDS.right - position.x,
    [CushionSide.TOP]: position.y - CENTER_BOUNDS.top,
    [CushionSide.BOTTOM]: CENTER_BOUNDS.bottom - position.y,
  };
  return gapBySide[side] <= CUSHION_TOUCH_TOLERANCE;
}
