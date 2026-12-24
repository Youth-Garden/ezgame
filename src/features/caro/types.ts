import { GameWinner, PlayerRole, type RealtimeEvent } from "@/shared/types";
export { GameWinner };

export enum CaroPlayer {
  X = "X",
  O = "O",
}

export type CellValue = CaroPlayer | null;

export type BoardState = CellValue[][];

export type WinningLine = [number, number][];

export interface CaroGameState {
  board: BoardState;
  currentTurn: CaroPlayer;
  lastMove: [number, number] | null;
  winner: GameWinner | null;
  winningLine: WinningLine | null;
  moveCount: number;
}

export enum CaroRealtimeEventType {
  GAME_MOVE = "GAME_MOVE",
  RESPONSE_CARO_SYNC = "RESPONSE_CARO_SYNC",
}

export type CaroRealtimeEvent =
  | RealtimeEvent
  | {
      type: CaroRealtimeEventType.GAME_MOVE;
      payload: {
        row: number;
        col: number;
        player: PlayerRole.HOST | PlayerRole.GUEST;
        timestamp: number;
      };
    }
  | {
      type: CaroRealtimeEventType.RESPONSE_CARO_SYNC;
      payload: {
        board: (string | null)[][];
        currentTurn: string;
        lastMove: [number, number] | null;
        winner: string | null;
        winningLine: [number, number][] | null;
        moveCount: number;
        timestamp: number;
      };
    };
