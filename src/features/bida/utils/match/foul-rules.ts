import { BidaFoulCode } from "../../types";
import {
  BallInHand,
  type CushionContact,
  type MatchBall,
  type ShotReport,
} from "../../types/match";
import { HEAD_STRING_X, isTouchingCushion } from "./table-geometry";

export const CUE_BALL_ID = 0;
export const EIGHT_BALL_ID = 8;
/** Object balls that must reach a cushion when a break pockets nothing. */
export const BREAK_CUSHION_BALLS = 4;

export interface JudgedShot {
  startBalls: MatchBall[];
  report: ShotReport;
  /** The restriction the cue ball was placed under for this shot. */
  ballInHand: BallInHand;
  /** Balls that could be hit first, judged before the shot (AC-11). */
  legalFirstTargets: number[];
}

export function getPocketedObjectBalls(report: ShotReport): number[] {
  return report.pocketed
    .map((entry) => entry.ballId)
    .filter((ballId) => ballId !== CUE_BALL_ID);
}

const isCueBallPocketed = (report: ShotReport) =>
  report.pocketed.some((entry) => entry.ballId === CUE_BALL_ID);

/** An object ball that began on a cushion must leave it first (AC-13). */
function countsAsCushionContact(
  contact: CushionContact,
  startBalls: MatchBall[],
): boolean {
  if (!contact.isAfterFirstContact) return false;
  if (contact.ballId === CUE_BALL_ID || contact.hadSeparated) return true;
  const startBall = startBalls.find((ball) => ball.id === contact.ballId);
  return !startBall || !isTouchingCushion(startBall, contact.side);
}

function isFirstContactBehindHeadString(shot: JudgedShot): boolean {
  if (
    shot.ballInHand !== BallInHand.BEHIND_HEAD_STRING ||
    shot.report.crossedHeadStringBeforeContact
  ) {
    return false;
  }
  const firstBall = shot.startBalls.find(
    (ball) => ball.id === shot.report.firstContactBallId,
  );
  return firstBall !== undefined && firstBall.x <= HEAD_STRING_X;
}

/** The checks run in the order in which the player is told about them (AC-18). */
export function findFoul(shot: JudgedShot): BidaFoulCode | null {
  const { report, startBalls, legalFirstTargets } = shot;
  if (isCueBallPocketed(report)) return BidaFoulCode.CUE_BALL_POCKETED;
  if (report.firstContactBallId === null) return BidaFoulCode.NO_BALL_HIT;
  if (!legalFirstTargets.includes(report.firstContactBallId)) {
    return BidaFoulCode.WRONG_BALL_FIRST;
  }
  if (isFirstContactBehindHeadString(shot)) {
    return BidaFoulCode.BEHIND_HEAD_STRING;
  }
  const hasReachedCushion = report.cushionContacts.some((contact) =>
    countsAsCushionContact(contact, startBalls),
  );
  return report.pocketed.length === 0 && !hasReachedCushion
    ? BidaFoulCode.NO_CUSHION
    : null;
}

/** A weak break is not a foul: the opponent gets a choice instead (AC-03). */
export function findBreakFoul(report: ShotReport): BidaFoulCode | null {
  if (isCueBallPocketed(report)) return BidaFoulCode.CUE_BALL_POCKETED;
  return report.firstContactBallId === null ? BidaFoulCode.NO_BALL_HIT : null;
}

export function isLegalBreak(
  startBalls: MatchBall[],
  report: ShotReport,
): boolean {
  if (getPocketedObjectBalls(report).length > 0) return true;
  const ballsAtCushion = new Set(
    report.cushionContacts
      .filter(
        (contact) =>
          contact.ballId !== CUE_BALL_ID &&
          countsAsCushionContact(contact, startBalls),
      )
      .map((contact) => contact.ballId),
  );
  return ballsAtCushion.size >= BREAK_CUSHION_BALLS;
}
