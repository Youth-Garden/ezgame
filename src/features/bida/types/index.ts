import { PlayerRole, type RealtimeEvent } from "@/shared/types/room";
import type { MatchState } from "./match";
import type { PlayerAction } from "./match-driver";

export enum BidaBallType {
  CUE = "CUE", // Ball 0
  SOLIDS = "SOLIDS", // Balls 1..7 (Solid colors)
  STRIPES = "STRIPES", // Balls 9..15 (Striped colors)
  EIGHT_BALL = "EIGHT_BALL", // Ball 8 (Solid black)
}

export enum BidaTurnState {
  AIMING = "AIMING",
  BALL_IN_HAND = "BALL_IN_HAND",
  ROLLING = "ROLLING",
  GAME_OVER = "GAME_OVER",
}

/** Each code has a text under `game.bidaFoul` in every language. */
export enum BidaFoulCode {
  CUE_BALL_POCKETED = "CUE_BALL_POCKETED",
  NO_BALL_HIT = "NO_BALL_HIT",
  WRONG_BALL_FIRST = "WRONG_BALL_FIRST",
  BEHIND_HEAD_STRING = "BEHIND_HEAD_STRING",
  NO_CUSHION = "NO_CUSHION",
  SHOT_CLOCK = "SHOT_CLOCK",
  EIGHT_BALL_EARLY = "EIGHT_BALL_EARLY",
  EIGHT_BALL_WITH_SCRATCH = "EIGHT_BALL_WITH_SCRATCH",
  EIGHT_BALL_WRONG_CONTACT = "EIGHT_BALL_WRONG_CONTACT",
}

export interface BidaBall {
  id: number; // 0 to 15
  type: BidaBallType;
  x: number;
  y: number;
  vx: number;
  vy: number;
  rotation?: number; // angular rotation in radians
  radius: number;
  color: string;
  isPocketed: boolean;
}

export enum BidaRealtimeEventType {
  /** A table action of the player at the table, replayed by the other client. */
  BIDA_ACTION = "BIDA_ACTION",
  /** The whole match after a shot, a timeout or a voided shot. */
  BIDA_STATE_SYNC = "BIDA_STATE_SYNC",
  /** The whole match, for a client that has just loaded. */
  RESPONSE_BIDA_SYNC = "RESPONSE_BIDA_SYNC",
}

export type BidaRealtimeEvent =
  | RealtimeEvent
  | {
      type: BidaRealtimeEventType.BIDA_ACTION;
      payload: { action: PlayerAction };
    }
  | {
      type:
        | BidaRealtimeEventType.BIDA_STATE_SYNC
        | BidaRealtimeEventType.RESPONSE_BIDA_SYNC;
      payload: { state: MatchState };
    };
