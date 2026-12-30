import { describe, expect, it } from "bun:test";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  BotMatchOutcome,
  replaySavedBotSeeds,
  runBotMatch,
  runBotPairing,
  type BotMatchGame,
  type BotPlayer,
} from "./bot-match";
import { createSeededRng } from "./seeded-rng";

enum RaceSeat {
  HOST = "HOST",
  GUEST = "GUEST",
}

interface RaceState {
  scores: Record<RaceSeat, number>;
  turn: RaceSeat;
  target: number;
}

const raceGame: BotMatchGame<RaceState, number, RaceSeat> = {
  name: "race-sim",
  maxTurns: 40,
  seats: [RaceSeat.HOST, RaceSeat.GUEST],
  createState: (firstSeat) => ({
    scores: { [RaceSeat.HOST]: 0, [RaceSeat.GUEST]: 0 },
    turn: firstSeat,
    target: 10,
  }),
  activeSeat: (state) => state.turn,
  apply: (state, step) => {
    const nextScores = {
      ...state.scores,
      [state.turn]: state.scores[state.turn] + step,
    };
    const nextTurn =
      state.turn === RaceSeat.HOST ? RaceSeat.GUEST : RaceSeat.HOST;
    return { ...state, scores: nextScores, turn: nextTurn };
  },
  winner: (state) => {
    if (state.scores[RaceSeat.HOST] >= state.target) return RaceSeat.HOST;
    if (state.scores[RaceSeat.GUEST] >= state.target) return RaceSeat.GUEST;
    return null;
  },
};

const strongBot: BotPlayer<RaceState, number> = {
  name: "strong",
  chooseAction: (_state, rng) => 2 + rng.int(3),
};

const weakBot: BotPlayer<RaceState, number> = {
  name: "weak",
  chooseAction: (_state, rng) => 1 + rng.int(2),
};

describe("seeded RNG", () => {
  it("produces identical sequences for the same seed and diverges for different seeds", () => {
    const first = createSeededRng(2026);
    const second = createSeededRng(2026);
    const other = createSeededRng(2027);

    const firstValues = Array.from({ length: 10 }, () => first.next());
    const secondValues = Array.from({ length: 10 }, () => second.next());
    const otherValues = Array.from({ length: 10 }, () => other.next());

    expect(firstValues).toEqual(secondValues);
    expect(firstValues).not.toEqual(otherValues);
    for (const value of firstValues) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("enforces positive integer bounds on int() and picks from arrays", () => {
    const rng = createSeededRng(99);
    const choices = ["a", "b", "c"] as const;
    for (let index = 0; index < 30; index += 1) {
      const value = rng.int(5);
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(5);
      expect(choices).toContain(rng.pick(choices));
    }
    expect(() => rng.int(0)).toThrow();
    expect(() => rng.int(-3)).toThrow();
    expect(() => rng.int(1.5)).toThrow();
  });
});

describe("bot-versus-bot simulation runner", () => {
  it("replays the exact same match from the same seed", () => {
    const players = { [RaceSeat.HOST]: strongBot, [RaceSeat.GUEST]: weakBot };
    const firstRun = runBotMatch(raceGame, players, 101);
    const secondRun = runBotMatch(raceGame, players, 101);
    expect(firstRun).toEqual(secondRun);
    expect(firstRun.error).toBeNull();
    expect(firstRun.outcome).toBe(BotMatchOutcome.CHALLENGER);
  });

  it("alternates the first seat and tallies win rates across a pairing", () => {
    const report = runBotPairing(raceGame, strongBot, weakBot, {
      firstSeed: 1,
      matches: 40,
      alternateFirstSeat: true,
    });
    expect(report.failures).toEqual([]);
    expect(report.completionRate).toBe(1);
    expect(report.challengerWins).toBeGreaterThan(report.opponentWins);
    expect(report.challengerWinRate).toBeGreaterThan(0.75);
  });

  it("enforces the turn limit and saves failing seeds to disk for replay", () => {
    const directory = mkdtempSync(join(tmpdir(), "ezgame-bot-seeds-"));
    try {
      const stalledGame: BotMatchGame<RaceState, number, RaceSeat> = {
        ...raceGame,
        maxTurns: 6,
        winner: () => null,
      };
      const players = { [RaceSeat.HOST]: weakBot, [RaceSeat.GUEST]: weakBot };
      const failed = runBotMatch(stalledGame, players, 77, {
        saveDirectory: directory,
      });

      expect(failed.error).toBe("No result after 6 turns");
      expect(failed.savedFile).not.toBeNull();
      if (!failed.savedFile) {
        throw new Error("Expected saved failure file path");
      }
      const saved = JSON.parse(readFileSync(failed.savedFile, "utf8")) as {
        game: string;
        seed: number;
        error: string;
      };
      expect(saved.game).toBe(stalledGame.name);
      expect(saved.seed).toBe(77);
      expect(saved.error).toBe("No result after 6 turns");

      const replayed = replaySavedBotSeeds(stalledGame, players, directory);
      expect(replayed).toHaveLength(1);
      expect(replayed[0].error).toBe("No result after 6 turns");
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  });

  it("catches invariant violations in check() and reports them as failures", () => {
    const checkedGame: BotMatchGame<RaceState, number, RaceSeat> = {
      ...raceGame,
      check: (_before, _action, after) => {
        if (after.scores[RaceSeat.HOST] >= 4) {
          throw new Error("Invariant broken at score 4");
        }
      },
    };
    const report = runBotPairing(checkedGame, strongBot, weakBot, {
      firstSeed: 1,
      matches: 5,
    });
    expect(report.failures).toHaveLength(5);
    expect(report.failures[0].error).toBe("Invariant broken at score 4");
    expect(report.completionRate).toBe(0);
  });
});
