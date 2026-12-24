import { PlayerRole } from "@/shared/types/room";
import type { BidaBallType, BidaFoulCode } from "./index";

export type SeatRole = PlayerRole.HOST | PlayerRole.GUEST;
export type BallGroup = BidaBallType.SOLIDS | BidaBallType.STRIPES;

export interface TablePoint {
  x: number;
  y: number;
}

/** The whole state is plain JSON: it is stored, sent and replayed as is. */
export interface MatchBall extends TablePoint {
  id: number;
  pocketed: boolean;
}

export enum MatchPhase {
  BREAK = "BREAK",
  BALL_IN_HAND = "BALL_IN_HAND",
  AIMING = "AIMING",
  ROLLING = "ROLLING",
  CHOOSING_GROUP = "CHOOSING_GROUP",
  BREAK_DECISION = "BREAK_DECISION",
  GAME_OVER = "GAME_OVER",
}

export enum BallInHand {
  NONE = "NONE",
  BEHIND_HEAD_STRING = "BEHIND_HEAD_STRING",
  ANYWHERE = "ANYWHERE",
}

export enum PocketId {
  TOP_LEFT = "TL",
  TOP_CENTER = "TC",
  TOP_RIGHT = "TR",
  BOTTOM_LEFT = "BL",
  BOTTOM_CENTER = "BC",
  BOTTOM_RIGHT = "BR",
}

export enum CushionSide {
  LEFT = "LEFT",
  RIGHT = "RIGHT",
  TOP = "TOP",
  BOTTOM = "BOTTOM",
}

export enum BreakChoice {
  PLAY_ON = "PLAY_ON",
  RERACK = "RERACK",
}

export enum MatchEndReason {
  EIGHT_BALL_POCKETED = "EIGHT_BALL_POCKETED",
  EIGHT_BALL_EARLY = "EIGHT_BALL_EARLY",
  EIGHT_BALL_WITH_FOUL = "EIGHT_BALL_WITH_FOUL",
  EIGHT_BALL_WRONG_POCKET = "EIGHT_BALL_WRONG_POCKET",
  NO_PROGRESS = "NO_PROGRESS",
  SURRENDER = "SURRENDER",
  ABANDONED = "ABANDONED",
}

export interface CushionContact {
  ballId: number;
  side: CushionSide;
  isAfterFirstContact: boolean;
  /**
   * The ball was clear of this cushion at some moment since the shot started.
   * Only false for a ball that began touching it and was pushed into it.
   */
  hadSeparated: boolean;
}

export enum ImpactKind {
  BALL = "BALL",
  CUSHION = "CUSHION",
}

/** For sound; the rules do not use it. */
export interface ShotImpact {
  kind: ImpactKind;
  ballId: number;
  /** Null for a cushion. */
  otherBallId: number | null;
  /** Closing speed along the line of contact, table units per second. */
  speed: number;
  /** Physics step in which it happened, 60 per second. */
  step: number;
}

/** Everything the rules may know about a shot (AC-35), in order of events. */
export interface ShotReport {
  firstContactBallId: number | null;
  /** The centre of the cue ball passed the head string before that contact. */
  crossedHeadStringBeforeContact: boolean;
  cushionContacts: CushionContact[];
  pocketed: Array<{ ballId: number; pocket: PocketId }>;
  impacts: ShotImpact[];
  /** Resting place of every ball still on the table. */
  finalPositions: Array<TablePoint & { id: number }>;
}

export interface ShotInput {
  /** Radians, normalised to (-PI, PI]. */
  angle: number;
  /** Above 0, up to 100. */
  power: number;
  spinX: number;
  spinY: number;
}

export interface PendingShot {
  shotId: number;
  input: ShotInput;
  startBalls: MatchBall[];
  isBreak: boolean;
  ballInHand: BallInHand;
}

export interface CompletedShot {
  shotId: number;
  input: ShotInput;
  startBalls: MatchBall[];
  report: ShotReport;
  foulCode: BidaFoulCode | null;
}

export interface MatchOptions {
  /** Null turns the clock off. */
  shotClockSeconds: number | null;
  callEightPocket: boolean;
}

export interface MatchResult {
  /** Null for a draw. */
  winner: SeatRole | null;
  reason: MatchEndReason;
}

export interface MatchState {
  phase: MatchPhase;
  ballInHand: BallInHand;
  /** Who acts now; in BREAK_DECISION and CHOOSING_GROUP, who decides. */
  turn: SeatRole;
  /** Who breaks, or broke, the current rack. */
  breaker: SeatRole;
  groups: Record<SeatRole, BallGroup | null>;
  balls: MatchBall[];
  calledPocket: PocketId | null;
  options: MatchOptions;
  pendingShot: PendingShot | null;
  lastShot: CompletedShot | null;
  lastFoul: BidaFoulCode | null;
  /** Group given if the choice in CHOOSING_GROUP is not made in time. */
  defaultGroup: BallGroup | null;
  /** Shots started since the match object was created; identifies a shot. */
  shotCount: number;
  /** A new value tells the driver to restart the shot clock. */
  clockId: number;
  /** Consecutive finished turns, over both players, without a ball down. */
  turnsWithoutPocket: number;
  hasPocketedThisTurn: boolean;
  replayCount: number;
  result: MatchResult | null;
  rematchRequestedBy: SeatRole | null;
}

export enum MatchActionType {
  PLACE_CUE_BALL = "PLACE_CUE_BALL",
  SHOOT = "SHOOT",
  SHOT_SETTLED = "SHOT_SETTLED",
  SHOT_VOIDED = "SHOT_VOIDED",
  CHOOSE_GROUP = "CHOOSE_GROUP",
  BREAK_DECISION = "BREAK_DECISION",
  TIME_EXPIRED = "TIME_EXPIRED",
  SURRENDER = "SURRENDER",
  CLAIM_ABANDONED = "CLAIM_ABANDONED",
  REMATCH_REQUEST = "REMATCH_REQUEST",
  REMATCH_ACCEPT = "REMATCH_ACCEPT",
}

export type MatchAction =
  | {
      type: MatchActionType.PLACE_CUE_BALL;
      seat: SeatRole;
      position: TablePoint;
    }
  | ({
      type: MatchActionType.SHOOT;
      seat: SeatRole;
      /** Only with ball in hand; otherwise the current position is used. */
      cueBall?: TablePoint;
      calledPocket?: PocketId | null;
    } & ShotInput)
  | { type: MatchActionType.SHOT_SETTLED; shotId: number; report: ShotReport }
  /**
   * The shot could not be settled (AC-86): the table, turn and phase go back
   * to what they were when it was fired.
   */
  | { type: MatchActionType.SHOT_VOIDED; shotId: number }
  | { type: MatchActionType.CHOOSE_GROUP; seat: SeatRole; group: BallGroup }
  | {
      type: MatchActionType.BREAK_DECISION;
      seat: SeatRole;
      choice: BreakChoice;
    }
  | { type: MatchActionType.TIME_EXPIRED; clockId: number }
  | { type: MatchActionType.SURRENDER; seat: SeatRole }
  /** The caller has checked how long the opponent has been away. */
  | { type: MatchActionType.CLAIM_ABANDONED; seat: SeatRole }
  | { type: MatchActionType.REMATCH_REQUEST; seat: SeatRole }
  | { type: MatchActionType.REMATCH_ACCEPT; seat: SeatRole };

export enum MatchRejection {
  MATCH_OVER = "MATCH_OVER",
  NOT_YOUR_TURN = "NOT_YOUR_TURN",
  WRONG_PHASE = "WRONG_PHASE",
  INVALID_SHOT = "INVALID_SHOT",
  INVALID_REPORT = "INVALID_REPORT",
  INVALID_CHOICE = "INVALID_CHOICE",
  CUE_BALL_NOT_IN_HAND = "CUE_BALL_NOT_IN_HAND",
  CUE_BALL_OUT_OF_TABLE = "CUE_BALL_OUT_OF_TABLE",
  CUE_BALL_BEYOND_HEAD_STRING = "CUE_BALL_BEYOND_HEAD_STRING",
  CUE_BALL_OVERLAPS = "CUE_BALL_OVERLAPS",
  POCKET_NOT_CALLED = "POCKET_NOT_CALLED",
  STALE_SHOT = "STALE_SHOT",
  STALE_CLOCK = "STALE_CLOCK",
  REMATCH_NOT_REQUESTED = "REMATCH_NOT_REQUESTED",
  REMATCH_ALREADY_REQUESTED = "REMATCH_ALREADY_REQUESTED",
  /** From the driver, not the rules: the opponent was not away long enough. */
  OPPONENT_NOT_ABSENT = "OPPONENT_NOT_ABSENT",
}

/** A rejection never changes the state, so the caller keeps the old one. */
export type MatchUpdate =
  | { isAccepted: true; state: MatchState }
  | { isAccepted: false; rejection: MatchRejection };
