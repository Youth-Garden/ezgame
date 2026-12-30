import { CushionSide, type TablePoint } from "../types/match";
import {
  BALL_RADIUS,
  PLAY_AREA,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "./bida-physics";

/** Rail shape shared by the engine and the aim guide, so that both agree. */

/** Rounding of the rubber where a cushion ends at a pocket. */
export const JAW_RADIUS = 3;

/**
 * How far the centre of a ball may be off without touching a jaw. Chosen to
 * keep the difficulty from before there were jaws: the corner has the same
 * free width, and the side pocket the same range of aiming angles, because a
 * rounded jaw also steers a near miss in.
 */
export const SIDE_FREE_WIDTH = 30;
export const CORNER_FREE_WIDTH = 13.65;
const SIDE_OPENING = SIDE_FREE_WIDTH + 2 * BALL_RADIUS;
const CORNER_OPENING = CORNER_FREE_WIDTH + 2 * BALL_RADIUS;

/** Pocket middle to the centre of a side jaw. */
const SIDE_JAW_OFFSET = SIDE_OPENING / 2 + JAW_RADIUS;
/**
 * Play-area corner to the centre of a corner jaw, along the cushion. The two
 * centres are sqrt(2) * (offset + radius) apart, which must leave the opening
 * between two rounded ends.
 */
const CORNER_JAW_OFFSET =
  (CORNER_OPENING + 2 * JAW_RADIUS) / Math.SQRT2 - JAW_RADIUS;

const LEFT_JAW_X = PLAY_AREA.left + CORNER_JAW_OFFSET;
const TOP_JAW_Y = PLAY_AREA.top + CORNER_JAW_OFFSET;
const SIDE_JAW_X = TABLE_WIDTH / 2 - SIDE_JAW_OFFSET;

/** Where a cushion is straight, for the centre of a ball. */
export const TOP_BOTTOM_SEGMENTS: ReadonlyArray<readonly [number, number]> = [
  [LEFT_JAW_X, SIDE_JAW_X],
  [TABLE_WIDTH - SIDE_JAW_X, TABLE_WIDTH - LEFT_JAW_X],
];
export const LEFT_RIGHT_SEGMENTS: ReadonlyArray<readonly [number, number]> = [
  [TOP_JAW_Y, TABLE_HEIGHT - TOP_JAW_Y],
];

/** Centre of the rounded end of a cushion. */
export interface JawTip extends TablePoint {
  side: CushionSide;
}

const horizontalTips = [
  { side: CushionSide.TOP, y: PLAY_AREA.top - JAW_RADIUS },
  { side: CushionSide.BOTTOM, y: PLAY_AREA.bottom + JAW_RADIUS },
].flatMap(({ side, y }) =>
  TOP_BOTTOM_SEGMENTS.flat().map((x) => ({ side, x, y })),
);
const verticalTips = [
  { side: CushionSide.LEFT, x: PLAY_AREA.left - JAW_RADIUS },
  { side: CushionSide.RIGHT, x: PLAY_AREA.right + JAW_RADIUS },
].flatMap(({ side, x }) =>
  LEFT_RIGHT_SEGMENTS.flat().map((y) => ({ side, x, y })),
);
export const JAW_TIPS: readonly JawTip[] = [...horizontalTips, ...verticalTips];

/** Distance from a jaw tip at which a ball touches it. */
export const JAW_CONTACT_DISTANCE = BALL_RADIUS + JAW_RADIUS;
