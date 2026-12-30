import {
  CushionSide,
  PocketId,
  type CushionContact,
  type MatchBall,
  type ShotReport,
} from "../../types/match";
import { createInitialRack } from "../bida-physics";

/** Hand-made tables and shot reports for the rule tests. */

export function rackWithout(...pocketedIds: number[]): MatchBall[] {
  return createInitialRack().map(({ id, x, y }) => ({
    id,
    x,
    y,
    pocketed: pocketedIds.includes(id),
  }));
}

export function moveBall(
  balls: MatchBall[],
  ballId: number,
  x: number,
  y: number,
): MatchBall[] {
  return balls.map((ball) => (ball.id === ballId ? { ...ball, x, y } : ball));
}

export function cushionHit(
  ballId: number,
  overrides: Partial<CushionContact> = {},
): CushionContact {
  return {
    ballId,
    side: CushionSide.RIGHT,
    isAfterFirstContact: true,
    hadSeparated: true,
    ...overrides,
  };
}

export interface ShotOutcome {
  firstContact: number | null;
  pocketed?: number[];
  pocket?: PocketId;
  cushions?: CushionContact[];
  hasCrossedHeadString?: boolean;
}

/** Balls that are not pocketed stay where they were. */
export function createReport(
  startBalls: MatchBall[],
  outcome: ShotOutcome,
): ShotReport {
  const pocketedIds = outcome.pocketed ?? [];
  return {
    firstContactBallId: outcome.firstContact,
    crossedHeadStringBeforeContact: outcome.hasCrossedHeadString ?? false,
    cushionContacts: outcome.cushions ?? [],
    pocketed: pocketedIds.map((ballId) => ({
      ballId,
      pocket: outcome.pocket ?? PocketId.TOP_RIGHT,
    })),
    impacts: [],
    finalPositions: startBalls
      .filter((ball) => !ball.pocketed && !pocketedIds.includes(ball.id))
      .map(({ id, x, y }) => ({ id, x, y })),
  };
}
