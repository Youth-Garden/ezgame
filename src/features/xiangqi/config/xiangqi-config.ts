import { type BaseGameConfig } from "@/shared/constants/game-config";
import { type BoardGrid } from "@/shared/types/board";
import { GameType } from "@/shared/types/room";

export interface XiangqiGameConfig extends BaseGameConfig {
  boardRows: number;
  boardCols: number;
}

export const DEFAULT_XIANGQI_CONFIG: XiangqiGameConfig = {
  gameType: GameType.XIANGQI,
  title: "Xiangqi",
  defaultRoomCode: "XQ8888",
  turnTimeLimitSeconds: 45,
  warningThresholdSeconds: 15,
  minPlayers: 2,
  maxPlayers: 2,
  timeOptions: [30, 45, 60, 90] as const,
  timeoutDefeat: true,
  boardRows: 10,
  boardCols: 9,
};

export const XIANGQI_BOARD_GRID: BoardGrid = {
  columns: DEFAULT_XIANGQI_CONFIG.boardCols,
  rows: DEFAULT_XIANGQI_CONFIG.boardRows,
  frame: { narrow: 10, wide: 14 },
};
