import { describe, it, expect } from "bun:test";
import { evaluate8BallShot } from "./bida-rules";
import { BidaBall, BidaBallType, BidaFoulCode } from "../types";
import { GameWinner, PlayerRole } from "@/shared/types";

function createMockBalls(): BidaBall[] {
  const balls: BidaBall[] = [];
  // Cue ball
  balls.push({
    id: 0,
    x: 200,
    y: 300,
    isPocketed: false,
    type: BidaBallType.CUE,
  });
  // Solids 1-7
  for (let i = 1; i <= 7; i++) {
    balls.push({
      id: i,
      x: 400 + i * 20,
      y: 300,
      isPocketed: false,
      type: BidaBallType.SOLIDS,
    });
  }
  // 8-ball
  balls.push({
    id: 8,
    x: 600,
    y: 300,
    isPocketed: false,
    type: BidaBallType.EIGHT_BALL,
  });
  // Stripes 9-15
  for (let i = 9; i <= 15; i++) {
    balls.push({
      id: i,
      x: 700 + (i - 8) * 20,
      y: 300,
      isPocketed: false,
      type: BidaBallType.STRIPES,
    });
  }
  return balls;
}

describe("Bida (8-Ball Pool) - evaluate8BallShot Unit Tests", () => {
  it("Scenario 1: Cue ball scratch -> Foul and switch turn", () => {
    const balls = createMockBalls();
    const result = evaluate8BallShot({
      isBreakShot: false,
      activePlayer: PlayerRole.HOST,
      assignedGroups: {
        [PlayerRole.HOST]: BidaBallType.SOLIDS,
        [PlayerRole.GUEST]: BidaBallType.STRIPES,
      },
      currentBalls: balls,
      stepResult: {
        pocketedIds: [0], // Cue ball scratched
        firstContactBallId: 1,
        totalCollisions: 3,
        cueBallFinalPosition: { x: 0, y: 0 },
      },
    });

    expect(result.foulCode).toBe(BidaFoulCode.CUE_BALL_POCKETED);
    expect(result.nextTurn).toBe(PlayerRole.GUEST);
    expect(result.winner).toBeNull();
  });

  it("Scenario 2: Making a valid solid ball on Open Table assigns group and retains turn", () => {
    const balls = createMockBalls();
    const result = evaluate8BallShot({
      isBreakShot: false,
      activePlayer: PlayerRole.HOST,
      assignedGroups: { [PlayerRole.HOST]: null, [PlayerRole.GUEST]: null }, // Open table
      currentBalls: balls,
      stepResult: {
        pocketedIds: [3], // Pocketed solid ball 3
        firstContactBallId: 3,
        totalCollisions: 2,
        cueBallFinalPosition: { x: 250, y: 300 },
      },
    });

    expect(result.foulCode).toBeNull();
    expect(result.assignedGroups[PlayerRole.HOST]).toBe(BidaBallType.SOLIDS);
    expect(result.assignedGroups[PlayerRole.GUEST]).toBe(BidaBallType.STRIPES);
    expect(result.nextTurn).toBe(PlayerRole.HOST); // Keeps turn
    expect(result.winner).toBeNull();
  });

  it("Scenario 3: Prematurely pocketing 8-ball when solids remain -> Immediate Loss", () => {
    const balls = createMockBalls();
    // Player X still has solids on the table
    const result = evaluate8BallShot({
      isBreakShot: false,
      activePlayer: PlayerRole.HOST,
      assignedGroups: {
        [PlayerRole.HOST]: BidaBallType.SOLIDS,
        [PlayerRole.GUEST]: BidaBallType.STRIPES,
      },
      currentBalls: balls,
      stepResult: {
        pocketedIds: [8], // 8-ball made early
        firstContactBallId: 8,
        totalCollisions: 1,
        cueBallFinalPosition: { x: 400, y: 300 },
      },
    });

    // Player X loses, Player O wins
    expect(result.winner).toBe(GameWinner.GUEST);
    expect(result.foulCode).toBe(BidaFoulCode.EIGHT_BALL_EARLY);
  });

  it("Scenario 4: Pocketing 8-ball after clearing all balls without scratch -> Victory", () => {
    const balls = createMockBalls();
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
      stepResult: {
        pocketedIds: [8], // 8-ball made legally
        firstContactBallId: 8,
        totalCollisions: 1,
        cueBallFinalPosition: { x: 400, y: 300 },
      },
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
    return createMockBalls().map((ball) =>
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
      stepResult: {
        pocketedIds,
        firstContactBallId,
        cushionHitAfterContact: true,
        hasCollisions: false,
        isStillMoving: false,
      },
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
      currentBalls: createMockBalls(),
      stepResult: {
        pocketedIds: [],
        firstContactBallId: null,
        cushionHitAfterContact: false,
        hasCollisions: true,
        isStillMoving: false,
      },
    });
    expect(result.foulCode).toBe(BidaFoulCode.NO_BALL_HIT);
    expect(result.isBallInHand).toBe(true);
    expect(result.nextTurn).toBe(PlayerRole.GUEST);
  });
});
