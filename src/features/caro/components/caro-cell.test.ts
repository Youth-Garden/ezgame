import { describe, expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { PlayerRole } from "@/shared/types/room";
import { CaroCell } from "./caro-cell";

function renderCellClasses(row: number, col: number): string[] {
  const markup = renderToStaticMarkup(
    createElement(CaroCell, {
      row,
      col,
      value: null,
      isLastMove: false,
      isWinningCell: false,
      canClick: false,
      myRole: PlayerRole.HOST,
      onClick: () => {},
    }),
  );
  return (markup.match(/class="([^"]*)"/)?.[1] ?? "").split(" ");
}

describe("CaroCell grid lines (Q-01)", () => {
  test("the button variant does not remove the cell border", () => {
    const classes = renderCellClasses(3, 3);
    expect(classes).not.toContain("border-none");
    expect(classes).toContain("border-solid");
    expect(classes).toContain("border-r");
    expect(classes).toContain("border-b");
  });

  test("the cell is a block box, so no text baseline gap is added below it", () => {
    const classes = renderCellClasses(3, 3);
    expect(classes).not.toContain("inline-flex");
    expect(classes).toContain("flex");
  });
});
