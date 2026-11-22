import { type BaseGameConfig } from "@/shared/constants/game-config";
import { GameType } from "@/shared/types/room";

export interface AnimalChessGameConfig extends BaseGameConfig {
  minPlayers: number;
  maxPlayers: number;
  boardRows: number;
  boardCols: number;
  timeOptions: readonly number[];
}

export const DEFAULT_ANIMAL_CHESS_CONFIG: AnimalChessGameConfig = {
  gameType: GameType.ANIMAL_CHESS,
  title: "Animal Chess",
  defaultRoomCode: "ANIMAL",
  turnTimeLimitSeconds: 30,
  warningThresholdSeconds: 10,
  minPlayers: 2,
  maxPlayers: 2,
  boardRows: 9,
  boardCols: 7,
  timeOptions: [20, 30, 45, 60] as const,
};
