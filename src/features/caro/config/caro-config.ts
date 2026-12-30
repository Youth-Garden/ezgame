import { BaseGameConfig } from "@/shared/constants/game-config";
import { type BoardGrid } from "@/shared/types/board";
import { GameType } from "@/shared/types/room";

/**
 * Caro (Gomoku) game configuration inheriting from BaseGameConfig.
 */
export interface CaroGameConfig extends BaseGameConfig {
  boardSize: number;
  winConsecutiveCount: number;
}

export const DEFAULT_CARO_CONFIG: CaroGameConfig = {
  gameType: GameType.CARO,
  title: "Caro 15x15",
  defaultRoomCode: "CR-DEMO",
  turnTimeLimitSeconds: 30, // 30s per move
  warningThresholdSeconds: 10,
  minPlayers: 2,
  maxPlayers: 2,
  timeOptions: [15, 30, 45, 60] as const,
  timeoutDefeat: false, // Default casual pass turn, can be toggled by Host
  boardSize: 15,
  winConsecutiveCount: 5,
};

export const CARO_BOARD_FRAME: BoardGrid["frame"] = { narrow: 10, wide: 16 };
