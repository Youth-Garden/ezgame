import {
  type BoardPosition,
  type BasePiece,
  type BaseBoardMove,
} from "@/shared/types/board";
import {
  GameWinner,
  PlayerRole,
  type RealtimeEvent,
} from "@/shared/types/room";

export enum AnimalColor {
  BLUE = "BLUE",
  RED = "RED",
}

export enum AnimalType {
  RAT = "RAT", // Cấp 1: Chuột (bơi được, bắt voi)
  CAT = "CAT", // Cấp 2: Mèo
  WOLF = "WOLF", // Cấp 3: Sói
  DOG = "DOG", // Cấp 4: Chó
  LEOPARD = "LEOPARD", // Cấp 5: Báo
  TIGER = "TIGER", // Cấp 6: Hổ (nhảy sông)
  LION = "LION", // Cấp 7: Sư tử (nhảy sông)
  ELEPHANT = "ELEPHANT", // Cấp 8: Voi (bắt được từ cấp 2-8, sợ Chuột)
}

export enum TerrainType {
  LAND = "LAND",
  RIVER = "RIVER",
  TRAP = "TRAP",
  DEN = "DEN",
}

export interface AnimalPiece extends BasePiece<AnimalColor, AnimalType> {
  id: string;
}

export type Position = BoardPosition;

export type AnimalMove = BaseBoardMove<Position, AnimalPiece>;

export type AnimalBoardState = (AnimalPiece | null)[][];

export enum AnimalChessRealtimeEventType {
  ANIMAL_CHESS_MOVE = "ANIMAL_CHESS_MOVE",
  RESPONSE_ANIMAL_CHESS_SYNC = "RESPONSE_ANIMAL_CHESS_SYNC",
}

export type AnimalChessRealtimeEvent =
  | RealtimeEvent
  | {
      type: AnimalChessRealtimeEventType.ANIMAL_CHESS_MOVE;
      payload: {
        fromRow: number;
        fromCol: number;
        toRow: number;
        toCol: number;
        player: PlayerRole.HOST | PlayerRole.GUEST;
        timestamp: number;
      };
    }
  | {
      type: AnimalChessRealtimeEventType.RESPONSE_ANIMAL_CHESS_SYNC;
      payload: {
        board: Array<Array<{ type: string; color: string } | null>>;
        currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
        winner: GameWinner | null;
        lastMove: { from: [number, number]; to: [number, number] } | null;
        timestamp: number;
      };
    };
