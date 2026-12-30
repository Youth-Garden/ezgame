import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { createSeededRng, type SeededRng } from "./seeded-rng";

/**
 * Adapter between one game's pure rules and the runner. States must not be
 * mutated by `apply`: `check` compares the state before and after each action.
 */
export interface SelfPlayGame<State, Action> {
  name: string;
  maxTurns: number;
  createState(rng: SeededRng): State;
  legalActions(state: State): Action[];
  chooseAction(state: State, actions: Action[], rng: SeededRng): Action;
  apply(state: State, action: Action): State;
  /** A short result label when the match is over, otherwise null. */
  result(state: State): string | null;
  /** Throws when a rule invariant is broken. */
  check?(before: State, action: Action, after: State): void;
}

export interface MatchReport<Action> {
  game: string;
  seed: number;
  turns: number;
  result: string | null;
  error: string | null;
  actions: Action[];
}

export interface SeriesReport<Action> {
  matches: number;
  results: Record<string, number>;
  longestMatch: number;
  failures: MatchReport<Action>[];
}

export function runMatch<State, Action>(
  game: SelfPlayGame<State, Action>,
  seed: number,
): MatchReport<Action> {
  const rng = createSeededRng(seed);
  const actions: Action[] = [];
  let result: string | null = null;
  let error: string | null = null;

  try {
    let state = game.createState(rng);
    result = game.result(state);

    while (result === null) {
      if (actions.length >= game.maxTurns) {
        throw new Error(`No result after ${game.maxTurns} turns`);
      }
      const legalActions = game.legalActions(state);
      if (legalActions.length === 0) {
        throw new Error("Stuck: no legal action and no result");
      }
      const action = game.chooseAction(state, legalActions, rng);
      actions.push(action);
      const nextState = game.apply(state, action);
      game.check?.(state, action, nextState);
      state = nextState;
      result = game.result(state);
    }
  } catch (caught) {
    error = caught instanceof Error ? caught.message : String(caught);
  }

  return {
    game: game.name,
    seed,
    turns: actions.length,
    result,
    error,
    actions,
  };
}

export function runSeries<State, Action>(
  game: SelfPlayGame<State, Action>,
  { firstSeed, matches }: { firstSeed: number; matches: number },
): SeriesReport<Action> {
  const report: SeriesReport<Action> = {
    matches,
    results: {},
    longestMatch: 0,
    failures: [],
  };

  for (let offset = 0; offset < matches; offset++) {
    const match = runMatch(game, firstSeed + offset);
    report.longestMatch = Math.max(report.longestMatch, match.turns);
    if (match.error !== null) {
      report.failures.push(match);
      continue;
    }
    const label = match.result ?? "none";
    report.results[label] = (report.results[label] ?? 0) + 1;
  }

  return report;
}

export function saveFailure<Action>(
  directory: string,
  match: MatchReport<Action>,
): string {
  mkdirSync(directory, { recursive: true });
  const filePath = join(directory, `${match.game}-${match.seed}.json`);
  writeFileSync(filePath, `${JSON.stringify(match, null, 2)}\n`);
  return filePath;
}

export function loadSavedSeeds(directory: string, gameName: string): number[] {
  let fileNames: string[];
  try {
    fileNames = readdirSync(directory);
  } catch {
    return [];
  }
  return fileNames
    .filter((fileName) => fileName.endsWith(".json"))
    .map(
      (fileName) =>
        JSON.parse(readFileSync(join(directory, fileName), "utf8")) as {
          game: string;
          seed: number;
        },
    )
    .filter((saved) => saved.game === gameName)
    .map((saved) => saved.seed);
}
