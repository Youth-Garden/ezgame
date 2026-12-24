import { describe, expect, it } from "bun:test";
import { PlayerRole } from "@/shared/types/room";
import {
  OPPONENT_DISCONNECT_GRACE_MS,
  OPPONENT_DISCONNECT_MIN_GAME_AGE_MS,
  shouldDeclareOpponentDisconnectWin,
  type OpponentDisconnectWinInput,
} from "./use-opponent-disconnect";

const baseInput: OpponentDisconnectWinInput = {
  isOpponentOnline: false,
  hasOpponentEverJoined: true,
  isGameStarted: true,
  isGameOver: false,
  myRole: PlayerRole.HOST,
  offlineDurationMs: OPPONENT_DISCONNECT_GRACE_MS,
  gameAgeMs: OPPONENT_DISCONNECT_GRACE_MS + 5_000,
};

describe("shouldDeclareOpponentDisconnectWin", () => {
  it("declares a win only after the full continuous-offline grace", () => {
    expect(shouldDeclareOpponentDisconnectWin(baseInput)).toBe(true);
  });

  it("does not declare a win during a short presence flicker", () => {
    expect(
      shouldDeclareOpponentDisconnectWin({
        ...baseInput,
        offlineDurationMs: 4_000,
      }),
    ).toBe(false);
  });

  it("does not declare a win right at game start even if offline long", () => {
    expect(
      shouldDeclareOpponentDisconnectWin({
        ...baseInput,
        gameAgeMs: OPPONENT_DISCONNECT_MIN_GAME_AGE_MS - 1,
      }),
    ).toBe(false);
  });

  it("does not declare a win when the opponent is back online", () => {
    expect(
      shouldDeclareOpponentDisconnectWin({
        ...baseInput,
        isOpponentOnline: true,
      }),
    ).toBe(false);
  });

  it("does not declare a win before the opponent ever joined or the game started", () => {
    expect(
      shouldDeclareOpponentDisconnectWin({
        ...baseInput,
        hasOpponentEverJoined: false,
      }),
    ).toBe(false);
    expect(
      shouldDeclareOpponentDisconnectWin({
        ...baseInput,
        isGameStarted: false,
      }),
    ).toBe(false);
  });

  it("does not declare a win when the game is already over or for a spectator", () => {
    expect(
      shouldDeclareOpponentDisconnectWin({ ...baseInput, isGameOver: true }),
    ).toBe(false);
    expect(
      shouldDeclareOpponentDisconnectWin({
        ...baseInput,
        myRole: PlayerRole.SPECTATOR,
      }),
    ).toBe(false);
  });
});
