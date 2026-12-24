import type { PocketId } from "../types/match";
import { POCKETS } from "./bida-physics";
import { PLAY_OFFSET_X, PLAY_OFFSET_Y } from "./bida-view-transform";

const RING_GAP = 5;
const CALLED_COLOUR = "#f5c451";
const OPEN_COLOUR = "rgba(255,255,255,0.55)";

/**
 * Marks the pockets for the 8-ball call (AC-21) in view coordinates: a dashed
 * ring on each pocket that can be chosen and a solid ring on the called one.
 * The two differ in shape as well as in colour.
 */
export function drawPocketCall(
  ctx: CanvasRenderingContext2D,
  calledPocket: PocketId | null,
  isChoosing: boolean,
): void {
  ctx.save();
  for (const pocket of POCKETS) {
    const isCalled = pocket.id === calledPocket;
    if (!isCalled && !isChoosing) continue;
    ctx.beginPath();
    ctx.arc(
      PLAY_OFFSET_X + pocket.x,
      PLAY_OFFSET_Y + pocket.y,
      pocket.radius + RING_GAP,
      0,
      Math.PI * 2,
    );
    ctx.setLineDash(isCalled ? [] : [6, 6]);
    ctx.lineWidth = isCalled ? 4 : 2;
    ctx.strokeStyle = isCalled ? CALLED_COLOUR : OPEN_COLOUR;
    ctx.stroke();
  }
  ctx.restore();
}
