import { GameWinner, PlayerRole } from "@/shared/types/room";
import {
  BidaTurnState,
  type BidaBall,
  type BidaBallType,
  type BidaFoulCode,
  type BidaSyncPayload,
} from "../types";
import type { SeatRole } from "../types/match";

export type { SeatRole };

export interface BidaMatchSnapshot {
  balls: BidaBall[];
  currentTurn: SeatRole;
  turnState: BidaTurnState;
  assignedGroups: Record<SeatRole, BidaBallType | null>;
  isBreakShot: boolean;
  lastFoul: BidaFoulCode | null;
  winner: GameWinner | null;
  breaker: SeatRole;
}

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

export function getPhaseAfterShot(outcome: {
  winner: GameWinner | null;
  isBallInHand?: boolean;
}): BidaTurnState {
  if (outcome.winner) return BidaTurnState.GAME_OVER;
  return outcome.isBallInHand
    ? BidaTurnState.BALL_IN_HAND
    : BidaTurnState.AIMING;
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

/** True when both players accepted the same rematch and it already started. */
export function isRepeatedRematch(input: {
  isFreshRack: boolean;
  turnState: BidaTurnState;
}): boolean {
  return input.isFreshRack && input.turnState !== BidaTurnState.GAME_OVER;
}

/** A client that has just loaded knows nothing and must not answer a sync. */
export function hasMatchProgressed(snapshot: BidaMatchSnapshot): boolean {
  return (
    !snapshot.isBreakShot ||
    snapshot.winner !== null ||
    snapshot.currentTurn !== PlayerRole.HOST ||
    snapshot.breaker !== PlayerRole.HOST
  );
}

function toWinnerRole(winner: GameWinner | null): SeatRole | null {
  if (winner === GameWinner.HOST) return PlayerRole.HOST;
  if (winner === GameWinner.GUEST) return PlayerRole.GUEST;
  return null;
}

export function buildSyncPayload(
  snapshot: BidaMatchSnapshot,
  timestamp: number,
): BidaSyncPayload {
  return {
    balls: snapshot.balls.map((ball) => ({
      id: ball.id,
      x: ball.x,
      y: ball.y,
      number: ball.id,
      type: ball.type,
      color: ball.color,
      isPocketed: ball.isPocketed,
    })),
    currentTurn: snapshot.currentTurn,
    assignedGroups: snapshot.assignedGroups,
    winner: toWinnerRole(snapshot.winner),
    foulCode: snapshot.lastFoul,
    isBallInHand: snapshot.turnState === BidaTurnState.BALL_IN_HAND,
    isBreakShot: snapshot.isBreakShot,
    breaker: snapshot.breaker,
    timestamp,
  };
}
