import { describe, expect, test } from "bun:test";
import { Glob } from "bun";
import { GameType } from "@/shared/types/room";
import { GAME_BOARD_MAX_WIDTH } from "./game-board";

describe("GAME_BOARD_MAX_WIDTH (FND-AC-16)", () => {
  test("every game type has exactly one positive maximum width", () => {
    expect(Object.keys(GAME_BOARD_MAX_WIDTH).sort()).toEqual(
      Object.values(GameType).sort(),
    );
    for (const width of Object.values(GAME_BOARD_MAX_WIDTH)) {
      expect(width).toBeGreaterThan(0);
    }
    expect(GAME_BOARD_MAX_WIDTH[GameType.WEREWOLF]).toBe(720);
  });

  test("no second table exists in the source", async () => {
    const root = `${import.meta.dir}/../..`;
    const files = await Array.fromAsync(
      new Glob("{features,shared,app}/**/*.{ts,tsx}").scan(root),
    );
    const sources = await Promise.all(
      files.map((file) => Bun.file(`${root}/${file}`).text()),
    );
    const declarations = files.filter(
      (file, index) =>
        !file.endsWith(".test.ts") &&
        /const GAME_BOARD_MAX_WIDTH\b/.test(sources[index]),
    );
    expect(declarations.map((file) => file.replaceAll("\\", "/"))).toEqual([
      "shared/components/game-board.tsx",
    ]);
  });
});
