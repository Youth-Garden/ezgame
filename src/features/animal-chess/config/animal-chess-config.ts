import { type BaseGameConfig } from "@/shared/constants/game-config";
import { GameType } from "@/shared/types/room";

export interface AnimalChessGameConfig extends BaseGameConfig {
  boardRows: number;
  boardCols: number;
}

export const DEFAULT_ANIMAL_CHESS_CONFIG: AnimalChessGameConfig = {
  gameType: GameType.ANIMAL_CHESS,
  title: "Animal Chess",
  defaultRoomCode: "ANIMAL",
  turnTimeLimitSeconds: 30,
  warningThresholdSeconds: 10,
  minPlayers: 2,
  maxPlayers: 2,
  timeOptions: [20, 30, 45, 60] as const,
  timeoutDefeat: true,
  boardRows: 9,
  boardCols: 7,
};
