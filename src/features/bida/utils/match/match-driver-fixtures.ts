import { PlayerRole } from "@/shared/types/room";
import {
  BallInHand,
  MatchActionType,
  MatchPhase,
  type MatchAction,
  type MatchState,
  type PocketId,
  type TablePoint,
} from "../../types/match";
import { createReport, type ShotOutcome } from "./match-fixtures";
import { applyAction, createMatch } from "./match-machine";

/** Drives the match machine in tests. */

export function expectAccepted(
  state: MatchState,
  action: MatchAction,
): MatchState {
  const update = applyAction(state, action);
  if (!update.isAccepted) {
    throw new Error(`${action.type} was rejected: ${update.rejection}`);
  }
  return update.state;
}

export interface ShotChoice {
  cueBall?: TablePoint;
  calledPocket?: PocketId;
}

export function shootOnly(
  state: MatchState,
  choice: ShotChoice = {},
): MatchState {
  return expectAccepted(state, {
    type: MatchActionType.SHOOT,
    seat: state.turn,
    angle: 0,
    power: 50,
    spinX: 0,
    spinY: 0,
    ...choice,
  });
}

/** Shoots for the player at the table and settles with a hand-made report. */
export function playShot(
  state: MatchState,
  outcome: ShotOutcome,
  choice: ShotChoice = {},
): MatchState {
  const rolling = shootOnly(state, choice);
  return expectAccepted(rolling, {
    type: MatchActionType.SHOT_SETTLED,
    shotId: rolling.shotCount,
    report: createReport(rolling.balls, outcome),
  });
}

export function expireClock(state: MatchState): MatchState {
  return expectAccepted(state, {
    type: MatchActionType.TIME_EXPIRED,
    clockId: state.clockId,
  });
}

/** HOST to aim on an open table after the break, unless overridden. */
export function createAimingMatch(
  overrides: Partial<MatchState> = {},
): MatchState {
  return {
    ...createMatch(PlayerRole.HOST),
    phase: MatchPhase.AIMING,
    ballInHand: BallInHand.NONE,
    ...overrides,
  };
}
