import { PlayerRole } from "@/shared/types/room";
import {
  BallInHand,
  MatchEndReason,
  MatchPhase,
  type MatchBall,
  type MatchState,
  type SeatRole,
} from "../../types/match";
import { getOtherSeat } from "../bida-match";
import { createInitialRack } from "../bida-physics";
import { CUE_BALL_ID } from "./foul-rules";
import { HEAD_SPOT, HEAD_STRING_X, respotMatchBall } from "./table-geometry";

/** Consecutive turns without a ball down before the rack is replayed (AC-22). */
export const MAX_DRY_TURNS = 20;
export const MAX_REPLAYS = 3;

export function startRack(state: MatchState, breaker: SeatRole): MatchState {
  return {
    ...state,
    phase: MatchPhase.BREAK,
    ballInHand: BallInHand.BEHIND_HEAD_STRING,
    turn: breaker,
    breaker,
    groups: { [PlayerRole.HOST]: null, [PlayerRole.GUEST]: null },
    balls: createInitialRack().map(({ id, x, y }) => ({
      id,
      x,
      y,
      pocketed: false,
    })),
    calledPocket: null,
    pendingShot: null,
    defaultGroup: null,
    clockId: state.clockId + 1,
    turnsWithoutPocket: 0,
    hasPocketedThisTurn: false,
  };
}

export function finishMatch(
  state: MatchState,
  winner: SeatRole | null,
  reason: MatchEndReason,
): MatchState {
  return {
    ...state,
    phase: MatchPhase.GAME_OVER,
    ballInHand: BallInHand.NONE,
    calledPocket: null,
    pendingShot: null,
    defaultGroup: null,
    result: { winner, reason },
  };
}

/**
 * Ends the visit of the current player. Set the phase for the next player
 * first: a replayed rack or a draw replaces it.
 */
export function passTurn(state: MatchState): MatchState {
  const turnsWithoutPocket = state.hasPocketedThisTurn
    ? 0
    : state.turnsWithoutPocket + 1;
  if (turnsWithoutPocket >= MAX_DRY_TURNS) {
    return state.replayCount >= MAX_REPLAYS
      ? finishMatch(state, null, MatchEndReason.NO_PROGRESS)
      : startRack(
          { ...state, replayCount: state.replayCount + 1 },
          state.breaker,
        );
  }
  return {
    ...state,
    turn: getOtherSeat(state.turn),
    turnsWithoutPocket,
    hasPocketedThisTurn: false,
  };
}

/** The cue ball always starts from a legal place, so a player may just shoot. */
export function giveBallInHand(
  state: MatchState,
  ballInHand: BallInHand.BEHIND_HEAD_STRING | BallInHand.ANYWHERE,
): MatchState {
  const isRestricted = ballInHand === BallInHand.BEHIND_HEAD_STRING;
  const needsRespot = (ball: MatchBall) =>
    ball.id === CUE_BALL_ID &&
    (ball.pocketed || (isRestricted && ball.x > HEAD_STRING_X));
  return {
    ...state,
    phase: MatchPhase.BALL_IN_HAND,
    ballInHand,
    balls: state.balls.some(needsRespot)
      ? respotMatchBall(
          state.balls,
          CUE_BALL_ID,
          HEAD_SPOT,
          isRestricted ? HEAD_STRING_X : undefined,
        )
      : state.balls,
  };
}
