import { GameType } from "@/shared/types/room";
import { WordDuelConfig } from "../types";

export const DEFAULT_WORD_DUEL_CONFIG: WordDuelConfig = {
  gameType: GameType.WORD_DUEL,
  title: "Word Duel",
  defaultRoomCode: "WORD1",
  turnTimeLimitSeconds: 15, // 15 seconds per turn
  warningThresholdSeconds: 5,
  timeoutDefeat: false, // Default no instant defeat, can be toggled by Host
  minPlayers: 2,
  maxPlayers: 2,
  timeOptions: [10, 15, 20, 30] as const,
  minWordLength: 4, // Words must be >= 4 letters
  startingLives: 3, // Each player starts with 3 lives
};
