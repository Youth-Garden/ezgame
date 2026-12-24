import { describe, expect, it } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createCaroSelfPlay } from "./caro-game";
import {
  loadSavedSeeds,
  runMatch,
  runSeries,
  saveFailure,
  type SelfPlayGame,
} from "./self-play";

const SEED_DIRECTORY = join(import.meta.dir, "..", "seeds");
const FIRST_SEED = 1;
const SERIES_TIMEOUT_MS = 30_000;

function expectCleanSeries(boardSize: number, matches: number) {
  const report = runSeries(createCaroSelfPlay(boardSize), {
    firstSeed: FIRST_SEED,
    matches,
  });
  const saved = report.failures.map((match) => ({
    error: match.error,
    file: saveFailure(SEED_DIRECTORY, match),
  }));
  expect(saved).toEqual([]);
  return report;
}

describe("Caro self-play", () => {
  it(
    "finishes 300 seeded matches on the 15x15 board with a correct result",
    () => {
      const report = expectCleanSeries(15, 300);
      expect(report.results.HOST).toBeGreaterThan(0);
      expect(report.results.GUEST).toBeGreaterThan(0);
    },
    SERIES_TIMEOUT_MS,
  );

  it(
    "finishes 500 seeded matches on a 6x6 board, including draws",
    () => {
      const report = expectCleanSeries(6, 500);
      expect(report.results.DRAW).toBeGreaterThan(0);
    },
    SERIES_TIMEOUT_MS,
  );

  it("keeps previously failing seeds fixed", () => {
    for (const boardSize of [6, 15]) {
      const game = createCaroSelfPlay(boardSize);
      for (const seed of loadSavedSeeds(SEED_DIRECTORY, game.name)) {
        expect(runMatch(game, seed).error).toBeNull();
      }
    }
  });
});

describe("self-play runner", () => {
  const counter: SelfPlayGame<number, number> = {
    name: "counter",
    maxTurns: 20,
    createState: () => 0,
    legalActions: () => [1, 2, 3],
    chooseAction: (_state, actions, rng) => rng.pick(actions),
    apply: (state, action) => state + action,
    result: (state) => (state >= 10 ? "done" : null),
  };

  it("replays the same match from the same seed", () => {
    const game = createCaroSelfPlay(15);
    expect(runMatch(game, 42)).toEqual(runMatch(game, 42));
    expect(runMatch(game, 42).actions).not.toEqual(runMatch(game, 43).actions);
  });

  it("reports a match that never ends", () => {
    const endless = { ...counter, result: () => null };
    expect(runMatch(endless, 1).error).toBe("No result after 20 turns");
  });

  it("reports a match with no legal action", () => {
    const stuck = { ...counter, legalActions: () => [] };
    expect(runMatch(stuck, 1).error).toBe(
      "Stuck: no legal action and no result",
    );
  });

  it("saves a failing seed that reproduces the same failure", () => {
    const directory = mkdtempSync(join(tmpdir(), "ezgame-seeds-"));
    try {
      const broken: typeof counter = {
        ...counter,
        check: (_before, _action, after) => {
          if (after === 7) throw new Error("Reached 7");
        },
      };
      const { failures } = runSeries(broken, { firstSeed: 1, matches: 50 });
      expect(failures.length).toBeGreaterThan(0);

      const filePath = saveFailure(directory, failures[0]);
      expect(JSON.parse(readFileSync(filePath, "utf8"))).toEqual(failures[0]);

      const [seed] = loadSavedSeeds(directory, "counter");
      expect(runMatch(broken, seed)).toEqual(failures[0]);
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("catches a wrong Caro result", () => {
    const game = createCaroSelfPlay(15);
    const wrong = {
      ...game,
      apply: (...params: Parameters<typeof game.apply>) => ({
        ...game.apply(...params),
        winner: null,
      }),
    };
    expect(runMatch(wrong, 1).error).toContain("full scan found");
  });
});
