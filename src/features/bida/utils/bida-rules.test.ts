import { describe, it, expect } from "bun:test";
import { createInitialRack } from "./bida-physics";
import { evaluate8BallShot } from "./bida-rules";
import type { SimulationStepResult } from "./bida-simulation";
import { BidaBall, BidaBallType, BidaFoulCode } from "../types";
import { GameWinner, PlayerRole } from "@/shared/types";

function createStepResult(
  overrides: Partial<SimulationStepResult>,
): SimulationStepResult {
  return {
    pocketedIds: [],
    hasCollisions: true,
    isStillMoving: false,
    firstContactBallId: null,
    cushionHitAfterContact: false,
    ...overrides,
  };
}

describe("Bida (8-Ball Pool) - evaluate8BallShot Unit Tests", () => {
  it("Scenario 1: Cue ball scratch -> Foul and switch turn", () => {
    const balls = createInitialRack();
    const result = evaluate8BallShot({
      isBreakShot: false,
      activePlayer: PlayerRole.HOST,
      assignedGroups: {
        [PlayerRole.HOST]: BidaBallType.SOLIDS,
        [PlayerRole.GUEST]: BidaBallType.STRIPES,
      },
      currentBalls: balls,
      stepResult: createStepResult({
        pocketedIds: [0],
        firstContactBallId: 1,
      }),
    });

    expect(result.foulCode).toBe(BidaFoulCode.CUE_BALL_POCKETED);
    expect(result.nextTurn).toBe(PlayerRole.GUEST);
    expect(result.winner).toBeNull();
  });

  it("Scenario 2: Making a valid solid ball on Open Table assigns group and retains turn", () => {
    const balls = createInitialRack();
    const result = evaluate8BallShot({
      isBreakShot: false,
      activePlayer: PlayerRole.HOST,
      assignedGroups: { [PlayerRole.HOST]: null, [PlayerRole.GUEST]: null }, // Open table
      currentBalls: balls,
      stepResult: createStepResult({
        pocketedIds: [3],
        firstContactBallId: 3,
      }),
    });

    expect(result.foulCode).toBeNull();
    expect(result.assignedGroups[PlayerRole.HOST]).toBe(BidaBallType.SOLIDS);
    expect(result.assignedGroups[PlayerRole.GUEST]).toBe(BidaBallType.STRIPES);
    expect(result.nextTurn).toBe(PlayerRole.HOST); // Keeps turn
    expect(result.winner).toBeNull();
  });

  it("Scenario 3: Prematurely pocketing 8-ball when solids remain -> Immediate Loss", () => {
    const balls = createInitialRack();
    // Player X still has solids on the table
    const result = evaluate8BallShot({
      isBreakShot: false,
      activePlayer: PlayerRole.HOST,
      assignedGroups: {
        [PlayerRole.HOST]: BidaBallType.SOLIDS,
        [PlayerRole.GUEST]: BidaBallType.STRIPES,
      },
      currentBalls: balls,
      stepResult: createStepResult({
        pocketedIds: [8],
        firstContactBallId: 8,
      }),
    });

    // Player X loses, Player O wins
    expect(result.winner).toBe(GameWinner.GUEST);
    expect(result.foulCode).toBe(BidaFoulCode.EIGHT_BALL_EARLY);
  });

  it("Scenario 4: Pocketing 8-ball after clearing all balls without scratch -> Victory", () => {
    const balls = createInitialRack();
    // Mark all solids (1-7) as already pocketed
    balls.forEach((b) => {
      if (b.type === BidaBallType.SOLIDS) {
        b.isPocketed = true;
      }
    });

    const result = evaluate8BallShot({
      isBreakShot: false,
      activePlayer: PlayerRole.HOST,
      assignedGroups: {
        [PlayerRole.HOST]: BidaBallType.SOLIDS,
        [PlayerRole.GUEST]: BidaBallType.STRIPES,
      },
      currentBalls: balls,
      stepResult: createStepResult({
        pocketedIds: [8],
        firstContactBallId: 8,
      }),
    });

    // Player X wins
    expect(result.winner).toBe(GameWinner.HOST);
    expect(result.foulCode).toBeNull();
  });
});

describe("Last ball of the group (AC-11, AC-20)", () => {
  const groups = {
    [PlayerRole.HOST]: BidaBallType.SOLIDS,
    [PlayerRole.GUEST]: BidaBallType.STRIPES,
  };

  /** Table after the shot: only the listed solids are still up. */
  function ballsWithSolidsLeft(solidsLeft: number[]): BidaBall[] {
    return createInitialRack().map((ball) =>
      ball.type === BidaBallType.SOLIDS && !solidsLeft.includes(ball.id)
        ? { ...ball, isPocketed: true }
        : ball,
    );
  }

  function shoot(
    currentBalls: BidaBall[],
    pocketedIds: number[],
    firstContactBallId: number,
  ) {
    return evaluate8BallShot({
      isBreakShot: false,
      activePlayer: PlayerRole.HOST,
      assignedGroups: groups,
      currentBalls,
      stepResult: createStepResult({
        pocketedIds,
        firstContactBallId,
        cushionHitAfterContact: true,
      }),
    });
  }

  it("pocketing the last ball of the group is legal and keeps the turn", () => {
    const result = shoot(ballsWithSolidsLeft([]), [3], 3);

    expect(result.foulCode).toBeNull();
    expect(result.isBallInHand).toBe(false);
    expect(result.nextTurn).toBe(PlayerRole.HOST);
    expect(result.winner).toBeNull();
  });

  it("hitting the 8-ball first is a foul while the last group ball was still up", () => {
    const result = shoot(ballsWithSolidsLeft([]), [3], 8);

    expect(result.foulCode).toBe(BidaFoulCode.WRONG_BALL_FIRST);
    expect(result.nextTurn).toBe(PlayerRole.GUEST);
  });

  it("must hit the 8-ball first once the group was cleared before the shot", () => {
    expect(shoot(ballsWithSolidsLeft([]), [], 8).foulCode).toBeNull();
    expect(shoot(ballsWithSolidsLeft([]), [], 9).foulCode).toBe(
      BidaFoulCode.WRONG_BALL_FIRST,
    );
  });

  it("loses when the 8-ball drops on the same shot as the last group ball", () => {
    expect(shoot(ballsWithSolidsLeft([]), [3, 8], 3).winner).toBe(
      GameWinner.GUEST,
    );
    expect(shoot(ballsWithSolidsLeft([]), [3, 8], 8).winner).toBe(
      GameWinner.GUEST,
    );
  });
});

describe("Break without contact (AC-04)", () => {
  it("is a foul and gives the opponent ball in hand", () => {
    const result = evaluate8BallShot({
      isBreakShot: true,
      activePlayer: PlayerRole.HOST,
      assignedGroups: { [PlayerRole.HOST]: null, [PlayerRole.GUEST]: null },
      currentBalls: createInitialRack(),
      stepResult: createStepResult({}),
    });
    expect(result.foulCode).toBe(BidaFoulCode.NO_BALL_HIT);
    expect(result.isBallInHand).toBe(true);
    expect(result.nextTurn).toBe(PlayerRole.GUEST);
  });
});
