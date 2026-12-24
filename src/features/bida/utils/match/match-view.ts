import { GameWinner, PlayerRole } from "@/shared/types/room";
import { BidaTurnState } from "../../types";
import {
  BallInHand,
  MatchPhase,
  type MatchResult,
  type MatchState,
  type PocketId,
  type TablePoint,
} from "../../types/match";
import { POCKETS } from "../bida-physics";

/** A finger is wider than a pocket mouth. */
const POCKET_TAP_REACH = 1.6;

export function toGameWinner(result: MatchResult | null): GameWinner | null {
  if (!result) return null;
  if (result.winner === PlayerRole.HOST) return GameWinner.HOST;
  return result.winner === PlayerRole.GUEST
    ? GameWinner.GUEST
    : GameWinner.DRAW;
}

/**
 * What the cue input may do. With ball in hand a press either moves the cue
 * ball or aims, so the page says which: `isPlacingCueBall`.
 */
export function getTableTurnState(
  state: MatchState,
  isPlacingCueBall: boolean,
): BidaTurnState {
  switch (state.phase) {
    case MatchPhase.GAME_OVER:
      return BidaTurnState.GAME_OVER;
    case MatchPhase.BREAK:
    case MatchPhase.BALL_IN_HAND:
    case MatchPhase.AIMING:
      return isPlacingCueBall && state.ballInHand !== BallInHand.NONE
        ? BidaTurnState.BALL_IN_HAND
        : BidaTurnState.AIMING;
    default:
      // No shot can be made while balls roll or a decision is open.
      return BidaTurnState.ROLLING;
  }
}

export function findPocketAt(point: TablePoint): PocketId | null {
  const pocket = POCKETS.find(
    (candidate) =>
      Math.hypot(point.x - candidate.x, point.y - candidate.y) <=
      candidate.radius * POCKET_TAP_REACH,
  );
  return pocket?.id ?? null;
}
