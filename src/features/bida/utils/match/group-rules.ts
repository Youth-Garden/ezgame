import { BidaBallType } from "../../types";
import {
  MatchEndReason,
  MatchPhase,
  type BallGroup,
  type MatchBall,
  type MatchState,
  type PocketId,
  type ShotReport,
} from "../../types/match";
import { CUE_BALL_ID, EIGHT_BALL_ID } from "./foul-rules";

export function getBallGroup(ballId: number): BallGroup | null {
  if (ballId === CUE_BALL_ID || ballId === EIGHT_BALL_ID) return null;
  return ballId < EIGHT_BALL_ID ? BidaBallType.SOLIDS : BidaBallType.STRIPES;
}

export const getOtherGroup = (group: BallGroup): BallGroup =>
  group === BidaBallType.SOLIDS ? BidaBallType.STRIPES : BidaBallType.SOLIDS;

/** True when the group was already cleared on this table (AC-11, AC-19). */
export function isOnEightBall(
  balls: MatchBall[],
  group: BallGroup | null,
): boolean {
  return (
    group !== null &&
    balls.every((ball) => ball.pocketed || getBallGroup(ball.id) !== group)
  );
}

export function getLegalTargets(
  balls: MatchBall[],
  group: BallGroup | null,
): number[] {
  if (isOnEightBall(balls, group)) return [EIGHT_BALL_ID];
  return balls
    .filter((ball) => {
      const ballGroup = getBallGroup(ball.id);
      return (
        !ball.pocketed &&
        ballGroup !== null &&
        (group === null || ballGroup === group)
      );
    })
    .map((ball) => ball.id);
}

/** For aiming hints and the bot. Any object ball may be hit on the break. */
export function getLegalFirstTargets(state: MatchState): number[] {
  if (state.phase === MatchPhase.BREAK) {
    return state.balls
      .filter((ball) => ball.id !== CUE_BALL_ID)
      .map((ball) => ball.id);
  }
  return getLegalTargets(state.balls, state.groups[state.turn]);
}

export function requiresPocketCall(state: MatchState): boolean {
  return (
    state.options.callEightPocket &&
    state.phase !== MatchPhase.BREAK &&
    isOnEightBall(state.balls, state.groups[state.turn])
  );
}

/** Groups that went down in this shot, in the order they fell. */
export function getPocketedGroups(report: ShotReport): BallGroup[] {
  const groups = report.pocketed
    .map((entry) => getBallGroup(entry.ballId))
    .filter((group) => group !== null);
  return [...new Set(groups)];
}

export interface EightBallShot {
  startBalls: MatchBall[];
  report: ShotReport;
  group: BallGroup | null;
  hasFoul: boolean;
  /** Null when the pocket does not have to be called. */
  calledPocket: PocketId | null;
}

/** Null when the 8-ball stayed up. Not used for the break (AC-05). */
export function judgeEightBall(shot: EightBallShot): MatchEndReason | null {
  const eightBall = shot.report.pocketed.find(
    (entry) => entry.ballId === EIGHT_BALL_ID,
  );
  if (!eightBall) return null;
  if (!isOnEightBall(shot.startBalls, shot.group)) {
    return MatchEndReason.EIGHT_BALL_EARLY;
  }
  if (shot.hasFoul) return MatchEndReason.EIGHT_BALL_WITH_FOUL;
  if (shot.calledPocket !== null && shot.calledPocket !== eightBall.pocket) {
    return MatchEndReason.EIGHT_BALL_WRONG_POCKET;
  }
  return MatchEndReason.EIGHT_BALL_POCKETED;
}
