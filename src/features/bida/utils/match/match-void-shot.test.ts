import { describe, expect, it } from "bun:test";
import { PlayerRole } from "@/shared/types/room";
import { BidaBallType, BidaFoulCode } from "../../types";
import {
  BallInHand,
  MatchActionType,
  MatchPhase,
  MatchRejection,
  PocketId,
  type MatchState,
} from "../../types/match";
import {
  createAimingMatch,
  expectAccepted,
  playShot,
  shootOnly,
} from "./match-driver-fixtures";
import { rackWithout } from "./match-fixtures";
import { applyAction, createMatch, isClockRunning } from "./match-machine";

const { HOST, GUEST } = PlayerRole;

const voidShot = (state: MatchState, shotId = state.shotCount) =>
  applyAction(state, { type: MatchActionType.SHOT_VOIDED, shotId });

function expectVoided(rolling: MatchState): MatchState {
  return expectAccepted(rolling, {
    type: MatchActionType.SHOT_VOIDED,
    shotId: rolling.shotCount,
  });
}

describe("a shot that cannot be settled (AC-86)", () => {
  it("returns to the table, turn and phase before the shot", () => {
    const before = createAimingMatch({ turn: GUEST, turnsWithoutPocket: 4 });
    const voided = expectVoided(shootOnly(before));
    expect(voided.phase).toBe(MatchPhase.AIMING);
    expect(voided.turn).toBe(GUEST);
    expect(voided.balls).toEqual(before.balls);
    expect(voided.pendingShot).toBeNull();
    expect(voided.turnsWithoutPocket).toBe(4);
    expect(voided.lastShot).toBe(before.lastShot);
  });

  it("gives the break back with the cue ball where the breaker put it", () => {
    const before = createMatch(HOST);
    const rolling = shootOnly(before, { cueBall: { x: 150, y: 120 } });
    const voided = expectVoided(rolling);
    expect(voided.phase).toBe(MatchPhase.BREAK);
    expect(voided.ballInHand).toBe(BallInHand.BEHIND_HEAD_STRING);
    expect(voided.balls.find((ball) => ball.id === 0)).toMatchObject({
      x: 150,
      y: 120,
    });
  });

  it("keeps ball in hand after a foul", () => {
    const fouled = playShot(createAimingMatch(), { firstContact: null });
    expect(fouled.lastFoul).toBe(BidaFoulCode.NO_BALL_HIT);
    const voided = expectVoided(shootOnly(fouled));
    expect(voided.phase).toBe(MatchPhase.BALL_IN_HAND);
    expect(voided.ballInHand).toBe(BallInHand.ANYWHERE);
    expect(voided.turn).toBe(GUEST);
  });

  it("lets the player shoot again with a fresh clock and a new shot number", () => {
    const before = createAimingMatch();
    const rolling = shootOnly(before);
    const voided = expectVoided(rolling);
    expect(voided.clockId).toBeGreaterThan(rolling.clockId);
    expect(isClockRunning(voided)).toBe(true);
    const again = shootOnly(voided);
    expect(again.phase).toBe(MatchPhase.ROLLING);
    expect(again.shotCount).toBe(rolling.shotCount + 1);
  });

  it("drops the pocket call, so it is asked again", () => {
    const onEight = createAimingMatch({
      balls: rackWithout(1, 2, 3, 4, 5, 6, 7),
      groups: { [HOST]: BidaBallType.SOLIDS, [GUEST]: BidaBallType.STRIPES },
    });
    const rolling = shootOnly(onEight, { calledPocket: PocketId.TOP_LEFT });
    expect(rolling.calledPocket).toBe(PocketId.TOP_LEFT);
    expect(expectVoided(rolling).calledPocket).toBeNull();
  });

  it("is refused when no shot is rolling or the number is old", () => {
    const aiming = createAimingMatch();
    expect(voidShot(aiming)).toEqual({
      isAccepted: false,
      rejection: MatchRejection.WRONG_PHASE,
    });
    const rolling = shootOnly(aiming);
    expect(voidShot(rolling, rolling.shotCount - 1)).toEqual({
      isAccepted: false,
      rejection: MatchRejection.STALE_SHOT,
    });
  });

  it("never leaves the match in ROLLING and refuses the old report afterwards", () => {
    const rolling = shootOnly(createAimingMatch());
    const voided = expectVoided(rolling);
    expect(voided.phase).not.toBe(MatchPhase.ROLLING);
    const late = applyAction(voided, {
      type: MatchActionType.SHOT_SETTLED,
      shotId: rolling.shotCount,
      report: {
        firstContactBallId: null,
        crossedHeadStringBeforeContact: false,
        cushionContacts: [],
        pocketed: [],
        impacts: [],
        finalPositions: [],
      },
    });
    expect(late.isAccepted).toBe(false);
  });
});
