import { type BaseGameConfig } from "@/shared/constants/game-config";
import { GameType } from "@/shared/types/room";

export interface VocabBlitzGameConfig extends BaseGameConfig {
  totalRounds: number;
  pointsPerCorrect: number;
}

export const DEFAULT_VOCAB_BLITZ_CONFIG: VocabBlitzGameConfig = {
  gameType: GameType.VOCAB_BLITZ,
  title: "Vocab Blitz",
  defaultRoomCode: "BLITZ1",
  turnTimeLimitSeconds: 15,
  warningThresholdSeconds: 5,
  timeoutDefeat: false, // Default no instant defeat, can be toggled by Host
  minPlayers: 2,
  maxPlayers: 2,
  timeOptions: [10, 15, 20, 30] as const,
  totalRounds: 8,
  pointsPerCorrect: 10,
};
