import { describe, it, expect } from "bun:test";
import { VOCAB_QUESTION_BANK } from "./vocab-questions";

describe("Vocab Blitz Question Bank & Scoring Tests", () => {
  it("should have at least 8 balanced quiz questions", () => {
    expect(VOCAB_QUESTION_BANK.length).toBeGreaterThanOrEqual(8);
  });

  it("each question should have 4 options and a valid correctIndex", () => {
    VOCAB_QUESTION_BANK.forEach((q) => {
      expect(q.options.length).toBe(4);
      expect(q.correctIndex).toBeGreaterThanOrEqual(0);
      expect(q.correctIndex).toBeLessThan(4);
      expect(q.word).toBeDefined();
    });
  });
});
