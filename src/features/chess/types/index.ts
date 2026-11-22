import {
  type BoardPosition,
  type BasePiece,
} from "@/shared/types/board";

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
  to: string;   // e.g. "e4"
  promotion?: string; // "q", "r", "b", "n"
}
