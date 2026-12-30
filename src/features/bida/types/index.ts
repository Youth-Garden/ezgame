import { PlayerRole, type RealtimeEvent } from "@/shared/types/room";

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
  BIDA_SHOT = "BIDA_SHOT",
  BIDA_STATE_SYNC = "BIDA_STATE_SYNC",
  RESPONSE_BIDA_SYNC = "RESPONSE_BIDA_SYNC",
}

export interface BidaSyncPayload {
  balls: Array<{
    id: number;
    x: number;
    y: number;
    isPocketed: boolean;
    number?: number;
    type?: string;
    color?: string;
  }>;
  currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
  assignedGroups?: {
    [PlayerRole.HOST]: string | null;
    [PlayerRole.GUEST]: string | null;
  };
  winner?: PlayerRole | null;
  foulCode?: BidaFoulCode | null;
  isBallInHand?: boolean;
  isBreakShot?: boolean;
  /** Who broke this rack; a client that reloads needs it for the rematch. */
  breaker?: PlayerRole.HOST | PlayerRole.GUEST;
  timestamp: number;
}

export type BidaRealtimeEvent =
  | RealtimeEvent
  | {
      type: BidaRealtimeEventType.BIDA_SHOT;
      payload: {
        player: PlayerRole.HOST | PlayerRole.GUEST;
        cueAngle: number;
        power: number;
        cueBallX: number;
        cueBallY: number;
        englishX?: number;
        englishY?: number;
        timestamp: number;
      };
    }
  | {
      type: BidaRealtimeEventType.BIDA_STATE_SYNC;
      payload: BidaSyncPayload;
    }
  | {
      type: BidaRealtimeEventType.RESPONSE_BIDA_SYNC;
      payload: BidaSyncPayload;
    };

export interface BidaGameState {
  balls: BidaBall[];
  currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
  turnState: BidaTurnState;
  winner: PlayerRole | null;
  assignedTypes: {
    [PlayerRole.HOST]: BidaBallType | null;
    [PlayerRole.GUEST]: BidaBallType | null;
  };
  lastFoulReason: string | null;
  cueAngle: number;
  cuePower: number;
}
