import { describe, expect, it } from "bun:test";
import en from "@/messages/en.json";
import ja from "@/messages/ja.json";
import vi from "@/messages/vi.json";
import { BidaFoulCode } from "../types";
import { MatchEndReason } from "../types/match";
import { MatchNotice } from "../types/match-driver";

const LOCALES = [
  ["en", en.game],
  ["vi", vi.game],
  ["ja", ja.game],
] as const;

function expectTextForEveryCode(
  texts: Record<string, string> | undefined,
  codes: string[],
) {
  expect(codes.length).toBeGreaterThan(0);
  expect(Object.keys(texts ?? {}).sort()).toEqual([...codes].sort());
  for (const text of Object.values(texts ?? {})) {
    expect(text.trim()).not.toBe("");
  }
}

describe("billiards messages (AC-61)", () => {
  it.each(LOCALES)("every foul code has a text in %s", (_locale, game) => {
    expectTextForEveryCode(game.bidaFoul, Object.values(BidaFoulCode));
  });

  it.each(LOCALES)(
    "every match end reason has a text in %s",
    (_locale, game) => {
      expectTextForEveryCode(game.bidaEndReason, Object.values(MatchEndReason));
    },
  );

  it.each(LOCALES)(
    "a refused cue-ball position, a missing pocket call and a voided shot have a text in %s",
    (_locale, game) => {
      expectTextForEveryCode(game.bidaNotice, Object.values(MatchNotice));
    },
  );

  it("the decision texts exist in every language and are translated", () => {
    const keys = Object.keys(en.game.bidaMatch).sort();
    expect(keys.length).toBeGreaterThan(0);
    for (const [, game] of LOCALES) {
      expect(Object.keys(game.bidaMatch).sort()).toEqual(keys);
      for (const text of Object.values(game.bidaMatch)) {
        expect(text.trim()).not.toBe("");
      }
    }
    for (const key of keys as Array<keyof typeof en.game.bidaMatch>) {
      expect(vi.game.bidaMatch[key]).not.toBe(en.game.bidaMatch[key]);
      expect(ja.game.bidaMatch[key]).not.toBe(en.game.bidaMatch[key]);
    }
  });
});
