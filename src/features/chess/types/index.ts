import { type BoardPosition, type BasePiece } from "@/shared/types/board";
import {
  GameWinner,
  PlayerRole,
  type RealtimeEvent,
} from "@/shared/types/room";

export enum ChessPieceColor {
  WHITE = "w",
  BLACK = "b",
}

export enum ChessPieceType {
  PAWN = "p",
  KNIGHT = "n",
  BISHOP = "b",
  ROOK = "r",
  QUEEN = "q",
  KING = "k",
}

export type ChessPiece = BasePiece<ChessPieceColor, ChessPieceType>;

export type SquareCoord = BoardPosition;

export interface ChessMovePayload {
  from: string; // e.g. "e2"
  to: string; // e.g. "e4"
  promotion?: string; // "q", "r", "b", "n"
}

export enum ChessRealtimeEventType {
  CHESS_MOVE = "CHESS_MOVE",
  RESPONSE_CHESS_SYNC = "RESPONSE_CHESS_SYNC",
}

export type ChessRealtimeEvent =
  | RealtimeEvent
  | {
      type: ChessRealtimeEventType.CHESS_MOVE;
      payload: {
        from: string;
        to: string;
        promotion?: string;
        fen: string;
        player: PlayerRole.HOST | PlayerRole.GUEST;
        timestamp: number;
      };
    }
  | {
      type: ChessRealtimeEventType.RESPONSE_CHESS_SYNC;
      payload: {
        fen: string;
        currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
        winner: GameWinner | null;
        lastMove: { from: string; to: string } | null;
        timestamp: number;
      };
    };
