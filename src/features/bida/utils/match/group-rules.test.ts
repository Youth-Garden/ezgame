import { describe, expect, it } from "bun:test";
import { BidaBallType } from "../../types";
import { MatchEndReason, PocketId } from "../../types/match";
import {
  getLegalTargets,
  getPocketedGroups,
  isOnEightBall,
  judgeEightBall,
  type EightBallShot,
} from "./group-rules";
import { createReport, rackWithout } from "./match-fixtures";

const SOLIDS = [1, 2, 3, 4, 5, 6, 7];
const STRIPES = [9, 10, 11, 12, 13, 14, 15];

describe("legal targets", () => {
  it("AC-09: an open table allows everything except the 8-ball", () => {
    expect(getLegalTargets(rackWithout(3), null).sort()).toEqual(
      [...SOLIDS, ...STRIPES].filter((ballId) => ballId !== 3).sort(),
    );
  });

  it("AC-11: the 8-ball becomes the target once the group is cleared", () => {
    const oneLeft = rackWithout(1, 2, 3, 4, 5, 6);
    expect(getLegalTargets(oneLeft, BidaBallType.SOLIDS)).toEqual([7]);
    expect(isOnEightBall(oneLeft, BidaBallType.SOLIDS)).toBe(false);
    const cleared = rackWithout(...SOLIDS);
    expect(getLegalTargets(cleared, BidaBallType.SOLIDS)).toEqual([8]);
    expect(getLegalTargets(cleared, BidaBallType.STRIPES).sort()).toEqual(
      [...STRIPES].sort(),
    );
  });

  it("AC-08: lists the pocketed groups in the order they fell", () => {
    const report = createReport(rackWithout(), {
      firstContact: 9,
      pocketed: [8, 9, 1, 10, 0],
    });
    expect(getPocketedGroups(report)).toEqual([
      BidaBallType.STRIPES,
      BidaBallType.SOLIDS,
    ]);
  });
});

describe("8-ball", () => {
  const cleared = rackWithout(...SOLIDS);
  const judge = (overrides: Partial<EightBallShot> = {}) =>
    judgeEightBall({
      startBalls: cleared,
      report: createReport(cleared, {
        firstContact: 8,
        pocketed: [8],
        pocket: PocketId.BOTTOM_LEFT,
      }),
      group: BidaBallType.SOLIDS,
      hasFoul: false,
      calledPocket: PocketId.BOTTOM_LEFT,
      ...overrides,
    });

  it("AC-19: wins in the called pocket after the group was cleared", () => {
    expect(judge()).toBe(MatchEndReason.EIGHT_BALL_POCKETED);
  });

  it("AC-20: loses in the wrong pocket or with a foul", () => {
    expect(judge({ calledPocket: PocketId.TOP_LEFT })).toBe(
      MatchEndReason.EIGHT_BALL_WRONG_POCKET,
    );
    expect(judge({ hasFoul: true })).toBe(MatchEndReason.EIGHT_BALL_WITH_FOUL);
  });

  it("AC-20: loses when early, also together with the last group ball", () => {
    const oneLeft = rackWithout(1, 2, 3, 4, 5, 6);
    const report = createReport(oneLeft, { firstContact: 7, pocketed: [7, 8] });
    expect(judge({ startBalls: oneLeft, report })).toBe(
      MatchEndReason.EIGHT_BALL_EARLY,
    );
    expect(judge({ group: null })).toBe(MatchEndReason.EIGHT_BALL_EARLY);
  });

  it("AC-21: any pocket wins when the call is turned off", () => {
    expect(judge({ calledPocket: null })).toBe(
      MatchEndReason.EIGHT_BALL_POCKETED,
    );
  });

  it("AC-19: nothing is decided while the 8-ball stays up", () => {
    const report = createReport(cleared, { firstContact: 8 });
    expect(judge({ report })).toBeNull();
  });
});
