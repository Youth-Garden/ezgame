import {
  PlayerRole,
  GameWinner,
  type RealtimeEvent,
} from "@/shared/types/room";
import { type BaseGameConfig } from "@/shared/constants/game-config";

export enum WordValidationStatus {
  VALID = "VALID",
  TOO_SHORT = "TOO_SHORT",
  INVALID_START_LETTER = "INVALID_START_LETTER",
  ALREADY_USED = "ALREADY_USED",
  NOT_IN_DICTIONARY = "NOT_IN_DICTIONARY",
}

export interface WordChainEntry {
  id: string;
  word: string;
  player: PlayerRole;
  timestamp: number;
  scoreGained: number;
}

export interface WordDuelGameState {
  currentWord: string;
  targetLetter: string;
  chainHistory: WordChainEntry[];
  usedWords: Set<string>;
  lives: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
  scores: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
  winner: GameWinner | null;
}

export interface WordDuelConfig extends BaseGameConfig {
  minWordLength: number;
  startingLives: number;
}

export enum WordDuelRealtimeEventType {
  GAME_MOVE = "GAME_MOVE",
  RESPONSE_WORD_DUEL_SYNC = "RESPONSE_WORD_DUEL_SYNC",
}

export type WordDuelRealtimeEvent =
  | RealtimeEvent
  | {
      type: WordDuelRealtimeEventType.GAME_MOVE;
      payload: {
        row: number;
        col: number;
        word: string;
        nextTarget: string;
        score: number;
        player: PlayerRole.HOST | PlayerRole.GUEST;
        nextTurn: PlayerRole.HOST | PlayerRole.GUEST;
        timestamp: number;
      };
    }
  | {
      type: WordDuelRealtimeEventType.RESPONSE_WORD_DUEL_SYNC;
      payload: {
        currentWord: string;
        targetLetter: string;
        chainHistory: WordChainEntry[];
        usedWords: string[];
        currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
        lives: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
        scores: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
        timestamp: number;
      };
    };
