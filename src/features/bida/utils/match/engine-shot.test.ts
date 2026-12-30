import { describe, expect, it } from "bun:test";
import { PlayerRole } from "@/shared/types/room";
import { BidaBallType, BidaFoulCode } from "../../types";
import {
  BallInHand,
  CushionSide,
  ImpactKind,
  MatchEndReason,
  MatchPhase,
  PocketId,
  type MatchBall,
  type MatchState,
  type ShotInput,
  type TablePoint,
} from "../../types/match";
import { BALL_RADIUS, PLAY_AREA, POCKETS } from "../bida-physics";
import { simulateShot } from "./engine-shot";
import { createAimingMatch, playEngineShot } from "./match-driver-fixtures";
import { createMatch } from "./match-machine";
import { isValidReport } from "./settle-shot";

const { HOST, GUEST } = PlayerRole;
const TOP = PLAY_AREA.top + BALL_RADIUS;
const HOST_SOLIDS = {
  [HOST]: BidaBallType.SOLIDS,
  [GUEST]: BidaBallType.STRIPES,
} as const;

/** Only the listed balls are on the table. */
function tableWith(positions: Record<number, TablePoint>): MatchBall[] {
  return Array.from({ length: 16 }, (_unused, id) => ({
    id,
    ...(positions[id] ?? { x: 0, y: 0 }),
    pocketed: !(id in positions),
  }));
}

function shootAt(startBalls: MatchBall[], input: Partial<ShotInput>) {
  const report = simulateShot({
    startBalls,
    input: { angle: 0, power: 50, spinX: 0, spinY: 0, ...input },
  });
  if (!report) throw new Error("The balls did not stop");
  expect(isValidReport(startBalls, report)).toBe(true);
  return report;
}

const angleBetween = (from: TablePoint, to: TablePoint) =>
  Math.atan2(to.y - from.y, to.x - from.x);

/** Straight shot into the open side of a pocket: cue ball, ball, pocket. */
function lineUp(pocketId: PocketId) {
  const pocket = POCKETS.find((candidate) => candidate.id === pocketId)!;
  const isSidePocket = pocket.x === 420;
  const angle = Math.atan2(
    Math.sign(pocket.y - 220),
    isSidePocket ? 0 : Math.sign(pocket.x - 420),
  );
  const backFromPocket = (distance: number) => ({
    x: pocket.x - Math.cos(angle) * distance,
    y: pocket.y - Math.sin(angle) * distance,
  });
  return { angle, target: backFromPocket(120), cueBall: backFromPocket(200) };
}

describe("shot report from the engine", () => {
  it("AC-35: reports contact, cushions per ball and resting places", () => {
    const balls = tableWith({ 0: { x: 500, y: 220 }, 1: { x: 600, y: 220 } });
    const report = shootAt(balls, { power: 40 });
    expect(report.firstContactBallId).toBe(1);
    expect(report.cushionContacts[0]).toEqual({
      ballId: 1,
      side: CushionSide.RIGHT,
      isAfterFirstContact: true,
      hadSeparated: true,
    });
    expect(report.pocketed).toEqual([]);
    expect(report.finalPositions.map((ball) => ball.id)).toEqual([0, 1]);
  });

  it("AC-35: a cushion before the contact is marked as such", () => {
    const balls = tableWith({ 0: { x: 200, y: 120 }, 1: { x: 600, y: 60 } });
    const mirrored = { x: 600, y: 2 * TOP - 60 };
    const report = shootAt(balls, {
      angle: angleBetween(balls[0], mirrored),
      spinY: 0.8,
      power: 60,
    });
    expect(report.cushionContacts[0]).toMatchObject({
      ballId: 0,
      side: CushionSide.TOP,
      isAfterFirstContact: false,
    });
  });

  it("AC-35: reports every pocket by name", () => {
    for (const pocket of Object.values(PocketId)) {
      const { angle, target, cueBall } = lineUp(pocket);
      const report = shootAt(tableWith({ 0: cueBall, 1: target }), {
        angle,
        power: 45,
        spinY: -0.5,
      });
      expect(report.pocketed[0]).toEqual({ ballId: 1, pocket });
    }
  });

  it("AC-35: lists pocketed balls in the order in which they fell", () => {
    const { angle, target, cueBall } = lineUp(PocketId.TOP_RIGHT);
    const report = shootAt(tableWith({ 0: cueBall, 5: target }), {
      angle,
      power: 50,
      spinY: 1,
    });
    expect(report.pocketed).toEqual([
      { ballId: 5, pocket: PocketId.TOP_RIGHT },
      { ballId: 0, pocket: PocketId.TOP_RIGHT },
    ]);
  });

  it("AC-35: reports impact speeds with their step", () => {
    const balls = tableWith({ 0: { x: 500, y: 220 }, 1: { x: 600, y: 220 } });
    const { impacts } = shootAt(balls, { power: 40 });
    // 660 units/s, slowed by 450 units/s^2 of sliding over 73 units.
    const contactSpeed = Math.sqrt(660 ** 2 - 2 * 450 * 73);
    expect(impacts[0]).toMatchObject({
      kind: ImpactKind.BALL,
      ballId: 0,
      otherBallId: 1,
    });
    expect(Math.abs(impacts[0].speed / contactSpeed - 1)).toBeLessThan(0.01);
    expect(impacts[1]).toMatchObject({ kind: ImpactKind.CUSHION, ballId: 1 });
    expect(impacts[1].step).toBeGreaterThan(impacts[0].step);
  });

  it("AC-35: the ball touched first wins when two are reached in one substep", () => {
    // At full power the cue ball moves 6.9 units per substep, so it reaches
    // both balls at once; ball 9 is one unit nearer than ball 1.
    for (let offset = 0; offset < 7; offset += 0.5) {
      const balls = tableWith({
        0: { x: 300 + offset, y: 220 },
        1: { x: 501, y: 234 },
        9: { x: 500, y: 206 },
      });
      expect(shootAt(balls, { power: 100 }).firstContactBallId).toBe(9);
    }
  });
});

describe("engine shots in the match machine", () => {
  const aiming = (
    positions: Record<number, TablePoint>,
    overrides: Partial<MatchState> = {},
  ) =>
    createAimingMatch({
      groups: HOST_SOLIDS,
      balls: tableWith({
        8: { x: 420, y: 300 },
        9: { x: 300, y: 300 },
        ...positions,
      }),
      ...overrides,
    });

  it("AC-02: a full-power break is legal, a touch is not", () => {
    const strong = playEngineShot(createMatch(HOST), { power: 100 });
    expect(strong.phase).not.toBe(MatchPhase.BREAK_DECISION);
    expect(strong.lastFoul).toBeNull();
    const weak = playEngineShot(createMatch(HOST), { power: 27 });
    expect(weak.lastShot?.report.firstContactBallId).toBe(1);
    expect(weak).toMatchObject({
      phase: MatchPhase.BREAK_DECISION,
      turn: GUEST,
      lastFoul: null,
    });
  });

  it("AC-02: the engine counts the object balls that reach a cushion", () => {
    for (const power of [30, 35, 40, 45, 50, 60, 70, 85]) {
      const match = playEngineShot(createMatch(HOST), { power });
      const { report, foulCode } = match.lastShot!;
      if (foulCode || report.pocketed.length > 0) continue;
      const atCushion = new Set(
        report.cushionContacts
          .map((contact) => contact.ballId)
          .filter((ballId) => ballId !== 0),
      );
      expect(match.phase).toBe(
        atCushion.size >= 4 ? MatchPhase.AIMING : MatchPhase.BREAK_DECISION,
      );
    }
  });

  it("AC-04: a break that misses the rack is a foul", () => {
    const match = playEngineShot(createMatch(HOST), {
      angle: Math.PI / 2,
      power: 30,
    });
    expect(match).toMatchObject({
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.BEHIND_HEAD_STRING,
      lastFoul: BidaFoulCode.NO_BALL_HIT,
    });
  });

  it("AC-13: pushing a frozen ball into its cushion is a foul", () => {
    // Straight into the rail and too soft to reach any other cushion.
    const match = playEngineShot(
      aiming({ 0: { x: 560, y: TOP + 26 }, 1: { x: 560, y: TOP } }),
      { angle: -Math.PI / 2, power: 3 },
    );
    const { report } = match.lastShot!;
    expect(report.cushionContacts.length).toBeGreaterThan(0);
    expect(report.cushionContacts[0]).toMatchObject({
      ballId: 1,
      side: CushionSide.TOP,
      hadSeparated: false,
    });
    expect(match.lastFoul).toBe(BidaFoulCode.NO_CUSHION);
  });

  it("AC-13: a frozen ball that reaches another cushion is no foul", () => {
    const match = playEngineShot(
      aiming({ 0: { x: 530, y: TOP + 70 }, 1: { x: 600, y: TOP } }),
      { angle: -Math.PI / 4, power: 50 },
    );
    const { report } = match.lastShot!;
    const contacts = report.cushionContacts.filter(
      (contact) => contact.ballId === 1,
    );
    expect(contacts[0]).toMatchObject({
      side: CushionSide.TOP,
      hadSeparated: false,
    });
    expect(contacts[1]?.hadSeparated).toBe(true);
    expect(report.pocketed).toEqual([]);
    expect(match.lastFoul).toBeNull();
  });

  it("AC-16: a ball behind the head string may only be hit after crossing", () => {
    const restricted = {
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.BEHIND_HEAD_STRING,
    };
    const positions = { 0: { x: 190, y: 330 }, 1: { x: 190, y: 120 } };
    const direct = playEngineShot(aiming(positions, restricted), {
      angle: -Math.PI / 2,
      power: 50,
    });
    expect(direct.lastFoul).toBe(BidaFoulCode.BEHIND_HEAD_STRING);

    // Off the foot cushion and back: rolling, 1100 units is within reach.
    const line = { 0: { x: 190, y: 120 }, 1: { x: 120, y: 120 } };
    const banked = playEngineShot(aiming(line, restricted), {
      angle: 0,
      power: 80,
      spinY: 0.8,
    });
    expect(banked.lastShot?.report).toMatchObject({
      firstContactBallId: 1,
      crossedHeadStringBeforeContact: true,
    });
    expect(banked.lastFoul).toBeNull();
  });

  it("AC-19: a real 8-ball in the called pocket wins, in another it loses", () => {
    const { angle, target, cueBall } = lineUp(PocketId.TOP_RIGHT);
    const onEight = aiming({ 0: cueBall, 8: target });
    const shot = { angle, power: 40, spinY: -0.6 };
    expect(
      playEngineShot(onEight, { ...shot, calledPocket: PocketId.TOP_RIGHT })
        .result,
    ).toEqual({ winner: HOST, reason: MatchEndReason.EIGHT_BALL_POCKETED });
    expect(
      playEngineShot(onEight, { ...shot, calledPocket: PocketId.TOP_LEFT })
        .result,
    ).toEqual({
      winner: GUEST,
      reason: MatchEndReason.EIGHT_BALL_WRONG_POCKET,
    });
  });
});
