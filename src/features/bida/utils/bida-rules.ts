import { GameWinner, PlayerRole } from "@/shared/types";
import { BidaBall, BidaBallType } from "../types";
import {
  respotEightBall,
  respawnCueBall,
  type SimulationStepResult,
} from "./bida-simulation";

export interface ShotSettledResult {
  settledBalls: BidaBall[];
  nextTurn: PlayerRole.HOST | PlayerRole.GUEST;
  foulMessage: string | null;
  winner: GameWinner | null;
  isBallInHand?: boolean;
  assignedGroups: {
    [PlayerRole.HOST]: BidaBallType | null;
    [PlayerRole.GUEST]: BidaBallType | null;
  };
}

export function evaluate8BallShot(params: {
  isBreakShot: boolean;
  activePlayer: PlayerRole.HOST | PlayerRole.GUEST;
  assignedGroups: {
    [PlayerRole.HOST]: BidaBallType | null;
    [PlayerRole.GUEST]: BidaBallType | null;
  };
  stepResult: SimulationStepResult;
  currentBalls: BidaBall[];
}): ShotSettledResult {
  const {
    isBreakShot,
    activePlayer,
    assignedGroups,
    stepResult,
    currentBalls,
  } = params;
  const pocketedIds = stepResult.pocketedIds;
  const firstContact = stepResult.firstContactBallId;

  let settledBalls = currentBalls;
  let foulMessage: string | null = null;
  let shouldSwitchTurn = true;
  let winner: GameWinner | null = null;

  const opponentRole =
    activePlayer === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;
  const cueScratch = pocketedIds.includes(0);
  const eightBallPocketed = pocketedIds.includes(8);

  const myGroup = assignedGroups[activePlayer];
  const isTableOpen = myGroup === null;
  // Legal targets are judged from the table before the shot: currentBalls
  // already has this shot's balls down, so they are counted back in.
  const groupBallsBeforeShot = currentBalls.filter(
    (ball) =>
      ball.type === myGroup &&
      (!ball.isPocketed || pocketedIds.includes(ball.id)),
  ).length;

  // 1. Cue Ball Scratch
  if (cueScratch) {
    foulMessage = "Foul: Cue ball scratched!";
    settledBalls = respawnCueBall(settledBalls);
  }

  // 2. Break Shot Special Logic (Miniclip 8-Ball Pool)
  if (isBreakShot) {
    if (eightBallPocketed) {
      if (cueScratch) {
        // Scratch + 8-ball on break = Loss in standard competitive pool
        winner =
          activePlayer === PlayerRole.HOST ? GameWinner.GUEST : GameWinner.HOST;
        foulMessage = "Foul: Pocketed 8-ball and scratched on break!";
      } else {
        // Respot 8-ball without loss, continue if other balls were made
        settledBalls = respotEightBall(settledBalls);
        const otherPocketed = pocketedIds.filter((id) => id !== 0 && id !== 8);
        if (otherPocketed.length > 0) {
          shouldSwitchTurn = false;
        }
      }
    } else if (!cueScratch) {
      const targetBallsPocketed = pocketedIds.filter(
        (id) => id >= 1 && id <= 15 && id !== 8,
      );
      if (targetBallsPocketed.length > 0) {
        shouldSwitchTurn = false;
      }
    }

    if (!cueScratch && firstContact === null) {
      foulMessage = "Foul: Cue ball failed to hit any object ball!";
    }

    if (shouldSwitchTurn && !winner) {
      return {
        settledBalls,
        nextTurn: opponentRole,
        foulMessage,
        winner: null,
        isBallInHand: Boolean(foulMessage || cueScratch),
        assignedGroups,
      };
    }

    return {
      settledBalls,
      nextTurn: shouldSwitchTurn ? opponentRole : activePlayer,
      foulMessage,
      winner,
      isBallInHand: Boolean(foulMessage || cueScratch),
      assignedGroups,
    };
  }

  // 3. Normal Shot: Check 8-Ball Pocketed
  if (eightBallPocketed) {
    const hadGroupBallsLeft = isTableOpen || groupBallsBeforeShot > 0;

    if (!hadGroupBallsLeft && !cueScratch && firstContact === 8) {
      // Clean legitimate win!
      winner =
        activePlayer === PlayerRole.HOST ? GameWinner.HOST : GameWinner.GUEST;
    } else {
      // Illegal 8-ball potting (before clearing suit, or scratch, or wrong ball first) = Instant Loss
      winner =
        activePlayer === PlayerRole.HOST ? GameWinner.GUEST : GameWinner.HOST;
      foulMessage = cueScratch
        ? "Foul: 8-ball pocketed with cue ball scratch! Opponent wins."
        : hadGroupBallsLeft
          ? "Foul: 8-ball pocketed before clearing all object balls! Opponent wins."
          : "Foul: Illegal contact on 8-ball! Opponent wins.";
    }

    return {
      settledBalls,
      nextTurn: opponentRole,
      foulMessage,
      winner,
      assignedGroups,
    };
  }

  // 4. Contact & Cushion Foul Checks (WPA & Miniclip standard)
  if (!cueScratch) {
    if (firstContact === null) {
      foulMessage = "Foul: Cue ball failed to hit any object ball!";
      shouldSwitchTurn = true;
    } else if (!isTableOpen) {
      const firstBall = settledBalls.find((b) => b.id === firstContact);
      if (firstBall) {
        const legalType =
          groupBallsBeforeShot === 0 ? BidaBallType.EIGHT_BALL : myGroup;
        if (firstBall.type !== legalType) {
          foulMessage = `Foul: Hit opponent's ball (#${firstContact}) first!`;
          shouldSwitchTurn = true;
        }
      }
    } else if (firstContact === 8) {
      // On an open table, hitting 8-ball first is a foul
      foulMessage = "Foul: Cannot hit 8-ball first on an open table!";
      shouldSwitchTurn = true;
    }

    // Cushion after contact rule (if no ball pocketed and no rail reached)
    if (
      !foulMessage &&
      pocketedIds.length === 0 &&
      !stepResult.cushionHitAfterContact
    ) {
      foulMessage = "Foul: No ball reached a cushion after contact!";
      shouldSwitchTurn = true;
    }
  }

  // 5. Open Table Assignment & Turn Continuity
  let updatedGroups = { ...assignedGroups };
  const validTargetPockets = pocketedIds.filter(
    (id) => id >= 1 && id <= 15 && id !== 8,
  );

  if (!foulMessage && validTargetPockets.length > 0) {
    if (isTableOpen) {
      // Assign group based on first ball potted
      const firstPottedId = validTargetPockets[0];
      const assignedType =
        firstPottedId <= 7 ? BidaBallType.SOLIDS : BidaBallType.STRIPES;
      const oppositeType =
        assignedType === BidaBallType.SOLIDS
          ? BidaBallType.STRIPES
          : BidaBallType.SOLIDS;

      updatedGroups = {
        [PlayerRole.HOST]:
          activePlayer === PlayerRole.HOST ? assignedType : oppositeType,
        [PlayerRole.GUEST]:
          activePlayer === PlayerRole.GUEST ? assignedType : oppositeType,
      };
      shouldSwitchTurn = false;
    } else {
      const pocketedMyBall = validTargetPockets.some((id) => {
        const ball = settledBalls.find((b) => b.id === id);
        return ball?.type === myGroup;
      });

      if (pocketedMyBall) {
        shouldSwitchTurn = false;
      }
    }
  }

  return {
    settledBalls,
    nextTurn: shouldSwitchTurn ? opponentRole : activePlayer,
    foulMessage,
    winner,
    isBallInHand: Boolean(foulMessage || cueScratch),
    assignedGroups: updatedGroups,
  };
}
