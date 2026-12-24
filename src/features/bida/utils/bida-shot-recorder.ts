import {
  CushionSide,
  ImpactKind,
  type PocketId,
  type ShotReport,
  type TablePoint,
} from "../types/match";
import { HEAD_STRING_X, isTouchingCushion } from "./match/table-geometry";

interface RecordedBall extends TablePoint {
  id: number;
  pocketed: boolean;
}

export interface ShotRecorder {
  start: (balls: Iterable<RecordedBall>) => void;
  /** `cueX` is where the centre of the cue ball was at the moment of contact. */
  recordFirstContact: (ballId: number, cueX: number) => void;
  recordBallImpact: (
    ballId: number,
    otherBallId: number,
    speed: number,
  ) => void;
  recordCushion: (ballId: number, side: CushionSide, speed: number) => void;
  recordPocket: (ballId: number, pocket: PocketId) => void;
  endSubstep: (balls: Iterable<RecordedBall>) => void;
  endStep: () => void;
  getFirstContactBallId: () => number | null;
  hasCushionAfterContact: () => boolean;
  getReport: (balls: Iterable<RecordedBall>) => ShotReport;
}

type ShotEvents = Omit<ShotReport, "finalPositions">;

const createEvents = (): ShotEvents => ({
  firstContactBallId: null,
  crossedHeadStringBeforeContact: false,
  cushionContacts: [],
  pocketed: [],
  impacts: [],
});

/** Listens to the engine and never influences it. */
export function createShotRecorder(): ShotRecorder {
  let events = createEvents();
  let stepCount = 0;
  /** Cushions a ball has been resting on since the shot started (AC-13). */
  const restingOn = new Map<number, Set<CushionSide>>();

  const start = (balls: Iterable<RecordedBall>) => {
    events = createEvents();
    stepCount = 0;
    restingOn.clear();
    for (const ball of balls) {
      const sides = Object.values(CushionSide).filter((side) =>
        isTouchingCushion(ball, side),
      );
      if (sides.length > 0) restingOn.set(ball.id, new Set(sides));
    }
  };

  const recordFirstContact = (ballId: number, cueX: number) => {
    if (events.firstContactBallId !== null) return;
    events.firstContactBallId = ballId;
    if (cueX > HEAD_STRING_X) events.crossedHeadStringBeforeContact = true;
  };

  const recordCushion = (ballId: number, side: CushionSide, speed: number) => {
    events.cushionContacts.push({
      ballId,
      side,
      isAfterFirstContact: events.firstContactBallId !== null,
      hadSeparated: !restingOn.get(ballId)?.has(side),
    });
    events.impacts.push({
      kind: ImpactKind.CUSHION,
      ballId,
      otherBallId: null,
      speed,
      step: stepCount,
    });
  };

  const endSubstep = (balls: Iterable<RecordedBall>) => {
    for (const ball of balls) {
      if (
        ball.id === 0 &&
        events.firstContactBallId === null &&
        ball.x > HEAD_STRING_X
      ) {
        events.crossedHeadStringBeforeContact = true;
      }
      restingOn.get(ball.id)?.forEach((side, _side, sides) => {
        if (!isTouchingCushion(ball, side)) sides.delete(side);
      });
    }
  };

  return {
    start,
    recordFirstContact,
    recordBallImpact: (ballId, otherBallId, speed) => {
      events.impacts.push({
        kind: ImpactKind.BALL,
        ballId,
        otherBallId,
        speed,
        step: stepCount,
      });
    },
    recordCushion,
    recordPocket: (ballId, pocket) => {
      events.pocketed.push({ ballId, pocket });
    },
    endSubstep,
    endStep: () => {
      stepCount += 1;
    },
    getFirstContactBallId: () => events.firstContactBallId,
    hasCushionAfterContact: () =>
      events.cushionContacts.some((contact) => contact.isAfterFirstContact),
    getReport: (balls) => ({
      ...structuredClone(events),
      finalPositions: [...balls]
        .filter((ball) => !ball.pocketed)
        .map(({ id, x, y }) => ({ id, x, y })),
    }),
  };
}
