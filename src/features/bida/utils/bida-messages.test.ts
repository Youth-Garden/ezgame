import { describe, expect, it } from "bun:test";
import en from "@/messages/en.json";
import ja from "@/messages/ja.json";
import vi from "@/messages/vi.json";
import { BidaFoulCode } from "../types";

describe("foul messages (AC-61)", () => {
  it.each([
    ["en", en.game.bidaFoul],
    ["vi", vi.game.bidaFoul],
    ["ja", ja.game.bidaFoul],
  ])("every foul code has a text in %s", (_locale, texts) => {
    const codes: string[] = Object.values(BidaFoulCode);
    expect(codes.length).toBeGreaterThan(0);
    expect(Object.keys(texts ?? {}).sort()).toEqual(codes.sort());
    for (const text of Object.values(texts ?? {})) {
      expect(text.trim()).not.toBe("");
    }
  });
});
