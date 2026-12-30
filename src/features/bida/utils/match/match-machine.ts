import { PlayerRole } from "@/shared/types/room";
import { BidaBallType, BidaFoulCode } from "../../types";
import {
  BallInHand,
  BreakChoice,
  MatchActionType,
  MatchEndReason,
  MatchPhase,
  MatchRejection,
  PocketId,
  type MatchAction,
  type MatchOptions,
  type MatchState,
  type MatchUpdate,
  type SeatRole,
  type ShotInput,
  type TablePoint,
} from "../../types/match";
import { getOtherSeat, getRematchBreaker } from "../bida-match";
import { CUE_BALL_ID } from "./foul-rules";
import { requiresPocketCall } from "./group-rules";
import { finishMatch, giveBallInHand, passTurn, startRack } from "./match-flow";
import { assignGroup, isValidReport, settleShot } from "./settle-shot";
import { findPlacementProblem } from "./table-geometry";

type ActionOf<Type extends MatchActionType> = Extract<
  MatchAction,
  { type: Type }
>;

export const DEFAULT_MATCH_OPTIONS: MatchOptions = {
  shotClockSeconds: 45,
  callEightPocket: true,
};

const SHOOTING_PHASES = [
  MatchPhase.BREAK,
  MatchPhase.BALL_IN_HAND,
  MatchPhase.AIMING,
];
const FULL_TURN = Math.PI * 2;

const accept = (state: MatchState): MatchUpdate => ({
  isAccepted: true,
  state,
});
const reject = (rejection: MatchRejection): MatchUpdate => ({
  isAccepted: false,
  rejection,
});

export function createMatch(
  breaker: SeatRole,
  options: MatchOptions = DEFAULT_MATCH_OPTIONS,
): MatchState {
  return startRack(
    {
      phase: MatchPhase.BREAK,
      ballInHand: BallInHand.NONE,
      turn: breaker,
      breaker,
      groups: { [PlayerRole.HOST]: null, [PlayerRole.GUEST]: null },
      balls: [],
      calledPocket: null,
      options: { ...options },
      pendingShot: null,
      lastShot: null,
      lastFoul: null,
      defaultGroup: null,
      shotCount: 0,
      clockId: 0,
      turnsWithoutPocket: 0,
      hasPocketedThisTurn: false,
      replayCount: 0,
      result: null,
      rematchRequestedBy: null,
    },
    breaker,
  );
}

/** Whoever drives the match restarts its timer when `clockId` changes. */
export function isClockRunning(state: MatchState): boolean {
  return (
    state.options.shotClockSeconds !== null &&
    state.phase !== MatchPhase.ROLLING &&
    state.phase !== MatchPhase.GAME_OVER
  );
}

function moveCueBall(state: MatchState, position: TablePoint): MatchState {
  return {
    ...state,
    balls: state.balls.map((ball) =>
      ball.id === CUE_BALL_ID
        ? { ...ball, x: position.x, y: position.y }
        : ball,
    ),
  };
}

function placeCueBall(state: MatchState, position: TablePoint): MatchUpdate {
  const cueBall = state.balls.find((ball) => ball.id === CUE_BALL_ID);
  const isUnmoved =
    state.ballInHand !== BallInHand.NONE &&
    cueBall?.x === position.x &&
    cueBall.y === position.y;
  // Its resting place is legal even if the engine left a rounding overlap.
  if (isUnmoved) return accept(state);
  const problem = findPlacementProblem(position, state.balls, state.ballInHand);
  return problem ? reject(problem) : accept(moveCueBall(state, position));
}

function normaliseAngle(angle: number): number {
  return angle - FULL_TURN * Math.ceil((angle - Math.PI) / FULL_TURN);
}

function isValidInput({ angle, power, spinX, spinY }: ShotInput): boolean {
  return (
    Number.isFinite(angle) &&
    power > 0 &&
    power <= 100 &&
    Math.hypot(spinX, spinY) <= 1 + 1e-9
  );
}

function shoot(
  state: MatchState,
  action: ActionOf<MatchActionType.SHOOT>,
): MatchUpdate {
  if (!isValidInput(action)) return reject(MatchRejection.INVALID_SHOT);
  const placement = action.cueBall
    ? placeCueBall(state, action.cueBall)
    : accept(state);
  if (!placement.isAccepted) return placement;

  const isCallNeeded = requiresPocketCall(state);
  const calledPocket = Object.values(PocketId).find(
    (pocket) => pocket === action.calledPocket,
  );
  if (isCallNeeded && !calledPocket) {
    return reject(MatchRejection.POCKET_NOT_CALLED);
  }
  const { balls } = placement.state;
  const shotId = state.shotCount + 1;
  return accept({
    ...placement.state,
    phase: MatchPhase.ROLLING,
    ballInHand: BallInHand.NONE,
    calledPocket: isCallNeeded && calledPocket ? calledPocket : null,
    lastFoul: null,
    shotCount: shotId,
    pendingShot: {
      shotId,
      input: {
        angle: normaliseAngle(action.angle),
        power: action.power,
        spinX: action.spinX,
        spinY: action.spinY,
      },
      startBalls: balls,
      isBreak: state.phase === MatchPhase.BREAK,
      ballInHand: state.ballInHand,
    },
  });
}

function settle(
  state: MatchState,
  action: ActionOf<MatchActionType.SHOT_SETTLED>,
): MatchUpdate {
  const shot = state.pendingShot;
  if (!shot) return reject(MatchRejection.WRONG_PHASE);
  if (shot.shotId !== action.shotId) return reject(MatchRejection.STALE_SHOT);
  return isValidReport(shot.startBalls, action.report)
    ? accept(settleShot(state, shot, action.report))
    : reject(MatchRejection.INVALID_REPORT);
}

function voidShot(state: MatchState, shotId: number): MatchUpdate {
  const shot = state.pendingShot;
  if (!shot) return reject(MatchRejection.WRONG_PHASE);
  if (shot.shotId !== shotId) return reject(MatchRejection.STALE_SHOT);
  const phaseBeforeShot = shot.isBreak
    ? MatchPhase.BREAK
    : shot.ballInHand === BallInHand.NONE
      ? MatchPhase.AIMING
      : MatchPhase.BALL_IN_HAND;
  return accept({
    ...state,
    phase: phaseBeforeShot,
    ballInHand: shot.ballInHand,
    balls: shot.startBalls,
    calledPocket: null,
    pendingShot: null,
    clockId: state.clockId + 1,
  });
}

const restartClock = (state: MatchState): MatchState => ({
  ...state,
  clockId: state.clockId + 1,
});

const playOn = (state: MatchState): MatchState =>
  restartClock({ ...state, phase: MatchPhase.AIMING });

function expireClock(state: MatchState, clockId: number): MatchUpdate {
  if (!isClockRunning(state)) return reject(MatchRejection.WRONG_PHASE);
  if (clockId !== state.clockId) return reject(MatchRejection.STALE_CLOCK);
  if (state.phase === MatchPhase.BREAK_DECISION) return accept(playOn(state));
  if (state.phase === MatchPhase.CHOOSING_GROUP && state.defaultGroup) {
    return accept(restartClock(assignGroup(state, state.defaultGroup)));
  }
  const fouled = restartClock({ ...state, lastFoul: BidaFoulCode.SHOT_CLOCK });
  return accept(
    passTurn(
      state.phase === MatchPhase.BREAK
        ? { ...fouled, breaker: getOtherSeat(state.turn) }
        : giveBallInHand(fouled, BallInHand.ANYWHERE),
    ),
  );
}

function applyRematch(
  state: MatchState,
  action: ActionOf<
    MatchActionType.REMATCH_REQUEST | MatchActionType.REMATCH_ACCEPT
  >,
): MatchUpdate {
  if (state.phase !== MatchPhase.GAME_OVER) {
    return reject(MatchRejection.WRONG_PHASE);
  }
  // Two players who ask at the same time have agreed as well.
  if (state.rematchRequestedBy === getOtherSeat(action.seat)) {
    const breaker = getRematchBreaker(state.breaker);
    return accept({
      ...createMatch(breaker, state.options),
      shotCount: state.shotCount,
      clockId: state.clockId + 1,
    });
  }
  if (action.type === MatchActionType.REMATCH_ACCEPT) {
    return reject(MatchRejection.REMATCH_NOT_REQUESTED);
  }
  return state.rematchRequestedBy === action.seat
    ? reject(MatchRejection.REMATCH_ALREADY_REQUESTED)
    : accept({ ...state, rematchRequestedBy: action.seat });
}

type TurnAction = ActionOf<
  | MatchActionType.PLACE_CUE_BALL
  | MatchActionType.SHOOT
  | MatchActionType.CHOOSE_GROUP
  | MatchActionType.BREAK_DECISION
>;

function applyTurnAction(state: MatchState, action: TurnAction): MatchUpdate {
  if (action.seat !== state.turn) return reject(MatchRejection.NOT_YOUR_TURN);
  const allowedPhases: Record<TurnAction["type"], MatchPhase[]> = {
    [MatchActionType.PLACE_CUE_BALL]: SHOOTING_PHASES,
    [MatchActionType.SHOOT]: SHOOTING_PHASES,
    [MatchActionType.CHOOSE_GROUP]: [MatchPhase.CHOOSING_GROUP],
    [MatchActionType.BREAK_DECISION]: [MatchPhase.BREAK_DECISION],
  };
  if (!allowedPhases[action.type].includes(state.phase)) {
    return reject(MatchRejection.WRONG_PHASE);
  }
  switch (action.type) {
    case MatchActionType.PLACE_CUE_BALL:
      return placeCueBall(state, action.position);
    case MatchActionType.SHOOT:
      return shoot(state, action);
    case MatchActionType.CHOOSE_GROUP:
      return action.group === BidaBallType.SOLIDS ||
        action.group === BidaBallType.STRIPES
        ? accept(restartClock(assignGroup(state, action.group)))
        : reject(MatchRejection.INVALID_CHOICE);
    case MatchActionType.BREAK_DECISION:
      if (action.choice === BreakChoice.PLAY_ON) return accept(playOn(state));
      return action.choice === BreakChoice.RERACK
        ? accept(startRack(state, state.turn))
        : reject(MatchRejection.INVALID_CHOICE);
  }
}

/** Never changes `state`; the same state and action always give the same result. */
export function applyAction(
  state: MatchState,
  action: MatchAction,
): MatchUpdate {
  if (
    action.type === MatchActionType.REMATCH_REQUEST ||
    action.type === MatchActionType.REMATCH_ACCEPT
  ) {
    return applyRematch(state, action);
  }
  if (state.phase === MatchPhase.GAME_OVER) {
    return reject(MatchRejection.MATCH_OVER);
  }
  switch (action.type) {
    case MatchActionType.SHOT_SETTLED:
      return settle(state, action);
    case MatchActionType.SHOT_VOIDED:
      return voidShot(state, action.shotId);
    case MatchActionType.TIME_EXPIRED:
      return expireClock(state, action.clockId);
    case MatchActionType.SURRENDER:
      return accept(
        finishMatch(state, getOtherSeat(action.seat), MatchEndReason.SURRENDER),
      );
    case MatchActionType.CLAIM_ABANDONED:
      return accept(finishMatch(state, action.seat, MatchEndReason.ABANDONED));
    default:
      return applyTurnAction(state, action);
  }
}
