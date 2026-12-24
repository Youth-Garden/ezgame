import { PlayerRole } from "@/shared/types/room";

export type SeatRole = PlayerRole.HOST | PlayerRole.GUEST;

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
