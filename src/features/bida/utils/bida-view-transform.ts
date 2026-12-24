import { TABLE_HEIGHT, TABLE_WIDTH } from "./bida-physics";

/** The canvas shows the 840x440 table inside a 940x540 view with a wood frame. */
export const VIEW_WIDTH = 940;
export const VIEW_HEIGHT = 540;
export const PLAY_OFFSET_X = (VIEW_WIDTH - TABLE_WIDTH) / 2;
export const PLAY_OFFSET_Y = (VIEW_HEIGHT - TABLE_HEIGHT) / 2;

export interface Point {
  x: number;
  y: number;
}

export interface ViewSize {
  width: number;
  height: number;
}

/** Affine map in canvas order: x' = a*x + c*y + e, y' = b*x + d*y + f. */
export type AffineMatrix = readonly [
  a: number,
  b: number,
  c: number,
  d: number,
  e: number,
  f: number,
];

/**
 * View coordinates (what the renderer draws in) to CSS pixels of the canvas.
 * Drawing uses this matrix and input uses its inverse, so both always agree.
 */
export function getViewMatrix(
  { width, height }: ViewSize,
  isVertical: boolean,
): AffineMatrix {
  const scale = isVertical
    ? Math.min(width / VIEW_HEIGHT, height / VIEW_WIDTH)
    : Math.min(width / VIEW_WIDTH, height / VIEW_HEIGHT);
  const offsetX = (VIEW_WIDTH / 2) * scale;
  const offsetY = (VIEW_HEIGHT / 2) * scale;
  return isVertical
    ? [0, scale, -scale, 0, width / 2 + offsetY, height / 2 - offsetX]
    : [scale, 0, 0, scale, width / 2 - offsetX, height / 2 - offsetY];
}

export function tableToScreen(
  point: Point,
  size: ViewSize,
  isVertical: boolean,
): Point {
  const [a, b, c, d, e, f] = getViewMatrix(size, isVertical);
  const viewX = point.x + PLAY_OFFSET_X;
  const viewY = point.y + PLAY_OFFSET_Y;
  return {
    x: a * viewX + c * viewY + e,
    y: b * viewX + d * viewY + f,
  };
}

/** Point relative to the canvas' top-left corner, in CSS pixels, to table units. */
export function screenToTable(
  point: Point,
  size: ViewSize,
  isVertical: boolean,
): Point {
  const [a, b, c, d, e, f] = getViewMatrix(size, isVertical);
  const determinant = a * d - b * c;
  const offsetX = point.x - e;
  const offsetY = point.y - f;
  return {
    x: (d * offsetX - c * offsetY) / determinant - PLAY_OFFSET_X,
    y: (a * offsetY - b * offsetX) / determinant - PLAY_OFFSET_Y,
  };
}
