import { describe, expect, it } from "bun:test";
import { PlayerRole } from "@/shared/types/room";
import { BidaBallType, BidaFoulCode } from "../../types";
import {
  BallInHand,
  BreakChoice,
  MatchActionType,
  MatchEndReason,
  MatchPhase,
  PocketId,
} from "../../types/match";
import {
  createAimingMatch,
  expectAccepted,
  playShot,
} from "./match-driver-fixtures";
import { cushionHit, moveBall, rackWithout } from "./match-fixtures";
import { createMatch, DEFAULT_MATCH_OPTIONS } from "./match-machine";
import { FOOT_SPOT, HEAD_STRING_X } from "./table-geometry";

const { HOST, GUEST } = PlayerRole;
const { SOLIDS, STRIPES } = BidaBallType;
const ALL_SOLIDS = [1, 2, 3, 4, 5, 6, 7];
const FOUR_CUSHIONS = [1, 7, 9, 15].map((ballId) => cushionHit(ballId));
const HOST_SOLIDS = { [HOST]: SOLIDS, [GUEST]: STRIPES } as const;
const ballOf = (state: ReturnType<typeof createMatch>, ballId: number) =>
  state.balls.find((ball) => ball.id === ballId)!;

describe("break", () => {
  it("AC-01: starts with a legal rack and the cue ball behind the head string", () => {
    const match = createMatch(HOST);
    expect(match).toMatchObject({
      phase: MatchPhase.BREAK,
      ballInHand: BallInHand.BEHIND_HEAD_STRING,
      turn: HOST,
      breaker: HOST,
    });
    expect(match.balls).toHaveLength(16);
    expect(match.balls.some((ball) => ball.pocketed)).toBe(false);

    const objectBalls = match.balls.filter((ball) => ball.id !== 0);
    const rearX = Math.max(...objectBalls.map((ball) => ball.x));
    const rear = objectBalls
      .filter((ball) => ball.x === rearX)
      .sort((first, second) => first.y - second.y);
    const corners = [rear[0].id, rear[rear.length - 1].id];
    expect(corners.filter((ballId) => ballId < 8)).toHaveLength(1);
    expect(corners.filter((ballId) => ballId > 8)).toHaveLength(1);
    const rowX = [...new Set(objectBalls.map((ball) => ball.x))].sort(
      (first, second) => first - second,
    );
    expect(ballOf(match, 8).x).toBe(rowX[2]);
    expect(ballOf(match, 8).y).toBeCloseTo(FOOT_SPOT.y);

    const placed = expectAccepted(match, {
      type: MatchActionType.PLACE_CUE_BALL,
      seat: HOST,
      position: { x: 120, y: 90 },
    });
    expect(ballOf(placed, 0)).toMatchObject({ x: 120, y: 90 });
  });

  it("AC-02: the breaker continues only after pocketing without a foul", () => {
    const match = createMatch(HOST);
    expect(playShot(match, { firstContact: 1, pocketed: [9] })).toMatchObject({
      phase: MatchPhase.AIMING,
      turn: HOST,
      lastFoul: null,
    });
    expect(
      playShot(match, { firstContact: 1, cushions: FOUR_CUSHIONS }),
    ).toMatchObject({ phase: MatchPhase.AIMING, turn: GUEST, lastFoul: null });
  });

  it("AC-03: after a weak break the opponent plays on or re-racks", () => {
    const weak = playShot(createMatch(HOST), {
      firstContact: 1,
      cushions: FOUR_CUSHIONS.slice(1),
    });
    expect(weak).toMatchObject({
      phase: MatchPhase.BREAK_DECISION,
      turn: GUEST,
      lastFoul: null,
    });
    const decide = (choice: BreakChoice) =>
      expectAccepted(weak, {
        type: MatchActionType.BREAK_DECISION,
        seat: GUEST,
        choice,
      });
    const playedOn = decide(BreakChoice.PLAY_ON);
    expect(playedOn).toMatchObject({ phase: MatchPhase.AIMING, turn: GUEST });
    expect(playedOn.balls).toEqual(weak.balls);
    expect(decide(BreakChoice.RERACK)).toMatchObject({
      phase: MatchPhase.BREAK,
      turn: GUEST,
      breaker: GUEST,
      ballInHand: BallInHand.BEHIND_HEAD_STRING,
    });
  });

  it("AC-04: a foul keeps balls down and restricts the opponent", () => {
    const scratch = playShot(createMatch(HOST), {
      firstContact: 1,
      pocketed: [3, 0],
    });
    expect(scratch).toMatchObject({
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.BEHIND_HEAD_STRING,
      turn: GUEST,
      lastFoul: BidaFoulCode.CUE_BALL_POCKETED,
    });
    expect(ballOf(scratch, 3).pocketed).toBe(true);
    expect(ballOf(scratch, 0).pocketed).toBe(false);
    expect(ballOf(scratch, 0).x).toBeLessThanOrEqual(HEAD_STRING_X);
    expect(playShot(createMatch(HOST), { firstContact: null })).toMatchObject({
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.BEHIND_HEAD_STRING,
      lastFoul: BidaFoulCode.NO_BALL_HIT,
    });
  });

  it("AC-05: the 8-ball is respotted and the breaker continues", () => {
    const match = playShot(createMatch(HOST), {
      firstContact: 1,
      pocketed: [8],
    });
    expect(match).toMatchObject({
      phase: MatchPhase.AIMING,
      turn: HOST,
      result: null,
    });
    const eightBall = ballOf(match, 8);
    expect(eightBall.pocketed).toBe(false);
    expect(eightBall.y).toBe(FOOT_SPOT.y);
    const nearest = Math.min(
      ...match.balls
        .filter((ball) => ball.id !== 8)
        .map((ball) => Math.hypot(ball.x - eightBall.x, ball.y - eightBall.y)),
    );
    expect(nearest).toBeGreaterThanOrEqual(27);
  });

  it("AC-05: with a foul the 8-ball comes back and nobody loses", () => {
    const match = playShot(createMatch(HOST), {
      firstContact: 1,
      pocketed: [8, 0],
    });
    expect(match).toMatchObject({
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.BEHIND_HEAD_STRING,
      turn: GUEST,
      result: null,
    });
    expect(ballOf(match, 8).pocketed).toBe(false);
  });

  it("AC-06: the table is open after the break whatever was pocketed", () => {
    const match = playShot(createMatch(HOST), {
      firstContact: 1,
      pocketed: [1, 2, 3],
    });
    expect(match.groups).toEqual({ [HOST]: null, [GUEST]: null });
    expect(match.phase).toBe(MatchPhase.AIMING);
  });
});

describe("groups and turns", () => {
  it("AC-07: pocketing one group on an open table assigns both groups", () => {
    const match = playShot(createAimingMatch(), {
      firstContact: 9,
      pocketed: [9, 10],
    });
    expect(match.groups).toEqual({ [HOST]: STRIPES, [GUEST]: SOLIDS });
    expect(match).toMatchObject({ turn: HOST, phase: MatchPhase.AIMING });
  });

  it("AC-07: a foul does not assign a group", () => {
    const match = playShot(createAimingMatch(), {
      firstContact: 9,
      pocketed: [9, 0],
    });
    expect(match.groups).toEqual({ [HOST]: null, [GUEST]: null });
    expect(ballOf(match, 9).pocketed).toBe(true);
  });

  it("AC-08: the shooter chooses when both groups were pocketed", () => {
    const choosing = playShot(createAimingMatch(), {
      firstContact: 9,
      pocketed: [9, 1],
    });
    expect(choosing).toMatchObject({
      phase: MatchPhase.CHOOSING_GROUP,
      turn: HOST,
    });
    const chosen = expectAccepted(choosing, {
      type: MatchActionType.CHOOSE_GROUP,
      seat: HOST,
      group: SOLIDS,
    });
    expect(chosen.groups).toEqual(HOST_SOLIDS);
    expect(chosen).toMatchObject({ phase: MatchPhase.AIMING, turn: HOST });
  });

  it("AC-09: on an open table only the 8-ball may not be hit first", () => {
    const match = createAimingMatch();
    const hit = (ballId: number) =>
      playShot(match, {
        firstContact: ballId,
        cushions: [cushionHit(ballId)],
      }).lastFoul;
    expect(hit(1)).toBeNull();
    expect(hit(15)).toBeNull();
    expect(hit(8)).toBe(BidaFoulCode.WRONG_BALL_FIRST);
  });

  it("AC-10: an own ball keeps the turn, only opponent balls end it", () => {
    const match = createAimingMatch({ groups: HOST_SOLIDS });
    expect(
      playShot(match, { firstContact: 1, pocketed: [9, 1] }),
    ).toMatchObject({ turn: HOST, phase: MatchPhase.AIMING });
    const wrong = playShot(match, { firstContact: 1, pocketed: [9] });
    expect(wrong).toMatchObject({
      turn: GUEST,
      phase: MatchPhase.AIMING,
      lastFoul: null,
    });
    expect(ballOf(wrong, 9).pocketed).toBe(true);
  });

  it("AC-11: the last group ball is legal and leads to the 8-ball", () => {
    const match = createAimingMatch({
      groups: HOST_SOLIDS,
      balls: rackWithout(1, 2, 3, 4, 5, 6),
    });
    expect(playShot(match, { firstContact: 7, pocketed: [7] })).toMatchObject({
      turn: HOST,
      phase: MatchPhase.AIMING,
      lastFoul: null,
    });
  });

  it("AC-14: a foul after the break gives ball in hand anywhere", () => {
    const match = playShot(createAimingMatch(), {
      firstContact: 1,
      pocketed: [0],
    });
    expect(match).toMatchObject({
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.ANYWHERE,
      turn: GUEST,
    });
  });

  it("AC-16: the restriction after a break foul reaches the next shot", () => {
    const scratch = playShot(createMatch(HOST), {
      firstContact: 1,
      pocketed: [0],
    });
    const behind = { ...scratch, balls: moveBall(scratch.balls, 1, 100, 100) };
    const shot = { firstContact: 1, cushions: [cushionHit(1)] };
    expect(playShot(behind, shot).lastFoul).toBe(
      BidaFoulCode.BEHIND_HEAD_STRING,
    );
    expect(
      playShot(behind, { ...shot, hasCrossedHeadString: true }).lastFoul,
    ).toBeNull();
  });
});

describe("8-ball endings", () => {
  const onEight = createAimingMatch({
    groups: HOST_SOLIDS,
    balls: rackWithout(...ALL_SOLIDS),
  });
  const call = { calledPocket: PocketId.TOP_RIGHT };

  it("AC-19: the 8-ball in the called pocket wins", () => {
    const match = playShot(onEight, { firstContact: 8, pocketed: [8] }, call);
    expect(match).toMatchObject({
      phase: MatchPhase.GAME_OVER,
      result: { winner: HOST, reason: MatchEndReason.EIGHT_BALL_POCKETED },
    });
  });

  it("AC-20: wrong pocket, foul and early 8-ball lose", () => {
    const wrongPocket = playShot(
      onEight,
      { firstContact: 8, pocketed: [8], pocket: PocketId.BOTTOM_LEFT },
      call,
    );
    const withFoul = playShot(
      onEight,
      { firstContact: 8, pocketed: [8, 0] },
      call,
    );
    const lastTogether = playShot(
      createAimingMatch({
        groups: HOST_SOLIDS,
        balls: rackWithout(1, 2, 3, 4, 5, 6),
      }),
      { firstContact: 7, pocketed: [7, 8] },
    );
    const openTable = playShot(createAimingMatch(), {
      firstContact: 1,
      pocketed: [8],
    });
    expect(
      [wrongPocket, withFoul, lastTogether, openTable].map(
        (match) => match.result,
      ),
    ).toEqual([
      { winner: GUEST, reason: MatchEndReason.EIGHT_BALL_WRONG_POCKET },
      { winner: GUEST, reason: MatchEndReason.EIGHT_BALL_WITH_FOUL },
      { winner: GUEST, reason: MatchEndReason.EIGHT_BALL_EARLY },
      { winner: GUEST, reason: MatchEndReason.EIGHT_BALL_EARLY },
    ]);
  });

  it("AC-21: the call is on by default and can be turned off", () => {
    expect(createMatch(HOST).options.callEightPocket).toBe(true);
    const withoutCall = {
      ...onEight,
      options: { ...DEFAULT_MATCH_OPTIONS, callEightPocket: false },
    };
    expect(
      playShot(withoutCall, { firstContact: 8, pocketed: [8] }).result,
    ).toEqual({ winner: HOST, reason: MatchEndReason.EIGHT_BALL_POCKETED });
  });
});
