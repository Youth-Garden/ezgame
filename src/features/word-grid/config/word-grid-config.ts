import { type BaseGameConfig } from "@/shared/constants/game-config";
import { type BoardGrid } from "@/shared/types/board";
import { GameType } from "@/shared/types/room";

export interface WordGridGameConfig extends BaseGameConfig {
  gridSize: number;
  minWordLength: number;
}

export const DEFAULT_WORD_GRID_CONFIG: WordGridGameConfig = {
  gameType: GameType.WORD_GRID,
  title: "Word Grid",
  defaultRoomCode: "GRID1",
  turnTimeLimitSeconds: 20,
  warningThresholdSeconds: 5,
  timeoutDefeat: false, // Default pass turn, can be toggled by Host
  minPlayers: 2,
  maxPlayers: 2,
  timeOptions: [15, 20, 30, 45] as const,
  gridSize: 5,
  minWordLength: 3,
};

export const WORD_GRID_BOARD_GRID: BoardGrid = {
  columns: DEFAULT_WORD_GRID_CONFIG.gridSize,
  rows: DEFAULT_WORD_GRID_CONFIG.gridSize,
  frame: { narrow: 12, wide: 16 },
};
