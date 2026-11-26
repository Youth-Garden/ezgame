import { WordValidationStatus } from "../types";
import { getEnglishWordTrie } from "@/shared/lib/word-trie";
import seedWords from "@/shared/data/seed-words.json";

export interface ValidateWordParams {
  candidateWord: string;
  expectedStartLetter: string;
  usedWords: Set<string>;
  minWordLength?: number;
}

/**
 * Validates whether a candidate word is legal in the current Word Duel game.
 */
export function validateCandidateWord({
  candidateWord,
  expectedStartLetter,
  usedWords,
  minWordLength = 4,
}: ValidateWordParams): { status: WordValidationStatus; cleanWord: string } {
  const clean = candidateWord.trim().toLowerCase();

  // 1. Length check
  if (clean.length < minWordLength) {
    return { status: WordValidationStatus.TOO_SHORT, cleanWord: clean };
  }

  // 2. Letter match check
  const requiredLetter = expectedStartLetter.trim().toLowerCase();
  if (requiredLetter && clean[0] !== requiredLetter) {
    return {
      status: WordValidationStatus.INVALID_START_LETTER,
      cleanWord: clean,
    };
  }

  // 3. Duplicate usage check
  if (usedWords.has(clean)) {
    return { status: WordValidationStatus.ALREADY_USED, cleanWord: clean };
  }

  // 4. Official Dictionary existence check
  const trie = getEnglishWordTrie();
  if (!trie.hasWord(clean)) {
    return { status: WordValidationStatus.NOT_IN_DICTIONARY, cleanWord: clean };
  }

  return { status: WordValidationStatus.VALID, cleanWord: clean };
}

/**
 * Calculates score earned for playing a valid word based on length and speed.
 */
export function calculateWordScore(
  wordLength: number,
  remainingSeconds: number,
): number {
  const basePoints = wordLength * 10;
  const speedBonus = Math.max(0, remainingSeconds) * 5;
  return basePoints + speedBonus;
}

/**
 * Picks a random starter word for a new game.
 */
export function getRandomStarterWord(): string {
  const pool = seedWords as string[];
  const randomIndex = Math.floor(Math.random() * pool.length);
  return pool[randomIndex].toLowerCase();
}
