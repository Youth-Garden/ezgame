import { PlayerRole, GameWinner } from "@/shared/types/room";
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
  lives: Record<PlayerRole.X | PlayerRole.O, number>;
  scores: Record<PlayerRole.X | PlayerRole.O, number>;
  winner: GameWinner | null;
}

export interface WordDuelConfig extends BaseGameConfig {
  minWordLength: number;
  startingLives: number;
}
