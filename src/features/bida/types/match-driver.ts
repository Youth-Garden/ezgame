import type { BidaBall } from "./index";
import type { MatchAction, MatchActionType, MatchState } from "./match";

/** What the player is told (AC-61); each has a text under `game.bidaNotice`. */
export enum MatchNotice {
  CUE_BALL_OUT_OF_TABLE = "CUE_BALL_OUT_OF_TABLE",
  CUE_BALL_BEYOND_HEAD_STRING = "CUE_BALL_BEYOND_HEAD_STRING",
  CUE_BALL_OVERLAPS = "CUE_BALL_OVERLAPS",
  POCKET_NOT_CALLED = "POCKET_NOT_CALLED",
  SHOT_NOT_SETTLED = "SHOT_NOT_SETTLED",
}

export enum DriverChangeCause {
  /** A player on this device acted. */
  LOCAL_ACTION = "LOCAL_ACTION",
  /** Decided elsewhere: the other client, the room or, later, the server. */
  EXTERNAL_ACTION = "EXTERNAL_ACTION",
  EXTERNAL_STATE = "EXTERNAL_STATE",
  SHOT_SETTLED = "SHOT_SETTLED",
  SHOT_VOIDED = "SHOT_VOIDED",
  CLOCK_EXPIRED = "CLOCK_EXPIRED",
  REMATCH = "REMATCH",
  NOTICE = "NOTICE",
}

export interface DriverChange {
  cause: DriverChangeCause;
  state: MatchState;
  previous: MatchState;
  /** The action that was applied; null for an adopted state or a notice. */
  action: MatchAction | null;
}

/** What a person or a bot may ask for; the driver produces the rest. */
export type PlayerAction = Extract<
  MatchAction,
  {
    type:
      | MatchActionType.PLACE_CUE_BALL
      | MatchActionType.SHOOT
      | MatchActionType.CHOOSE_GROUP
      | MatchActionType.BREAK_DECISION
      | MatchActionType.SURRENDER;
  }
>;

export interface MatchClockView {
  /** Null when the match has no shot clock. */
  remainingMs: number | null;
  totalMs: number | null;
}

export interface PlaybackFrame {
  pocketedIds: number[];
  hasCollisions: boolean;
  leftoverMs: number;
  isSettled: boolean;
  balls: BidaBall[];
  previousBalls: BidaBall[];
}
