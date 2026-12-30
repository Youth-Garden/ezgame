import { PlayerRole } from "@/shared/types/room";
import { BidaTurnState } from "../types";
import type { SeatRole } from "../types/match";

export type { SeatRole };

export function getOtherSeat(seat: SeatRole): SeatRole {
  return seat === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;
}

/**
 * The breaker alternates. It depends only on the previous breaker, which both
 * clients know, never on who accepted the rematch.
 */
export function getRematchBreaker(previousBreaker: SeatRole): SeatRole {
  return getOtherSeat(previousBreaker);
}

export function canControlTable(input: {
  isMyTurn: boolean;
  isOpponentOnline: boolean;
  isGameStarted: boolean;
  turnState: BidaTurnState;
}): boolean {
  return (
    input.isMyTurn &&
    input.isOpponentOnline &&
    input.isGameStarted &&
    (input.turnState === BidaTurnState.AIMING ||
      input.turnState === BidaTurnState.BALL_IN_HAND)
  );
}
