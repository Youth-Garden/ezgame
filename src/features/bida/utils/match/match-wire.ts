import { PlayerRole } from "@/shared/types/room";
import {
  MatchActionType,
  MatchPhase,
  type MatchState,
  type SeatRole,
} from "../../types/match";
import type { PlayerAction } from "../../types/match-driver";

/**
 * Checks on what another client sends. They keep a damaged or foreign
 * message from breaking the page; they are not a defence against cheating,
 * which needs the server (BIDA-08).
 */

const WIRE_ACTION_TYPES: string[] = [
  MatchActionType.PLACE_CUE_BALL,
  MatchActionType.SHOOT,
  MatchActionType.CHOOSE_GROUP,
  MatchActionType.BREAK_DECISION,
];
const SEATS: unknown[] = [PlayerRole.HOST, PlayerRole.GUEST];
const BALL_COUNT = 16;
/** `clockId` of a match that was just created. */
const FIRST_CLOCK_ID = 1;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

/** A table action of a seat that this device does not control. */
export function isRemotePlayerAction(
  value: unknown,
  controlledSeats: SeatRole[],
): value is PlayerAction {
  return (
    isRecord(value) &&
    typeof value.type === "string" &&
    WIRE_ACTION_TYPES.includes(value.type) &&
    SEATS.includes(value.seat) &&
    !controlledSeats.some((seat) => seat === value.seat)
  );
}

export function isMatchStateLike(value: unknown): value is MatchState {
  if (!isRecord(value) || !isRecord(value.options) || !isRecord(value.groups)) {
    return false;
  }
  const phases: unknown[] = Object.values(MatchPhase);
  const hasValidBalls =
    Array.isArray(value.balls) &&
    value.balls.length === BALL_COUNT &&
    value.balls.every(
      (ball) =>
        isRecord(ball) &&
        Number.isInteger(ball.id) &&
        Number.isFinite(ball.x) &&
        Number.isFinite(ball.y) &&
        typeof ball.pocketed === "boolean",
    );
  return (
    hasValidBalls &&
    phases.includes(value.phase) &&
    SEATS.includes(value.turn) &&
    SEATS.includes(value.breaker) &&
    Number.isInteger(value.shotCount) &&
    Number.isInteger(value.clockId) &&
    (value.phase === MatchPhase.ROLLING) === isRecord(value.pendingShot) &&
    (value.phase === MatchPhase.GAME_OVER) === isRecord(value.result)
  );
}

/** A client that has just loaded knows nothing and must not answer a sync. */
export function hasMatchProgressed(state: MatchState): boolean {
  return (
    state.shotCount > 0 ||
    state.clockId > FIRST_CLOCK_ID ||
    state.phase === MatchPhase.GAME_OVER
  );
}
