import { describe, expect, it } from "bun:test";
import { BidaFoulCode } from "../../types";
import { BallInHand, CushionSide, type MatchBall } from "../../types/match";
import { BALL_RADIUS, PLAY_AREA } from "../bida-physics";
import {
  findBreakFoul,
  findFoul,
  isLegalBreak,
  type JudgedShot,
} from "./foul-rules";
import {
  createReport,
  cushionHit,
  moveBall,
  rackWithout,
  type ShotOutcome,
} from "./match-fixtures";
import { HEAD_STRING_X } from "./table-geometry";

const RACK = rackWithout();
const SOLIDS = [1, 2, 3, 4, 5, 6, 7];

function judge(
  outcome: ShotOutcome,
  overrides: Partial<JudgedShot> = {},
  startBalls: MatchBall[] = RACK,
) {
  return findFoul({
    startBalls,
    report: createReport(startBalls, outcome),
    ballInHand: BallInHand.NONE,
    legalFirstTargets: SOLIDS,
    ...overrides,
  });
}

describe("fouls", () => {
  it("AC-12: a legal contact followed by a pocket or a cushion is no foul", () => {
    expect(judge({ firstContact: 1, pocketed: [1] })).toBeNull();
    expect(judge({ firstContact: 1, cushions: [cushionHit(1)] })).toBeNull();
    expect(judge({ firstContact: 1, cushions: [cushionHit(0)] })).toBeNull();
  });

  it("AC-12: each foul has its own code", () => {
    expect(judge({ firstContact: 1, pocketed: [0] })).toBe(
      BidaFoulCode.CUE_BALL_POCKETED,
    );
    expect(judge({ firstContact: null, cushions: [cushionHit(0)] })).toBe(
      BidaFoulCode.NO_BALL_HIT,
    );
    expect(judge({ firstContact: 9, cushions: [cushionHit(9)] })).toBe(
      BidaFoulCode.WRONG_BALL_FIRST,
    );
    expect(judge({ firstContact: 1 })).toBe(BidaFoulCode.NO_CUSHION);
  });

  it("AC-12: a cushion before the contact does not count", () => {
    const early = cushionHit(0, { isAfterFirstContact: false });
    expect(judge({ firstContact: 1, cushions: [early] })).toBe(
      BidaFoulCode.NO_CUSHION,
    );
  });

  it("AC-18: only the first foul in the fixed order is reported", () => {
    const behind = moveBall(moveBall(RACK, 9, 150, 200), 1, 150, 300);
    const restricted = { ballInHand: BallInHand.BEHIND_HEAD_STRING };
    expect(judge({ firstContact: null, pocketed: [0] })).toBe(
      BidaFoulCode.CUE_BALL_POCKETED,
    );
    expect(judge({ firstContact: 9, pocketed: [0] })).toBe(
      BidaFoulCode.CUE_BALL_POCKETED,
    );
    expect(judge({ firstContact: null })).toBe(BidaFoulCode.NO_BALL_HIT);
    expect(judge({ firstContact: 9 }, restricted, behind)).toBe(
      BidaFoulCode.WRONG_BALL_FIRST,
    );
    expect(judge({ firstContact: 1 }, restricted, behind)).toBe(
      BidaFoulCode.BEHIND_HEAD_STRING,
    );
  });
});

describe("balls resting on a cushion", () => {
  const frozen = moveBall(RACK, 1, 500, PLAY_AREA.top + BALL_RADIUS);
  const pushed = cushionHit(1, { side: CushionSide.TOP, hadSeparated: false });

  it("AC-13: pushing a ball into its own cushion is not enough", () => {
    expect(judge({ firstContact: 1, cushions: [pushed] }, {}, frozen)).toBe(
      BidaFoulCode.NO_CUSHION,
    );
  });

  it("AC-13: leaving and returning, or another cushion or ball, is enough", () => {
    const accepted = [
      { ...pushed, hadSeparated: true },
      { ...pushed, side: CushionSide.RIGHT },
      cushionHit(2, { side: CushionSide.TOP }),
      cushionHit(0, { side: CushionSide.TOP }),
    ];
    for (const contact of accepted) {
      const outcome = { firstContact: 1, cushions: [pushed, contact] };
      expect(judge(outcome, {}, frozen)).toBeNull();
    }
  });
});

describe("cue ball restricted to behind the head string", () => {
  const restricted = { ballInHand: BallInHand.BEHIND_HEAD_STRING };
  const hitOne = { firstContact: 1, cushions: [cushionHit(1)] };

  it("AC-16: the first ball hit must be beyond the head string", () => {
    const onLine = moveBall(RACK, 1, HEAD_STRING_X, 100);
    const beyond = moveBall(RACK, 1, HEAD_STRING_X + 0.01, 100);
    expect(judge(hitOne, restricted, onLine)).toBe(
      BidaFoulCode.BEHIND_HEAD_STRING,
    );
    expect(judge(hitOne, restricted, beyond)).toBeNull();
  });

  it("AC-16: allowed when the cue ball crosses the line first", () => {
    const behind = moveBall(RACK, 1, 150, 100);
    const crossed = { ...hitOne, hasCrossedHeadString: true };
    expect(judge(crossed, restricted, behind)).toBeNull();
  });

  it("AC-16: does not apply without the restriction", () => {
    const behind = moveBall(RACK, 1, 150, 100);
    expect(
      judge(hitOne, { ballInHand: BallInHand.ANYWHERE }, behind),
    ).toBeNull();
    expect(judge(hitOne, {}, behind)).toBeNull();
  });
});

describe("break", () => {
  const isLegal = (outcome: ShotOutcome) =>
    isLegalBreak(RACK, createReport(RACK, outcome));

  it("AC-02: four different object balls at a cushion make it legal", () => {
    const four = [1, 7, 15, 9].map((ballId) => cushionHit(ballId));
    expect(isLegal({ firstContact: 1, cushions: four })).toBe(true);
    expect(isLegal({ firstContact: 1, cushions: four.slice(1) })).toBe(false);
  });

  it("AC-02: the cue ball and repeated contacts are not counted", () => {
    const cushions = [1, 1, 7, 15, 0].map((ballId) => cushionHit(ballId));
    expect(isLegal({ firstContact: 1, cushions })).toBe(false);
  });

  it("AC-02: one pocketed object ball makes it legal", () => {
    expect(isLegal({ firstContact: 1, pocketed: [9] })).toBe(true);
  });

  it("AC-03: a break that is too weak is not a foul", () => {
    expect(findBreakFoul(createReport(RACK, { firstContact: 1 }))).toBeNull();
  });

  it("AC-04: missing the rack or pocketing the cue ball is a foul", () => {
    expect(findBreakFoul(createReport(RACK, { firstContact: null }))).toBe(
      BidaFoulCode.NO_BALL_HIT,
    );
    const scratch = createReport(RACK, { firstContact: 1, pocketed: [9, 0] });
    expect(findBreakFoul(scratch)).toBe(BidaFoulCode.CUE_BALL_POCKETED);
  });
});
