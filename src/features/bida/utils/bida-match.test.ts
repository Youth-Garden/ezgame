import { describe, expect, it } from "bun:test";
import { PlayerRole } from "@/shared/types/room";
import { BidaTurnState } from "../types";
import {
  canControlTable,
  getRematchBreaker,
  type SeatRole,
} from "./bida-match";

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

  it("the table is locked before the start, while rolling and after the end", () => {
    expect(canControlTable(myTurn)).toBe(true);
    expect(canControlTable({ ...myTurn, isGameStarted: false })).toBe(false);
    for (const turnState of [BidaTurnState.ROLLING, BidaTurnState.GAME_OVER]) {
      expect(canControlTable({ ...myTurn, turnState })).toBe(false);
    }
  });
});
