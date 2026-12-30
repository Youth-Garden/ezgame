import { describe, expect, it } from "bun:test";
import { GameWinner, PlayerRole } from "@/shared/types/room";
import { BidaTurnState } from "../types";
import {
  buildSyncPayload,
  canControlTable,
  getPhaseAfterShot,
  getRematchBreaker,
  hasMatchProgressed,
  isRepeatedRematch,
  type BidaMatchSnapshot,
  type SeatRole,
} from "./bida-match";
import { createInitialRack } from "./bida-physics";

const SEATS: SeatRole[] = [PlayerRole.HOST, PlayerRole.GUEST];

/** Each client only keeps its own copy of who broke last. */
function playRematches(rematchCount: number) {
  const breakerByClient = {
    [PlayerRole.HOST]: PlayerRole.HOST as SeatRole,
    [PlayerRole.GUEST]: PlayerRole.HOST as SeatRole,
  };
  return Array.from({ length: rematchCount }, () => {
    for (const myRole of SEATS) {
      breakerByClient[myRole] = getRematchBreaker(breakerByClient[myRole]);
    }
    return { ...breakerByClient };
  });
}

describe("rematch breaker (AC-23)", () => {
  it("both clients agree", () => {
    for (const breaker of playRematches(4)) {
      expect(breaker[PlayerRole.HOST]).toBe(breaker[PlayerRole.GUEST]);
    }
  });

  it("the other player breaks each time", () => {
    const breakers = playRematches(3).map(
      (breaker) => breaker[PlayerRole.HOST],
    );
    expect(breakers).toEqual([
      PlayerRole.GUEST,
      PlayerRole.HOST,
      PlayerRole.GUEST,
    ]);
  });
});

describe("game over (AC-23, AC-47)", () => {
  const myTurn = {
    isMyTurn: true,
    isOpponentOnline: true,
    isGameStarted: true,
    turnState: BidaTurnState.AIMING,
  };

  it("a decided shot ends the match instead of opening the next turn", () => {
    expect(getPhaseAfterShot({ winner: GameWinner.HOST })).toBe(
      BidaTurnState.GAME_OVER,
    );
    expect(
      getPhaseAfterShot({ winner: GameWinner.GUEST, isBallInHand: true }),
    ).toBe(BidaTurnState.GAME_OVER);
    expect(getPhaseAfterShot({ winner: null, isBallInHand: true })).toBe(
      BidaTurnState.BALL_IN_HAND,
    );
    expect(getPhaseAfterShot({ winner: null })).toBe(BidaTurnState.AIMING);
  });

  it("the table is locked before the start, while rolling and after the end", () => {
    expect(canControlTable(myTurn)).toBe(true);
    expect(canControlTable({ ...myTurn, isGameStarted: false })).toBe(false);
    for (const turnState of [BidaTurnState.ROLLING, BidaTurnState.GAME_OVER]) {
      expect(canControlTable({ ...myTurn, turnState })).toBe(false);
    }
  });

  it("a rematch accepted by both players starts once", () => {
    const { AIMING, GAME_OVER } = BidaTurnState;
    expect(isRepeatedRematch({ isFreshRack: true, turnState: AIMING })).toBe(
      true,
    );
    expect(isRepeatedRematch({ isFreshRack: true, turnState: GAME_OVER })).toBe(
      false,
    );
    expect(isRepeatedRematch({ isFreshRack: false, turnState: AIMING })).toBe(
      false,
    );
  });
});

describe("room sync (AC-78)", () => {
  const fresh: BidaMatchSnapshot = {
    balls: createInitialRack(),
    currentTurn: PlayerRole.HOST,
    turnState: BidaTurnState.AIMING,
    assignedGroups: { [PlayerRole.HOST]: null, [PlayerRole.GUEST]: null },
    isBreakShot: true,
    lastFoul: null,
    winner: null,
    breaker: PlayerRole.HOST,
  };

  it("restores ball in hand and the result", () => {
    const inHand = { ...fresh, turnState: BidaTurnState.BALL_IN_HAND };
    expect(buildSyncPayload(inHand, 1).isBallInHand).toBe(true);
    expect(buildSyncPayload(fresh, 1).isBallInHand).toBe(false);

    const over = {
      ...fresh,
      turnState: BidaTurnState.GAME_OVER,
      winner: GameWinner.GUEST,
    };
    expect(buildSyncPayload(over, 1).winner).toBe(PlayerRole.GUEST);
  });

  it("restores that the break has not been played", () => {
    expect(buildSyncPayload(fresh, 1).isBreakShot).toBe(true);
  });

  it("is only sent by a client that knows more than a fresh page", () => {
    expect(hasMatchProgressed(fresh)).toBe(false);
    const guest = PlayerRole.GUEST as const;
    expect(hasMatchProgressed({ ...fresh, isBreakShot: false })).toBe(true);
    expect(hasMatchProgressed({ ...fresh, currentTurn: guest })).toBe(true);
    expect(hasMatchProgressed({ ...fresh, breaker: guest })).toBe(true);
    expect(hasMatchProgressed({ ...fresh, winner: GameWinner.HOST })).toBe(
      true,
    );
  });
});
