import { join } from "node:path";
import { createSeededRng, type SeededRng } from "./seeded-rng";
import { loadSavedSeeds, saveFailure, type MatchReport } from "./self-play";

export const DEFAULT_SEED_DIRECTORY = join(import.meta.dir, "..", "seeds");

export enum BotMatchOutcome {
  CHALLENGER = "CHALLENGER",
  OPPONENT = "OPPONENT",
  DRAW = "DRAW",
}

export interface BotPlayer<State, Action> {
  name: string;
  chooseAction(state: State, rng: SeededRng): Action;
}

/**
 * Adapter between a two-player game's pure rules and the bot-versus-bot
 * runner. Supports both discrete and continuous action spaces.
 */
export interface BotMatchGame<State, Action, Seat extends string = string> {
  name: string;
  maxTurns: number;
  seats: readonly [Seat, Seat];
  createState(firstSeat: Seat, rng: SeededRng): State;
  activeSeat(state: State): Seat;
  apply(state: State, action: Action): State;
  /** Returns the winning seat, "DRAW", or null while the match continues. */
  winner(state: State): Seat | "DRAW" | null;
  /** Throws when a rule invariant is broken. */
  check?(before: State, action: Action, after: State): void;
}

export interface BotMatchOptions<Seat extends string> {
  firstSeat?: Seat;
  saveDirectory?: string;
}

export interface BotMatchReport<Action, Seat extends string = string>
  extends MatchReport<Action> {
  firstSeat: Seat;
  outcome: BotMatchOutcome | null;
  savedFile: string | null;
}

export interface BotPairingOptions {
  firstSeed: number;
  matches: number;
  alternateFirstSeat?: boolean;
  saveDirectory?: string;
}

export interface BotPairingReport<Action, Seat extends string = string> {
  game: string;
  challenger: string;
  opponent: string;
  matches: number;
  challengerWins: number;
  opponentWins: number;
  draws: number;
  longestMatch: number;
  challengerWinRate: number;
  opponentWinRate: number;
  completionRate: number;
  failures: BotMatchReport<Action, Seat>[];
}

export function runBotMatch<State, Action, Seat extends string>(
  game: BotMatchGame<State, Action, Seat>,
  players: Record<Seat, BotPlayer<State, Action>>,
  seed: number,
  options: BotMatchOptions<Seat> = {},
): BotMatchReport<Action, Seat> {
  const [firstDefaultSeat] = game.seats;
  const firstSeat = options.firstSeat ?? firstDefaultSeat;
  const rng = createSeededRng(seed);
  const actions: Action[] = [];
  let result: string | null = null;
  let outcome: BotMatchOutcome | null = null;
  let error: string | null = null;

  try {
    let state = game.createState(firstSeat, rng);
    let winningSeat = game.winner(state);

    while (winningSeat === null) {
      if (actions.length >= game.maxTurns) {
        throw new Error(`No result after ${game.maxTurns} turns`);
      }
      const seat = game.activeSeat(state);
      const bot = players[seat];
      if (!bot) {
        throw new Error(`No bot assigned to seat ${seat}`);
      }
      const action = bot.chooseAction(state, rng);
      actions.push(action);
      const nextState = game.apply(state, action);
      game.check?.(state, action, nextState);
      state = nextState;
      winningSeat = game.winner(state);
    }

    result = winningSeat;
    if (winningSeat === "DRAW") {
      outcome = BotMatchOutcome.DRAW;
    } else if (winningSeat === game.seats[0]) {
      outcome = BotMatchOutcome.CHALLENGER;
    } else {
      outcome = BotMatchOutcome.OPPONENT;
    }
  } catch (caught) {
    error = caught instanceof Error ? caught.message : String(caught);
  }

  const report: BotMatchReport<Action, Seat> = {
    game: game.name,
    seed,
    firstSeat,
    turns: actions.length,
    result,
    outcome,
    error,
    actions,
    savedFile: null,
  };

  if (report.error !== null && options.saveDirectory) {
    report.savedFile = saveFailure(options.saveDirectory, report);
  }

  return report;
}

export function runBotPairing<State, Action, Seat extends string>(
  game: BotMatchGame<State, Action, Seat>,
  challenger: BotPlayer<State, Action>,
  opponent: BotPlayer<State, Action>,
  options: BotPairingOptions,
): BotPairingReport<Action, Seat> {
  const [challengerSeat, opponentSeat] = game.seats;
  const players = {
    [challengerSeat]: challenger,
    [opponentSeat]: opponent,
  } as Record<Seat, BotPlayer<State, Action>>;
  const alternateFirstSeat = options.alternateFirstSeat ?? true;

  let challengerWins = 0;
  let opponentWins = 0;
  let draws = 0;
  let longestMatch = 0;
  const failures: BotMatchReport<Action, Seat>[] = [];

  for (let offset = 0; offset < options.matches; offset += 1) {
    const firstSeat =
      alternateFirstSeat && offset % 2 === 1 ? opponentSeat : challengerSeat;
    const match = runBotMatch(game, players, options.firstSeed + offset, {
      firstSeat,
      saveDirectory: options.saveDirectory,
    });
    longestMatch = Math.max(longestMatch, match.turns);
    if (match.error !== null) {
      failures.push(match);
      continue;
    }
    if (match.outcome === BotMatchOutcome.CHALLENGER) {
      challengerWins += 1;
    } else if (match.outcome === BotMatchOutcome.OPPONENT) {
      opponentWins += 1;
    } else if (match.outcome === BotMatchOutcome.DRAW) {
      draws += 1;
    }
  }

  const completed = challengerWins + opponentWins + draws;
  const divisor = options.matches > 0 ? options.matches : 1;

  return {
    game: game.name,
    challenger: challenger.name,
    opponent: opponent.name,
    matches: options.matches,
    challengerWins,
    opponentWins,
    draws,
    longestMatch,
    challengerWinRate: challengerWins / divisor,
    opponentWinRate: opponentWins / divisor,
    completionRate: completed / divisor,
    failures,
  };
}

export function replaySavedBotSeeds<State, Action, Seat extends string>(
  game: BotMatchGame<State, Action, Seat>,
  players: Record<Seat, BotPlayer<State, Action>>,
  directory: string = DEFAULT_SEED_DIRECTORY,
): BotMatchReport<Action, Seat>[] {
  const seeds = loadSavedSeeds(directory, game.name);
  return seeds.map((seed) => runBotMatch(game, players, seed));
}
