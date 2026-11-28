import { describe, expect, test } from "bun:test";
import {
  canSendChat,
  isChatOpenPhase,
  normalizeChatText,
} from "./werewolf-chat";
import { WerewolfPhase } from "../types";

describe("isChatOpenPhase", () => {
  test("day phases and game over are open", () => {
    expect(isChatOpenPhase(WerewolfPhase.DAY_DAWN)).toBe(true);
    expect(isChatOpenPhase(WerewolfPhase.DAY_VOTE)).toBe(true);
    expect(isChatOpenPhase(WerewolfPhase.GAME_OVER)).toBe(true);
  });

  test("night, hunter shot and lobby are closed", () => {
    expect(isChatOpenPhase(WerewolfPhase.NIGHT_DOCTOR)).toBe(false);
    expect(isChatOpenPhase(WerewolfPhase.NIGHT_WEREWOLF)).toBe(false);
    expect(isChatOpenPhase(WerewolfPhase.NIGHT_SEER)).toBe(false);
    expect(isChatOpenPhase(WerewolfPhase.NIGHT_WITCH)).toBe(false);
    expect(isChatOpenPhase(WerewolfPhase.HUNTER_SHOT)).toBe(false);
    expect(isChatOpenPhase(WerewolfPhase.LOBBY)).toBe(false);
  });
});

describe("canSendChat", () => {
  const base = {
    isGameStarted: true,
    phase: WerewolfPhase.DAY_VOTE as WerewolfPhase | null,
    isAlive: true,
    isBot: false,
  };

  test("a living player can send during the day", () => {
    expect(canSendChat(base)).toBe(true);
  });

  test("night blocks sending", () => {
    expect(canSendChat({ ...base, phase: WerewolfPhase.NIGHT_WEREWOLF })).toBe(
      false,
    );
  });

  test("dead players cannot send", () => {
    expect(canSendChat({ ...base, isAlive: false })).toBe(false);
  });

  test("bots never chat", () => {
    expect(canSendChat({ ...base, isBot: true })).toBe(false);
  });

  test("no game yet, no chat", () => {
    expect(canSendChat({ ...base, isGameStarted: false })).toBe(false);
  });

  test("no match state yet, no chat", () => {
    expect(canSendChat({ ...base, phase: null })).toBe(false);
  });
});

describe("normalizeChatText", () => {
  test("trims and drops empty text", () => {
    expect(normalizeChatText("  hello  ")).toBe("hello");
    expect(normalizeChatText("   ")).toBe(null);
  });

  test("caps at 200 chars", () => {
    expect(normalizeChatText("x".repeat(250))?.length).toBe(200);
  });
});
