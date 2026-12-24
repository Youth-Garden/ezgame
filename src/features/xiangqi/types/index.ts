import {
  type BoardPosition,
  type BasePiece,
  type BaseBoardMove,
} from "@/shared/types/board";
import { PlayerRole, type RealtimeEvent } from "@/shared/types/room";

export enum XiangqiColor {
  RED = "RED",
  BLACK = "BLACK",
}

export enum XiangqiPieceType {
  GENERAL = "GENERAL", // Tướng / Soái (帥 / 將)
  ADVISOR = "ADVISOR", // Sĩ (仕 / 士)
  ELEPHANT = "ELEPHANT", // Tượng / Tịnh (相 / 象)
  HORSE = "HORSE", // Mã (傌 / 馬)
  CHARIOT = "CHARIOT", // Xe (俥 / 車)
  CANNON = "CANNON", // Pháo (炮 / 砲)
  SOLDIER = "SOLDIER", // Tốt / Binh (兵 / 卒)
}

export interface XiangqiPiece extends BasePiece<
  XiangqiColor,
  XiangqiPieceType
> {
  id: string;
}

export type XiangqiPosition = BoardPosition;

export type XiangqiMove = BaseBoardMove<XiangqiPosition, XiangqiPiece>;

export type XiangqiBoardState = (XiangqiPiece | null)[][];

export enum XiangqiRealtimeEventType {
  GAME_MOVE = "GAME_MOVE",
}

export type XiangqiRealtimeEvent =
  | RealtimeEvent
  | {
      type: XiangqiRealtimeEventType.GAME_MOVE;
      payload: {
        row: number;
        col: number;
        fromRow: number;
        fromCol: number;
        player: PlayerRole.HOST | PlayerRole.GUEST;
        timestamp: number;
      };
    };
