import {
  BallInHand,
  MatchEndReason,
  MatchPhase,
  type BallGroup,
  type MatchBall,
  type MatchState,
  type PendingShot,
  type ShotReport,
} from "../../types/match";
import type { BidaFoulCode } from "../../types";
import { getOtherSeat } from "../bida-match";
import {
  CUE_BALL_ID,
  EIGHT_BALL_ID,
  findBreakFoul,
  findFoul,
  getPocketedObjectBalls,
  isLegalBreak,
} from "./foul-rules";
import {
  getLegalTargets,
  getOtherGroup,
  getPocketedGroups,
  judgeEightBall,
} from "./group-rules";
import { finishMatch, giveBallInHand, passTurn } from "./match-flow";
import { FOOT_SPOT, respotMatchBall } from "./table-geometry";

/** Every ball that was on the table must be either pocketed or at rest. */
export function isValidReport(
  startBalls: MatchBall[],
  report: ShotReport,
): boolean {
  const onTable = startBalls
    .filter((ball) => !ball.pocketed)
    .map((ball) => ball.id);
  const accounted = [
    ...report.pocketed.map((entry) => entry.ballId),
    ...report.finalPositions.map((ball) => ball.id),
  ];
  const { firstContactBallId } = report;
  return (
    accounted.length === onTable.length &&
    new Set(accounted).size === accounted.length &&
    accounted.every((ballId) => onTable.includes(ballId)) &&
    report.finalPositions.every(
      (ball) => Number.isFinite(ball.x) && Number.isFinite(ball.y),
    ) &&
    report.cushionContacts.every((contact) =>
      onTable.includes(contact.ballId),
    ) &&
    (firstContactBallId === null
      ? getPocketedObjectBalls(report).length === 0
      : firstContactBallId !== CUE_BALL_ID &&
        onTable.includes(firstContactBallId))
  );
}

function applyReport(balls: MatchBall[], report: ShotReport): MatchBall[] {
  return balls.map((ball) => {
    const rest = report.finalPositions.find((entry) => entry.id === ball.id);
    return rest
      ? { ...ball, x: rest.x, y: rest.y }
      : { ...ball, pocketed: true };
  });
}

const keepTurn = (state: MatchState): MatchState => ({
  ...state,
  phase: MatchPhase.AIMING,
});

export function assignGroup(state: MatchState, group: BallGroup): MatchState {
  return keepTurn({
    ...state,
    groups: {
      ...state.groups,
      [state.turn]: group,
      [getOtherSeat(state.turn)]: getOtherGroup(group),
    },
    defaultGroup: null,
  });
}

function settleBreak(
  state: MatchState,
  shot: PendingShot,
  report: ShotReport,
  foulCode: BidaFoulCode | null,
): MatchState {
  const pocketedBalls = getPocketedObjectBalls(report);
  const respotted = pocketedBalls.includes(EIGHT_BALL_ID)
    ? {
        ...state,
        balls: respotMatchBall(state.balls, EIGHT_BALL_ID, FOOT_SPOT),
      }
    : state;
  if (foulCode) {
    return passTurn(giveBallInHand(respotted, BallInHand.BEHIND_HEAD_STRING));
  }
  if (pocketedBalls.length > 0) return keepTurn(respotted);
  return passTurn({
    ...respotted,
    phase: isLegalBreak(shot.startBalls, report)
      ? MatchPhase.AIMING
      : MatchPhase.BREAK_DECISION,
  });
}

function settleGroups(state: MatchState, report: ShotReport): MatchState {
  const pocketedGroups = getPocketedGroups(report);
  const ownGroup = state.groups[state.turn];
  if (ownGroup === null && pocketedGroups.length > 1) {
    return {
      ...state,
      phase: MatchPhase.CHOOSING_GROUP,
      defaultGroup: pocketedGroups[0],
    };
  }
  if (ownGroup === null && pocketedGroups.length === 1) {
    return assignGroup(state, pocketedGroups[0]);
  }
  const hasPocketedOwn = ownGroup !== null && pocketedGroups.includes(ownGroup);
  return hasPocketedOwn ? keepTurn(state) : passTurn(keepTurn(state));
}

export function settleShot(
  state: MatchState,
  shot: PendingShot,
  report: ShotReport,
): MatchState {
  const group = state.groups[state.turn];
  const foulCode = shot.isBreak
    ? findBreakFoul(report)
    : findFoul({
        startBalls: shot.startBalls,
        report,
        ballInHand: shot.ballInHand,
        legalFirstTargets: getLegalTargets(shot.startBalls, group),
      });
  // On the break the 8-ball comes back, so it is not a ball that stays down.
  const hasBallDown = getPocketedObjectBalls(report).some(
    (ballId) => !shot.isBreak || ballId !== EIGHT_BALL_ID,
  );
  const settled: MatchState = {
    ...state,
    balls: applyReport(state.balls, report),
    calledPocket: null,
    pendingShot: null,
    lastShot: {
      shotId: shot.shotId,
      input: shot.input,
      startBalls: shot.startBalls,
      report,
      foulCode,
    },
    lastFoul: foulCode,
    clockId: state.clockId + 1,
    turnsWithoutPocket: hasBallDown ? 0 : state.turnsWithoutPocket,
    hasPocketedThisTurn: state.hasPocketedThisTurn || hasBallDown,
  };
  if (shot.isBreak) return settleBreak(settled, shot, report, foulCode);

  const endReason = judgeEightBall({
    startBalls: shot.startBalls,
    report,
    group,
    hasFoul: foulCode !== null,
    calledPocket: state.calledPocket,
  });
  if (endReason) {
    const hasWon = endReason === MatchEndReason.EIGHT_BALL_POCKETED;
    return finishMatch(
      settled,
      hasWon ? state.turn : getOtherSeat(state.turn),
      endReason,
    );
  }
  return foulCode
    ? passTurn(giveBallInHand(settled, BallInHand.ANYWHERE))
    : settleGroups(settled, report);
}
