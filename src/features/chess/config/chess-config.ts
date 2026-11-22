import { type BaseGameConfig } from "@/shared/constants/game-config";
import { GameType } from "@/shared/types/room";

export interface ChessGameConfig extends BaseGameConfig {
  minPlayers: number;
  maxPlayers: number;
  boardSize: number;
  timeOptions: readonly number[];
}

export const DEFAULT_CHESS_CONFIG: ChessGameConfig = {
  gameType: GameType.CHESS,
  title: "Chess",
  defaultRoomCode: "CHESS",
  turnTimeLimitSeconds: 45,
  warningThresholdSeconds: 15,
  minPlayers: 2,
  maxPlayers: 2,
  boardSize: 8,
  timeOptions: [30, 45, 60, 90] as const,
};
