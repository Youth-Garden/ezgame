import { type BaseGameConfig } from "@/shared/constants/game-config";
import { type BoardGrid } from "@/shared/types/board";
import { GameType } from "@/shared/types/room";

export interface ChessGameConfig extends BaseGameConfig {
  boardSize: number;
}

export const DEFAULT_CHESS_CONFIG: ChessGameConfig = {
  gameType: GameType.CHESS,
  title: "Chess",
  defaultRoomCode: "CHESS",
  turnTimeLimitSeconds: 45,
  warningThresholdSeconds: 15,
  minPlayers: 2,
  maxPlayers: 2,
  timeOptions: [30, 45, 60, 90] as const,
  timeoutDefeat: true,
  boardSize: 8,
};

export const CHESS_BOARD_GRID: BoardGrid = {
  columns: DEFAULT_CHESS_CONFIG.boardSize,
  rows: DEFAULT_CHESS_CONFIG.boardSize,
  frame: { narrow: 10, wide: 16 },
};
