import { describe, expect, it } from "bun:test";
import { PLAY_AREA, TABLE_HEIGHT, TABLE_WIDTH } from "./bida-physics";
import {
  screenToTable,
  tableToScreen,
  type Point,
  type ViewSize,
} from "./bida-view-transform";

const TABLE_POINTS: Point[] = [
  { x: 210, y: 220 },
  { x: TABLE_WIDTH / 2, y: TABLE_HEIGHT / 2 },
  { x: PLAY_AREA.left, y: PLAY_AREA.top },
  { x: PLAY_AREA.right, y: PLAY_AREA.top },
  { x: PLAY_AREA.left, y: PLAY_AREA.bottom },
  { x: PLAY_AREA.right, y: PLAY_AREA.bottom },
];

/** Canvas sizes on the matrix, plus letterboxed ones on both axes. */
const HORIZONTAL_SIZES: ViewSize[] = [
  { width: 344, height: 344 * (540 / 940) },
  { width: 374, height: 374 * (540 / 940) },
  { width: 520, height: 520 * (540 / 940) },
  { width: 720, height: 720 * (540 / 940) },
  { width: 720, height: 600 },
  { width: 900, height: 300 },
];

function largestRoundTripError(sizes: ViewSize[], isVertical: boolean): number {
  let largest = 0;
  for (const size of sizes) {
    for (const point of TABLE_POINTS) {
      const mapped = screenToTable(
        tableToScreen(point, size, isVertical),
        size,
        isVertical,
      );
      largest = Math.max(
        largest,
        Math.hypot(mapped.x - point.x, mapped.y - point.y),
      );
    }
  }
  return largest;
}

const VERTICAL_SIZES = HORIZONTAL_SIZES.map(({ width, height }) => ({
  width: height,
  height: width,
}));

describe("bida view transform (AC-36)", () => {
  it("draws the table centred in the 940x540 view", () => {
    const size = { width: 940, height: 540 };
    expect(tableToScreen({ x: 0, y: 0 }, size, false)).toEqual({
      x: 50,
      y: 50,
    });
    expect(tableToScreen({ x: 840, y: 440 }, size, false)).toEqual({
      x: 890,
      y: 490,
    });
  });

  it("maps a pointer over a drawn point back to that point", () => {
    expect(largestRoundTripError(HORIZONTAL_SIZES, false)).toBeLessThan(0.5);
  });

  it("maps the rotated table back as well", () => {
    expect(largestRoundTripError(VERTICAL_SIZES, true)).toBeLessThan(0.5);
  });

  it("turns the table a quarter clockwise when vertical", () => {
    const size = { width: 540, height: 940 };
    expect(screenToTable({ x: 490, y: 50 }, size, true)).toEqual({
      x: 0,
      y: 0,
    });
    expect(screenToTable({ x: 50, y: 890 }, size, true)).toEqual({
      x: 840,
      y: 440,
    });
  });

  it("aims exactly at the ball under the pointer", () => {
    const size = HORIZONTAL_SIZES[3];
    const cueBall = { x: 120, y: 90 };
    const target = { x: 700, y: 380 };
    const pointer = screenToTable(
      tableToScreen(target, size, false),
      size,
      false,
    );
    const aimed = Math.atan2(pointer.y - cueBall.y, pointer.x - cueBall.x);
    const expected = Math.atan2(target.y - cueBall.y, target.x - cueBall.x);
    expect(Math.abs(aimed - expected)).toBeLessThan(1e-9);
  });
});
