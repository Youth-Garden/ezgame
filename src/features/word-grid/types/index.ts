import {
  PlayerRole,
  GameWinner,
  type RealtimeEvent,
} from "@/shared/types/room";

export interface WordGridCell {
  row: number;
  col: number;
  letter: string;
  owner: PlayerRole.HOST | PlayerRole.GUEST | null;
}

export interface WordGridGameState {
  grid: WordGridCell[][];
  selectedPath: Array<{ row: number; col: number }>;
  claimedWords: Array<{
    word: string;
    player: PlayerRole.HOST | PlayerRole.GUEST;
  }>;
  scores: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
  winner: GameWinner | null;
}

export enum WordGridRealtimeEventType {
  GAME_MOVE = "GAME_MOVE",
  RESPONSE_WORD_GRID_SYNC = "RESPONSE_WORD_GRID_SYNC",
}

export type WordGridRealtimeEvent =
  | RealtimeEvent
  | {
      type: WordGridRealtimeEventType.GAME_MOVE;
      payload: {
        row: number;
        col: number;
        path: Array<{ row: number; col: number }>;
        word: string;
        points: number;
        player: PlayerRole.HOST | PlayerRole.GUEST;
        nextTurn: PlayerRole.HOST | PlayerRole.GUEST;
        timestamp: number;
      };
    }
  | {
      type: WordGridRealtimeEventType.RESPONSE_WORD_GRID_SYNC;
      payload: {
        grid: WordGridCell[][];
        currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
        scores: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
        claimedWords: string[];
        timestamp: number;
      };
    };

export interface WordGridConfig {
  title: string;
  defaultRoomCode: string;
  gridSize: number;
  turnDuration: number;
  minWordLength: number;
}
