import {
  type BoardPosition,
  type BasePiece,
  type BaseBoardMove,
} from "@/shared/types/board";

export enum XiangqiColor {
  RED = "RED",
  BLACK = "BLACK",
}

export enum XiangqiPieceType {
  GENERAL = "GENERAL",   // Tướng / Soái (帥 / 將)
  ADVISOR = "ADVISOR",   // Sĩ (仕 / 士)
  ELEPHANT = "ELEPHANT", // Tượng / Tịnh (相 / 象)
  HORSE = "HORSE",       // Mã (傌 / 馬)
  CHARIOT = "CHARIOT",   // Xe (俥 / 車)
  CANNON = "CANNON",     // Pháo (炮 / 砲)
  SOLDIER = "SOLDIER",   // Tốt / Binh (兵 / 卒)
}

export interface XiangqiPiece extends BasePiece<XiangqiColor, XiangqiPieceType> {
  id: string;
}

export type XiangqiPosition = BoardPosition;

export type XiangqiMove = BaseBoardMove<XiangqiPosition, XiangqiPiece>;

export type XiangqiBoardState = (XiangqiPiece | null)[][];
