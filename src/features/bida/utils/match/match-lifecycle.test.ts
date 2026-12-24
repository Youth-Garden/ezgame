import { describe, expect, it } from "bun:test";
import { PlayerRole } from "@/shared/types/room";
import { BidaBallType, BidaFoulCode } from "../../types";
import {
  BallInHand,
  BreakChoice,
  MatchActionType,
  MatchEndReason,
  MatchPhase,
  MatchRejection,
  PocketId,
  type MatchAction,
  type MatchState,
  type TablePoint,
} from "../../types/match";
import {
  createAimingMatch,
  expectAccepted,
  expireClock,
  playShot,
  shootOnly,
} from "./match-driver-fixtures";
import { createReport, cushionHit, rackWithout } from "./match-fixtures";
import { applyAction, createMatch, isClockRunning } from "./match-machine";

const { HOST, GUEST } = PlayerRole;
const MISS = { firstContact: 1, cushions: [cushionHit(1)] };

function deepFreeze<Value>(value: Value): Value {
  if (typeof value === "object" && value !== null) {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

const shootAction = (
  overrides: Partial<Extract<MatchAction, { type: MatchActionType.SHOOT }>>,
): MatchAction => ({
  type: MatchActionType.SHOOT,
  seat: HOST,
  angle: 0,
  power: 50,
  spinX: 0,
  spinY: 0,
  ...overrides,
});

/** Also proves that a rejected action leaves the state untouched. */
function rejectionOf(state: MatchState, action: MatchAction) {
  const before = JSON.stringify(state);
  const update = applyAction(deepFreeze(structuredClone(state)), action);
  expect(JSON.stringify(state)).toBe(before);
  return update.isAccepted ? null : update.rejection;
}

describe("ball in hand", () => {
  const inHand = createAimingMatch({
    phase: MatchPhase.BALL_IN_HAND,
    ballInHand: BallInHand.ANYWHERE,
  });
  const place = (state: MatchState, position: TablePoint) =>
    expectAccepted(state, {
      type: MatchActionType.PLACE_CUE_BALL,
      seat: HOST,
      position,
    });

  it("AC-15: the cue ball can be moved again until the shot", () => {
    const first = place(inHand, { x: 300, y: 100 });
    const second = place(first, { x: 400, y: 300 });
    expect(second.balls[0]).toMatchObject({ x: 400, y: 300 });
    expect(second.phase).toBe(MatchPhase.BALL_IN_HAND);
    expect(second.clockId).toBe(inHand.clockId);
    const rolling = shootOnly(second, { cueBall: { x: 410, y: 310 } });
    expect(rolling.pendingShot?.startBalls[0]).toMatchObject({
      x: 410,
      y: 310,
    });
  });

  it("AC-15: an illegal place or shot is rejected, never a foul", () => {
    const restricted = createMatch(HOST);
    const onBall = { x: inHand.balls[1].x + 5, y: inHand.balls[1].y };
    const cases: Array<[MatchState, TablePoint, MatchRejection]> = [
      [inHand, onBall, MatchRejection.CUE_BALL_OVERLAPS],
      [inHand, { x: 10, y: 10 }, MatchRejection.CUE_BALL_OUT_OF_TABLE],
      [
        restricted,
        { x: 300, y: 100 },
        MatchRejection.CUE_BALL_BEYOND_HEAD_STRING,
      ],
    ];
    for (const [state, position, rejection] of cases) {
      expect(rejectionOf(state, shootAction({ cueBall: position }))).toBe(
        rejection,
      );
      expect(
        rejectionOf(state, {
          type: MatchActionType.PLACE_CUE_BALL,
          seat: HOST,
          position,
        }),
      ).toBe(rejection);
    }
  });

  it("AC-15: the cue ball cannot be moved when it is not in hand", () => {
    expect(
      rejectionOf(
        createAimingMatch(),
        shootAction({ cueBall: { x: 300, y: 100 } }),
      ),
    ).toBe(MatchRejection.CUE_BALL_NOT_IN_HAND);
  });
});

describe("clock", () => {
  it("AC-14: running out of time gives ball in hand anywhere", () => {
    const match = expireClock(createAimingMatch());
    expect(match).toMatchObject({
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.ANYWHERE,
      turn: GUEST,
      lastFoul: BidaFoulCode.SHOT_CLOCK,
    });
  });

  it("AC-14: running out of time before the break passes the break", () => {
    expect(expireClock(createMatch(HOST))).toMatchObject({
      phase: MatchPhase.BREAK,
      ballInHand: BallInHand.BEHIND_HEAD_STRING,
      turn: GUEST,
      breaker: GUEST,
      lastFoul: BidaFoulCode.SHOT_CLOCK,
    });
  });

  it("AC-85: the group choice falls back to the first ball pocketed", () => {
    const choosing = playShot(createAimingMatch(), {
      firstContact: 1,
      pocketed: [9, 1],
    });
    const match = expireClock(choosing);
    expect(match.groups[HOST]).toBe(BidaBallType.STRIPES);
    expect(match).toMatchObject({
      phase: MatchPhase.AIMING,
      turn: HOST,
      lastFoul: null,
    });
    expect(match.clockId).not.toBe(choosing.clockId);
  });

  it("AC-85: the break decision falls back to playing on", () => {
    const deciding = playShot(createMatch(HOST), { firstContact: 1 });
    const match = expireClock(deciding);
    expect(match).toMatchObject({
      phase: MatchPhase.AIMING,
      turn: GUEST,
      lastFoul: null,
    });
    expect(match.clockId).not.toBe(deciding.clockId);
  });

  it("ignores a clock that is old, stopped or turned off", () => {
    const match = createAimingMatch();
    const expired = (state: MatchState, clockId: number) =>
      rejectionOf(state, { type: MatchActionType.TIME_EXPIRED, clockId });
    expect(expired(match, match.clockId - 1)).toBe(MatchRejection.STALE_CLOCK);
    const rolling = shootOnly(match);
    expect(isClockRunning(rolling)).toBe(false);
    expect(expired(rolling, rolling.clockId)).toBe(MatchRejection.WRONG_PHASE);
    const off = {
      ...match,
      options: { shotClockSeconds: null, callEightPocket: true },
    };
    expect(expired(off, off.clockId)).toBe(MatchRejection.WRONG_PHASE);
  });
});

describe("turns without progress", () => {
  const missTimes = (state: MatchState, count: number) =>
    Array.from({ length: count }).reduce<MatchState>(
      (current) => playShot(current, MISS),
      state,
    );

  it("AC-22: the rack is replayed after 20 dry turns, same breaker", () => {
    const nineteen = missTimes(createAimingMatch({ breaker: GUEST }), 19);
    expect(nineteen).toMatchObject({
      phase: MatchPhase.AIMING,
      turnsWithoutPocket: 19,
    });
    expect(playShot(nineteen, MISS)).toMatchObject({
      phase: MatchPhase.BREAK,
      turn: GUEST,
      breaker: GUEST,
      turnsWithoutPocket: 0,
      replayCount: 1,
    });
  });

  it("AC-22: it is a draw when it happens again after three replays", () => {
    let match = createMatch(HOST);
    for (let replay = 1; replay <= 3; replay += 1) {
      match = missTimes({ ...match, phase: MatchPhase.AIMING }, 20);
      expect(match).toMatchObject({
        phase: MatchPhase.BREAK,
        replayCount: replay,
      });
    }
    match = missTimes({ ...match, phase: MatchPhase.AIMING }, 20);
    expect(match).toMatchObject({
      phase: MatchPhase.GAME_OVER,
      result: { winner: null, reason: MatchEndReason.NO_PROGRESS },
    });
  });

  it("AC-22: a turn ended by the clock counts", () => {
    const match = createAimingMatch({ turnsWithoutPocket: 19 });
    expect(expireClock(match)).toMatchObject({
      phase: MatchPhase.BREAK,
      replayCount: 1,
    });
  });

  it("AC-22: a ball that stays down resets the count, even on a foul", () => {
    const match = createAimingMatch({ turnsWithoutPocket: 19 });
    expect(
      playShot(match, { firstContact: 1, pocketed: [1, 0] }),
    ).toMatchObject({ phase: MatchPhase.BALL_IN_HAND, turnsWithoutPocket: 0 });
  });

  it("AC-22: a visit with several shots is one turn", () => {
    const potted = playShot(createAimingMatch({ turnsWithoutPocket: 5 }), {
      firstContact: 1,
      pocketed: [1],
    });
    const missed = playShot(potted, {
      firstContact: 2,
      cushions: [cushionHit(2)],
    });
    expect(missed).toMatchObject({ turn: GUEST, turnsWithoutPocket: 0 });
    const guestMiss = { firstContact: 9, cushions: [cushionHit(9)] };
    expect(playShot(missed, guestMiss).turnsWithoutPocket).toBe(1);
  });

  it("AC-22: an 8-ball respotted after the break does not reset the count", () => {
    const match = playShot(createMatch(HOST), {
      firstContact: 1,
      pocketed: [8, 0],
    });
    expect(match).toMatchObject({ turn: GUEST, turnsWithoutPocket: 1 });
  });

  it("AC-22: a re-rack resets the count", () => {
    const deciding = playShot(createMatch(HOST), { firstContact: 1 });
    expect(deciding.turnsWithoutPocket).toBe(1);
    const reracked = expectAccepted(deciding, {
      type: MatchActionType.BREAK_DECISION,
      seat: GUEST,
      choice: BreakChoice.RERACK,
    });
    expect(reracked.turnsWithoutPocket).toBe(0);
  });
});

describe("end and rematch", () => {
  const surrendered = expectAccepted(createMatch(HOST), {
    type: MatchActionType.SURRENDER,
    seat: HOST,
  });
  const request = (seat: typeof HOST | typeof GUEST): MatchAction => ({
    type: MatchActionType.REMATCH_REQUEST,
    seat,
  });

  it("AC-23: surrender ends the match, also on the opponent's turn", () => {
    expect(surrendered).toMatchObject({
      phase: MatchPhase.GAME_OVER,
      result: { winner: GUEST, reason: MatchEndReason.SURRENDER },
    });
    const rolling = shootOnly(createMatch(HOST));
    const match = expectAccepted(rolling, {
      type: MatchActionType.SURRENDER,
      seat: GUEST,
    });
    expect(match.result?.winner).toBe(HOST);
    expect(match.pendingShot).toBeNull();
  });

  it("AC-23: an absent opponent loses", () => {
    const match = expectAccepted(createMatch(HOST), {
      type: MatchActionType.CLAIM_ABANDONED,
      seat: GUEST,
    });
    expect(match.result).toEqual({
      winner: GUEST,
      reason: MatchEndReason.ABANDONED,
    });
  });

  it("AC-23: every further action is rejected and the result stays", () => {
    const actions: MatchAction[] = [
      shootAction({}),
      {
        type: MatchActionType.PLACE_CUE_BALL,
        seat: HOST,
        position: { x: 100, y: 100 },
      },
      {
        type: MatchActionType.SHOT_SETTLED,
        shotId: 1,
        report: createReport(rackWithout(), { firstContact: 1 }),
      },
      {
        type: MatchActionType.CHOOSE_GROUP,
        seat: HOST,
        group: BidaBallType.SOLIDS,
      },
      {
        type: MatchActionType.BREAK_DECISION,
        seat: HOST,
        choice: BreakChoice.PLAY_ON,
      },
      { type: MatchActionType.TIME_EXPIRED, clockId: surrendered.clockId },
      { type: MatchActionType.SURRENDER, seat: GUEST },
      { type: MatchActionType.CLAIM_ABANDONED, seat: HOST },
    ];
    for (const action of actions) {
      expect(rejectionOf(surrendered, action)).toBe(MatchRejection.MATCH_OVER);
    }
  });

  it("AC-23: the other player breaks, whoever asked for the rematch", () => {
    const answers = ([HOST, GUEST] as const).map((seat) => {
      const asked = expectAccepted(surrendered, request(seat));
      return expectAccepted(asked, {
        type: MatchActionType.REMATCH_ACCEPT,
        seat: seat === HOST ? GUEST : HOST,
      });
    });
    expect(answers[0]).toEqual(answers[1]);
    expect(answers[0]).toMatchObject({
      phase: MatchPhase.BREAK,
      breaker: GUEST,
      turn: GUEST,
      result: null,
      rematchRequestedBy: null,
      replayCount: 0,
    });
    expect(answers[0].clockId).toBeGreaterThan(surrendered.clockId);
  });

  it("AC-23: a rematch needs both players", () => {
    expect(rejectionOf(createMatch(HOST), request(HOST))).toBe(
      MatchRejection.WRONG_PHASE,
    );
    const accept: MatchAction = {
      type: MatchActionType.REMATCH_ACCEPT,
      seat: HOST,
    };
    expect(rejectionOf(surrendered, accept)).toBe(
      MatchRejection.REMATCH_NOT_REQUESTED,
    );
    const asked = expectAccepted(surrendered, request(HOST));
    expect(rejectionOf(asked, accept)).toBe(
      MatchRejection.REMATCH_NOT_REQUESTED,
    );
    expect(rejectionOf(asked, request(HOST))).toBe(
      MatchRejection.REMATCH_ALREADY_REQUESTED,
    );
    expect(expectAccepted(asked, request(GUEST)).phase).toBe(MatchPhase.BREAK);
  });
});

describe("guards", () => {
  it("AC-21: a shot on the 8-ball needs a called pocket", () => {
    const onEight = createAimingMatch({
      groups: {
        [HOST]: BidaBallType.SOLIDS,
        [GUEST]: BidaBallType.STRIPES,
      },
      balls: rackWithout(1, 2, 3, 4, 5, 6, 7),
    });
    expect(rejectionOf(onEight, shootAction({}))).toBe(
      MatchRejection.POCKET_NOT_CALLED,
    );
    expect(
      rejectionOf(onEight, shootAction({ calledPocket: PocketId.TOP_LEFT })),
    ).toBeNull();
  });

  it("rejects the wrong seat, the wrong phase and broken shot values", () => {
    const match = createAimingMatch();
    expect(rejectionOf(match, shootAction({ seat: GUEST }))).toBe(
      MatchRejection.NOT_YOUR_TURN,
    );
    expect(rejectionOf(shootOnly(match), shootAction({}))).toBe(
      MatchRejection.WRONG_PHASE,
    );
    const broken = [
      { power: 0 },
      { power: 100.1 },
      { power: Number.NaN },
      { angle: Infinity },
      { spinX: 0.8, spinY: 0.8 },
      { spinX: Number.NaN },
    ];
    for (const values of broken) {
      expect(rejectionOf(match, shootAction(values))).toBe(
        MatchRejection.INVALID_SHOT,
      );
    }
  });

  it("normalises the angle and keeps one that is already in range", () => {
    const angleOf = (angle: number) =>
      expectAccepted(createAimingMatch(), shootAction({ angle })).pendingShot
        ?.input.angle;
    expect(angleOf(1.2345)).toBe(1.2345);
    expect(angleOf(-Math.PI)).toBeCloseTo(Math.PI);
    expect(angleOf(7 * Math.PI + 0.5)).toBeCloseTo(0.5 - Math.PI);
  });

  it("settles a shot once and only with a complete report", () => {
    const rolling = shootOnly(createAimingMatch());
    const report = createReport(rolling.balls, MISS);
    const settle = (shotId: number, shotReport = report): MatchAction => ({
      type: MatchActionType.SHOT_SETTLED,
      shotId,
      report: shotReport,
    });
    expect(rejectionOf(rolling, settle(rolling.shotCount + 1))).toBe(
      MatchRejection.STALE_SHOT,
    );
    const missingBall = {
      ...report,
      finalPositions: report.finalPositions.slice(1),
    };
    expect(rejectionOf(rolling, settle(rolling.shotCount, missingBall))).toBe(
      MatchRejection.INVALID_REPORT,
    );
    const settled = expectAccepted(rolling, settle(rolling.shotCount));
    expect(rejectionOf(settled, settle(rolling.shotCount))).toBe(
      MatchRejection.WRONG_PHASE,
    );
  });

  it("is pure: frozen input, equal results and a clean JSON round trip", () => {
    const outcome = { firstContact: 1, pocketed: [9, 0] };
    const first = playShot(deepFreeze(createMatch(HOST)), outcome);
    const second = playShot(createMatch(HOST), outcome);
    expect(first).toEqual(second);
    expect(JSON.parse(JSON.stringify(first))).toEqual(first);
  });
});
