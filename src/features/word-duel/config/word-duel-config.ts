import { WordDuelConfig } from "../types";

export const DEFAULT_WORD_DUEL_CONFIG: WordDuelConfig = {
  title: "WORD DUEL",
  defaultRoomCode: "WORD1",
  turnDuration: 15, // 15 seconds per turn
  minWordLength: 4, // Words must be >= 4 letters
  startingLives: 3, // Each player starts with 3 lives
};
