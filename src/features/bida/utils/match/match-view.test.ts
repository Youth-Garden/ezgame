import { describe, expect, it } from "bun:test";
import { GameWinner, PlayerRole } from "@/shared/types/room";
import { BidaTurnState } from "../../types";
import {
  BallInHand,
  MatchActionType,
  MatchEndReason,
  MatchPhase,
  PocketId,
} from "../../types/match";
import { POCKETS } from "../bida-physics";
import {
  createAimingMatch,
  expectAccepted,
  shootOnly,
} from "./match-driver-fixtures";
import { createMatch } from "./match-machine";
import { findPocketAt, getTableTurnState, toGameWinner } from "./match-view";
import {
  hasMatchProgressed,
  isMatchStateLike,
  isRemotePlayerAction,
} from "./match-wire";

const { HOST, GUEST } = PlayerRole;

describe("match view", () => {
  it("names the winner for the shared result dialog, and a draw (AC-23)", () => {
    const reason = MatchEndReason.SURRENDER;
    expect(toGameWinner(null)).toBeNull();
    expect(toGameWinner({ winner: HOST, reason })).toBe(GameWinner.HOST);
    expect(toGameWinner({ winner: GUEST, reason })).toBe(GameWinner.GUEST);
    expect(
      toGameWinner({ winner: null, reason: MatchEndReason.NO_PROGRESS }),
    ).toBe(GameWinner.DRAW);
  });

  it("lets the cue input shoot only in a shooting phase (AC-47)", () => {
    const aiming = createAimingMatch();
    expect(getTableTurnState(aiming, false)).toBe(BidaTurnState.AIMING);
    expect(getTableTurnState(shootOnly(aiming), false)).toBe(
      BidaTurnState.ROLLING,
    );
    for (const phase of [
      MatchPhase.CHOOSING_GROUP,
      MatchPhase.BREAK_DECISION,
    ]) {
      expect(getTableTurnState({ ...aiming, phase }, true)).toBe(
        BidaTurnState.ROLLING,
      );
    }
    const over = expectAccepted(aiming, {
      type: MatchActionType.SURRENDER,
      seat: HOST,
    });
    expect(getTableTurnState(over, true)).toBe(BidaTurnState.GAME_OVER);
  });

  it("moves the cue ball only with ball in hand and only when asked (AC-15)", () => {
    const breakState = createMatch(HOST);
    expect(getTableTurnState(breakState, true)).toBe(
      BidaTurnState.BALL_IN_HAND,
    );
    expect(getTableTurnState(breakState, false)).toBe(BidaTurnState.AIMING);
    const inHand = createAimingMatch({
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.ANYWHERE,
    });
    expect(getTableTurnState(inHand, true)).toBe(BidaTurnState.BALL_IN_HAND);
    expect(getTableTurnState(createAimingMatch(), true)).toBe(
      BidaTurnState.AIMING,
    );
  });

  it("finds the pocket under a tap, and none on the cloth (AC-21)", () => {
    for (const pocket of POCKETS) {
      expect(findPocketAt({ x: pocket.x + 10, y: pocket.y - 10 })).toBe(
        pocket.id,
      );
    }
    expect(findPocketAt({ x: 50, y: 25 })).toBe(PocketId.TOP_LEFT);
    expect(findPocketAt({ x: 420, y: 220 })).toBeNull();
    expect(findPocketAt({ x: 210, y: 220 })).toBeNull();
  });
});

describe("match wire", () => {
  const shoot = {
    type: MatchActionType.SHOOT,
    seat: GUEST,
    angle: 0,
    power: 50,
    spinX: 0,
    spinY: 0,
  };

  it("takes table actions of the other seat only", () => {
    expect(isRemotePlayerAction(shoot, [HOST])).toBe(true);
    expect(isRemotePlayerAction(shoot, [GUEST])).toBe(false);
    expect(isRemotePlayerAction(shoot, [])).toBe(true);
    expect(isRemotePlayerAction({ ...shoot, seat: "SPECTATOR" }, [HOST])).toBe(
      false,
    );
  });

  it("refuses actions that only the driver may produce", () => {
    for (const type of [
      MatchActionType.SHOT_SETTLED,
      MatchActionType.SHOT_VOIDED,
      MatchActionType.TIME_EXPIRED,
      MatchActionType.CLAIM_ABANDONED,
      MatchActionType.REMATCH_ACCEPT,
    ]) {
      expect(isRemotePlayerAction({ ...shoot, type }, [HOST])).toBe(false);
    }
    expect(isRemotePlayerAction(null, [HOST])).toBe(false);
    expect(isRemotePlayerAction("SHOOT", [HOST])).toBe(false);
  });

  it("accepts every real state after a JSON round trip", () => {
    const aiming = createAimingMatch();
    const states = [
      createMatch(HOST),
      aiming,
      shootOnly(aiming),
      expectAccepted(aiming, { type: MatchActionType.SURRENDER, seat: HOST }),
    ];
    for (const state of states) {
      expect(isMatchStateLike(JSON.parse(JSON.stringify(state)))).toBe(true);
    }
  });

  it("refuses a damaged state", () => {
    const state = createMatch(HOST);
    const damaged: unknown[] = [
      null,
      {},
      { ...state, balls: state.balls.slice(1) },
      { ...state, balls: state.balls.map((ball) => ({ ...ball, x: null })) },
      { ...state, phase: "PAUSED" },
      { ...state, turn: PlayerRole.SPECTATOR },
      { ...state, phase: MatchPhase.ROLLING },
      { ...state, phase: MatchPhase.GAME_OVER },
      { ...state, options: undefined },
    ];
    for (const value of damaged) expect(isMatchStateLike(value)).toBe(false);
  });

  it("knows a fresh match from one that has moved on", () => {
    const fresh = createMatch(HOST);
    expect(hasMatchProgressed(fresh)).toBe(false);
    expect(hasMatchProgressed(shootOnly(fresh))).toBe(true);
    expect(hasMatchProgressed({ ...fresh, clockId: fresh.clockId + 1 })).toBe(
      true,
    );
    expect(
      hasMatchProgressed(
        expectAccepted(fresh, { type: MatchActionType.SURRENDER, seat: GUEST }),
      ),
    ).toBe(true);
  });
});
