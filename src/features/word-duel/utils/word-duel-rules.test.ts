import { describe, it, expect } from "bun:test";
import {
  validateCandidateWord,
  calculateWordScore,
  getRandomStarterWord,
} from "./word-duel-rules";
import { WordValidationStatus } from "../types";

describe("Word Duel (Word Chain) Engine Unit Tests", () => {
  it("Scenario 1: Word shorter than 4 letters is rejected", () => {
    const result = validateCandidateWord({
      candidateWord: "cat",
      expectedStartLetter: "c",
      usedWords: new Set(),
      minWordLength: 4,
    });
    expect(result.status).toBe(WordValidationStatus.TOO_SHORT);
  });

  it("Scenario 2: Word starting with wrong letter is rejected", () => {
    const result = validateCandidateWord({
      candidateWord: "tiger",
      expectedStartLetter: "p", // Expected 'p' (e.g. from 'jump')
      usedWords: new Set(),
      minWordLength: 4,
    });
    expect(result.status).toBe(WordValidationStatus.INVALID_START_LETTER);
  });

  it("Scenario 3: Repeated word is rejected", () => {
    const usedWords = new Set(["planet", "tiger"]);
    const result = validateCandidateWord({
      candidateWord: "tiger",
      expectedStartLetter: "t",
      usedWords,
      minWordLength: 4,
    });
    expect(result.status).toBe(WordValidationStatus.ALREADY_USED);
  });

  it("Scenario 4: Non-existent gibberish word is rejected", () => {
    const result = validateCandidateWord({
      candidateWord: "tzzzzzzxq",
      expectedStartLetter: "t",
      usedWords: new Set(),
      minWordLength: 4,
    });
    expect(result.status).toBe(WordValidationStatus.NOT_IN_DICTIONARY);
  });

  it("Scenario 5: Valid dictionary word matching connector letter is accepted", () => {
    const result = validateCandidateWord({
      candidateWord: "tiger",
      expectedStartLetter: "t",
      usedWords: new Set(["planet"]),
      minWordLength: 4,
    });
    expect(result.status).toBe(WordValidationStatus.VALID);
    expect(result.cleanWord).toBe("tiger");
  });

  it("Scenario 6: Score calculation awards length and remaining time", () => {
    // 5 letters * 10 = 50 + 10s * 5 = 50 -> 100 points
    const score = calculateWordScore(5, 10);
    expect(score).toBe(100);

    const zeroTimeScore = calculateWordScore(6, 0);
    expect(zeroTimeScore).toBe(60);
  });

  it("Scenario 7: Random starter word is non-empty and at least 4 letters", () => {
    const starter = getRandomStarterWord();
    expect(starter.length).toBeGreaterThanOrEqual(4);
  });
});
