import { describe, expect, it } from "bun:test";
import { PlayerRole } from "@/shared/types/room";
import { BidaBallType, BidaFoulCode } from "../../types";
import {
  BallInHand,
  MatchActionType,
  MatchEndReason,
  MatchPhase,
  MatchRejection,
  PocketId,
  type MatchState,
  type PendingShot,
  type SeatRole,
  type ShotReport,
} from "../../types/match";
import {
  DriverChangeCause,
  MatchNotice,
  type DriverChange,
  type PlayerAction,
} from "../../types/match-driver";
import { STEP_MS } from "../bida-shot-runner";
import { simulateShot } from "./engine-shot";
import {
  ABANDON_CLAIM_MS,
  createMatchDriver,
  getNoticeForRejection,
  shouldAdoptState,
  type MatchDriver,
  type MatchDriverConfig,
} from "./match-driver";
import { createAimingMatch, playEngineShot } from "./match-driver-fixtures";
import { rackWithout } from "./match-fixtures";
import { createMatch } from "./match-machine";
import type { ShotPlayback } from "./shot-playback";

const { HOST, GUEST } = PlayerRole;
const BOTH: SeatRole[] = [HOST, GUEST];

const shootAction = (
  seat: SeatRole,
  overrides: Partial<
    Extract<PlayerAction, { type: MatchActionType.SHOOT }>
  > = {},
): PlayerAction => ({
  type: MatchActionType.SHOOT,
  seat,
  angle: 0,
  power: 60,
  spinX: 0,
  spinY: 0,
  ...overrides,
});

function createDriver(overrides: Partial<MatchDriverConfig> = {}) {
  const changes: DriverChange[] = [];
  const driver = createMatchDriver({
    initialState: createMatch(HOST),
    controlledSeats: BOTH,
    ...overrides,
  });
  driver.subscribe((change) => changes.push(change));
  return { driver, changes };
}

/** Shows the pending shot frame by frame until the driver has settled it. */
function watchShot(driver: MatchDriver, displayHz = 60, startAt = 1000) {
  let soundFrames = 0;
  for (let frame = 0; frame < 100_000; frame += 1) {
    const played = driver.advance(startAt + (frame * 1000) / displayHz);
    if (!played) break;
    if (played.hasCollisions || played.pocketedIds.length > 0) soundFrames += 1;
    if (played.isSettled) break;
  }
  return soundFrames;
}

/** A playback that ends at once with the given report. */
function createStubPlayback(report: ShotReport | null): ShotPlayback {
  return {
    advance: () => ({
      pocketedIds: [],
      hasCollisions: false,
      leftoverMs: 0,
      isSettled: true,
    }),
    finish: () => {},
    getBalls: () => [],
    getPreviousBalls: () => [],
    isSettled: () => true,
    getReport: () => report,
    getStepCount: () => 0,
  };
}

const brokenReport = (shot: Pick<PendingShot, "startBalls">): ShotReport => ({
  firstContactBallId: null,
  crossedHeadStringBeforeContact: false,
  cushionContacts: [],
  pocketed: [],
  impacts: [],
  // One ball is missing, so the rules refuse it.
  finalPositions: shot.startBalls
    .slice(1)
    .map(({ id, x, y }) => ({ id, x, y })),
});

describe("match driver: shooting", () => {
  it("plays a shot with the engine and settles it by the rules (AC-35)", () => {
    const { driver, changes } = createDriver();
    const expected = playEngineShot(createMatch(HOST), { power: 60 });
    expect(driver.dispatch(shootAction(HOST)).isAccepted).toBe(true);
    expect(driver.getState().phase).toBe(MatchPhase.ROLLING);
    watchShot(driver);
    expect(driver.getState()).toEqual(expected);
    expect(changes.map((change) => change.cause)).toEqual([
      DriverChangeCause.LOCAL_ACTION,
      DriverChangeCause.SHOT_SETTLED,
    ]);
  });

  it("reaches the same state at every display rate (AC-24)", () => {
    const expected = playEngineShot(createMatch(HOST), { power: 60 });
    for (const displayHz of [30, 120, 144]) {
      const { driver } = createDriver();
      driver.dispatch(shootAction(HOST));
      watchShot(driver, displayHz);
      expect(driver.getState()).toEqual(expected);
    }
  });

  it("fires one shot on a double release (AC-47)", () => {
    const { driver } = createDriver();
    expect(driver.dispatch(shootAction(HOST)).isAccepted).toBe(true);
    const second = driver.dispatch(shootAction(HOST, { angle: 1 }));
    expect(second).toEqual({
      isAccepted: false,
      rejection: MatchRejection.WRONG_PHASE,
    });
    expect(driver.getState().shotCount).toBe(1);
    expect(driver.getState().pendingShot?.input.angle).toBe(0);
  });

  it("refuses every table action while the balls roll (AC-47)", () => {
    const { driver } = createDriver();
    driver.dispatch(shootAction(HOST));
    const rolling = driver.getState();
    for (const seat of BOTH) {
      expect(driver.dispatch(shootAction(seat)).isAccepted).toBe(false);
      expect(
        driver.dispatch({
          type: MatchActionType.PLACE_CUE_BALL,
          seat,
          position: { x: 100, y: 100 },
        }).isAccepted,
      ).toBe(false);
    }
    expect(driver.getState()).toBe(rolling);
  });

  it("refuses a seat that this device does not control", () => {
    const { driver, changes } = createDriver({ controlledSeats: [GUEST] });
    expect(driver.dispatch(shootAction(HOST))).toEqual({
      isAccepted: false,
      rejection: MatchRejection.NOT_YOUR_TURN,
    });
    expect(changes).toEqual([]);
  });

  it("sends the cue-ball position with a shot taken with ball in hand", () => {
    const { driver, changes } = createDriver();
    driver.dispatch({
      type: MatchActionType.PLACE_CUE_BALL,
      seat: HOST,
      position: { x: 150, y: 130 },
    });
    driver.dispatch(shootAction(HOST));
    expect(changes[1].action).toMatchObject({
      type: MatchActionType.SHOOT,
      cueBall: { x: 150, y: 130 },
    });
  });
});

describe("match driver: hidden tab (AC-46)", () => {
  it("finishes the shot with the same result and no sound frames", () => {
    const expected = playEngineShot(createMatch(HOST), { power: 60 });
    const { driver } = createDriver();
    driver.dispatch(shootAction(HOST));
    driver.advance(0);
    driver.advance(STEP_MS * 10);
    expect(driver.finishShot()).toBe(true);
    expect(driver.getState()).toEqual(expected);
    expect(driver.advance(90_000)).toBeNull();
    expect(driver.finishShot()).toBe(false);
  });

  it("is heard when it is watched, so the silence above is real", () => {
    const { driver } = createDriver();
    driver.dispatch(shootAction(HOST));
    expect(watchShot(driver)).toBeGreaterThan(0);
  });
});

describe("match driver: a shot that cannot be settled (AC-86)", () => {
  it("simulates once more when the balls did not stop in time", () => {
    const failures: PendingShot[] = [];
    const { driver, changes } = createDriver({
      createPlayback: () => createStubPlayback(null),
      onShotFailure: (shot) => failures.push(shot),
    });
    const expected = playEngineShot(createMatch(HOST), { power: 60 });
    driver.dispatch(shootAction(HOST));
    driver.advance(0);
    expect(driver.getState()).toEqual(expected);
    expect(changes.at(-1)?.cause).toBe(DriverChangeCause.SHOT_SETTLED);
    expect(driver.getNotice()).toBeNull();
    expect(failures).toEqual([]);
  });

  it("simulates once more when the report is refused", () => {
    const { driver } = createDriver({
      createPlayback: (shot) => createStubPlayback(brokenReport(shot)),
    });
    driver.dispatch(shootAction(HOST));
    driver.advance(0);
    expect(driver.getState().lastShot?.shotId).toBe(1);
    expect(driver.getState().phase).not.toBe(MatchPhase.ROLLING);
  });

  it("returns to the state before the shot when the second try fails too", () => {
    const failures: PendingShot[] = [];
    let simulations = 0;
    const { driver, changes } = createDriver({
      initialState: createAimingMatch({ turn: GUEST }),
      createPlayback: () => createStubPlayback(null),
      simulate: () => {
        simulations += 1;
        return null;
      },
      onShotFailure: (shot) => failures.push(shot),
    });
    const before = driver.getState();
    driver.dispatch(shootAction(GUEST, { angle: 0.5, power: 33 }));
    driver.advance(0);

    const after = driver.getState();
    expect(simulations).toBe(1);
    expect(after.phase).toBe(MatchPhase.AIMING);
    expect(after.turn).toBe(GUEST);
    expect(after.balls).toEqual(before.balls);
    expect(after.pendingShot).toBeNull();
    expect(driver.getNotice()).toBe(MatchNotice.SHOT_NOT_SETTLED);
    expect(changes.at(-1)?.cause).toBe(DriverChangeCause.SHOT_VOIDED);
    expect(failures).toHaveLength(1);
    expect(failures[0].input).toMatchObject({ angle: 0.5, power: 33 });

    expect(driver.dispatch(shootAction(GUEST)).isAccepted).toBe(true);
    expect(driver.getNotice()).toBeNull();
  });

  it("does the same for a refused report on both tries", () => {
    const { driver } = createDriver({
      createPlayback: (shot) => createStubPlayback(brokenReport(shot)),
      simulate: (shot) => brokenReport(shot),
      onShotFailure: () => {},
    });
    driver.dispatch(shootAction(HOST));
    driver.finishShot();
    expect(driver.getState().phase).toBe(MatchPhase.BREAK);
    expect(driver.getNotice()).toBe(MatchNotice.SHOT_NOT_SETTLED);
  });
});

describe("match driver: shot clock (AC-12, AC-14)", () => {
  const createClockDriver = (overrides: Partial<MatchDriverConfig> = {}) =>
    createDriver({ initialState: createAimingMatch(), ...overrides });

  it("counts down and fouls the player whose time ran out", () => {
    const { driver, changes } = createClockDriver();
    driver.tickClock(0, false);
    expect(driver.getClock()).toEqual({ remainingMs: 45_000, totalMs: 45_000 });
    driver.tickClock(44_000, false);
    expect(driver.getClock().remainingMs).toBe(1000);
    expect(driver.getState().turn).toBe(HOST);
    driver.tickClock(45_000, false);

    const state = driver.getState();
    expect(state.lastFoul).toBe(BidaFoulCode.SHOT_CLOCK);
    expect(state.turn).toBe(GUEST);
    expect(state.phase).toBe(MatchPhase.BALL_IN_HAND);
    expect(state.ballInHand).toBe(BallInHand.ANYWHERE);
    expect(changes.at(-1)).toMatchObject({
      cause: DriverChangeCause.CLOCK_EXPIRED,
      action: { type: MatchActionType.TIME_EXPIRED },
    });
    expect(driver.getClock().remainingMs).toBe(45_000);
  });

  it("passes the break when the clock expires before the break shot", () => {
    const { driver } = createDriver();
    driver.tickClock(0, false);
    driver.tickClock(45_000, false);
    expect(driver.getState()).toMatchObject({
      phase: MatchPhase.BREAK,
      turn: GUEST,
      breaker: GUEST,
    });
  });

  it("expires once, however many ticks follow", () => {
    const { driver, changes } = createClockDriver();
    driver.tickClock(0, false);
    driver.tickClock(50_000, false);
    driver.tickClock(50_001, false);
    driver.tickClock(50_002, false);
    expect(
      changes.filter(
        (change) => change.cause === DriverChangeCause.CLOCK_EXPIRED,
      ),
    ).toHaveLength(1);
  });

  it("leaves the expiry to the client that controls the seat", () => {
    const { driver, changes } = createClockDriver({ controlledSeats: [GUEST] });
    driver.tickClock(0, false);
    driver.tickClock(60_000, false);
    expect(driver.getClock().remainingMs).toBe(0);
    expect(driver.getState().turn).toBe(HOST);
    expect(changes).toEqual([]);
  });

  it("stands still while paused and continues afterwards", () => {
    const { driver } = createClockDriver();
    driver.tickClock(0, false);
    driver.tickClock(10_000, false);
    driver.tickClock(20_000, true);
    driver.tickClock(500_000, true);
    driver.tickClock(501_000, false);
    driver.tickClock(503_000, false);
    expect(driver.getClock().remainingMs).toBe(33_000);
  });

  it("stops while the balls roll and restarts for the next decision", () => {
    const { driver } = createClockDriver();
    driver.tickClock(0, false);
    driver.tickClock(30_000, false);
    driver.dispatch(shootAction(HOST));
    driver.tickClock(100_000, false);
    expect(driver.getState().phase).toBe(MatchPhase.ROLLING);
    driver.finishShot();
    driver.tickClock(100_500, false);
    expect(driver.getClock().remainingMs).toBe(45_000);
    driver.tickClock(101_500, false);
    expect(driver.getClock().remainingMs).toBe(44_000);
  });

  it("has no clock when the match is played without one", () => {
    const { driver } = createDriver({
      initialState: createMatch(HOST, {
        shotClockSeconds: null,
        callEightPocket: true,
      }),
    });
    driver.tickClock(0, false);
    driver.tickClock(10_000_000, false);
    expect(driver.getClock()).toEqual({ remainingMs: null, totalMs: null });
    expect(driver.getState().turn).toBe(HOST);
  });
});

describe("match driver: notices (AC-61)", () => {
  it("tells the player about a refused cue-ball position and keeps the last legal one", () => {
    const { driver, changes } = createDriver();
    const before = driver.getState();
    const place = (x: number, y: number) =>
      driver.dispatch({
        type: MatchActionType.PLACE_CUE_BALL,
        seat: HOST,
        position: { x, y },
      });

    expect(place(400, 220).isAccepted).toBe(false);
    expect(driver.getNotice()).toBe(MatchNotice.CUE_BALL_BEYOND_HEAD_STRING);
    expect(place(-50, 220).isAccepted).toBe(false);
    expect(driver.getNotice()).toBe(MatchNotice.CUE_BALL_OUT_OF_TABLE);
    expect(driver.getState()).toBe(before);
    expect(
      changes.every((change) => change.cause === DriverChangeCause.NOTICE),
    ).toBe(true);

    expect(place(150, 220).isAccepted).toBe(true);
    expect(driver.getNotice()).toBeNull();
  });

  it("tells the player when a ball is in the way", () => {
    const fouled = createAimingMatch({
      phase: MatchPhase.BALL_IN_HAND,
      ballInHand: BallInHand.ANYWHERE,
    });
    const target = fouled.balls.find((ball) => ball.id === 1);
    const { driver } = createDriver({ initialState: fouled });
    driver.dispatch({
      type: MatchActionType.PLACE_CUE_BALL,
      seat: HOST,
      position: { x: (target?.x ?? 0) + 5, y: target?.y ?? 0 },
    });
    expect(driver.getNotice()).toBe(MatchNotice.CUE_BALL_OVERLAPS);
  });

  it("asks for the pocket before an 8-ball shot and fires nothing", () => {
    const onEight = createAimingMatch({
      balls: rackWithout(1, 2, 3, 4, 5, 6, 7),
      groups: { [HOST]: BidaBallType.SOLIDS, [GUEST]: BidaBallType.STRIPES },
    });
    const { driver } = createDriver({ initialState: onEight });
    expect(driver.dispatch(shootAction(HOST))).toEqual({
      isAccepted: false,
      rejection: MatchRejection.POCKET_NOT_CALLED,
    });
    expect(driver.getNotice()).toBe(MatchNotice.POCKET_NOT_CALLED);
    expect(driver.getState()).toBe(onEight);
    expect(
      driver.dispatch(shootAction(HOST, { calledPocket: PocketId.TOP_LEFT }))
        .isAccepted,
    ).toBe(true);
    expect(driver.getState().calledPocket).toBe(PocketId.TOP_LEFT);
  });

  it("shows only the refusals the player can act on", () => {
    const shown = Object.values(MatchRejection).filter(
      (rejection) => getNoticeForRejection(rejection) !== null,
    );
    expect(shown.sort()).toEqual(
      [
        MatchRejection.CUE_BALL_OUT_OF_TABLE,
        MatchRejection.CUE_BALL_BEYOND_HEAD_STRING,
        MatchRejection.CUE_BALL_OVERLAPS,
        MatchRejection.POCKET_NOT_CALLED,
      ].sort(),
    );
    const { driver } = createDriver();
    driver.dispatch({
      type: MatchActionType.CHOOSE_GROUP,
      seat: HOST,
      group: BidaBallType.SOLIDS,
    });
    expect(driver.getNotice()).toBeNull();
  });

  it("can be dismissed", () => {
    const { driver } = createDriver();
    driver.dispatch({
      type: MatchActionType.PLACE_CUE_BALL,
      seat: HOST,
      position: { x: 400, y: 220 },
    });
    driver.clearNotice();
    expect(driver.getNotice()).toBeNull();
  });
});

describe("match driver: end of the match (AC-23)", () => {
  const surrender = (seat: SeatRole): PlayerAction => ({
    type: MatchActionType.SURRENDER,
    seat,
  });

  it("ends in GAME_OVER with one result and refuses everything after it", () => {
    const { driver } = createDriver();
    driver.dispatch(surrender(HOST));
    const over = driver.getState();
    expect(over.phase).toBe(MatchPhase.GAME_OVER);
    expect(over.result).toEqual({
      winner: GUEST,
      reason: MatchEndReason.SURRENDER,
    });
    for (const seat of BOTH) {
      expect(driver.dispatch(shootAction(seat))).toEqual({
        isAccepted: false,
        rejection: MatchRejection.MATCH_OVER,
      });
      expect(driver.dispatch(surrender(seat)).isAccepted).toBe(false);
    }
    driver.tickClock(0, false);
    driver.tickClock(999_000, false);
    expect(driver.getState()).toBe(over);
  });

  it("stops a rolling shot when a player surrenders", () => {
    const { driver } = createDriver();
    driver.dispatch(shootAction(HOST));
    driver.dispatch(surrender(GUEST));
    expect(driver.getState().result?.winner).toBe(HOST);
    expect(driver.advance(5000)).toBeNull();
    expect(driver.getState().phase).toBe(MatchPhase.GAME_OVER);
  });

  it("starts the rematch with the other player breaking, once", () => {
    const { driver, changes } = createDriver();
    expect(driver.startRematch().isAccepted).toBe(false);
    driver.dispatch(surrender(HOST));
    expect(driver.startRematch().isAccepted).toBe(true);
    const rematch = driver.getState();
    expect(rematch).toMatchObject({
      phase: MatchPhase.BREAK,
      turn: GUEST,
      breaker: GUEST,
      result: null,
    });
    expect(changes.at(-1)?.cause).toBe(DriverChangeCause.REMATCH);
    // Both clients are told to start it; the second call changes nothing.
    expect(driver.startRematch().isAccepted).toBe(false);
    expect(driver.getState()).toBe(rematch);
  });

  it("alternates the breaker over several matches", () => {
    const { driver } = createDriver();
    const breakers: SeatRole[] = [driver.getState().breaker];
    for (let match = 0; match < 3; match += 1) {
      driver.dispatch(surrender(HOST));
      driver.startRematch();
      breakers.push(driver.getState().breaker);
    }
    expect(breakers).toEqual([HOST, GUEST, HOST, GUEST]);
  });

  it("awards an abandoned match only after 60 s of absence (AC-81)", () => {
    const { driver } = createDriver({ controlledSeats: [HOST] });
    expect(driver.claimAbandoned(HOST, ABANDON_CLAIM_MS - 1)).toEqual({
      isAccepted: false,
      rejection: MatchRejection.OPPONENT_NOT_ABSENT,
    });
    expect(driver.claimAbandoned(GUEST, ABANDON_CLAIM_MS).isAccepted).toBe(
      false,
    );
    expect(driver.getState().phase).toBe(MatchPhase.BREAK);
    expect(driver.claimAbandoned(HOST, ABANDON_CLAIM_MS).isAccepted).toBe(true);
    expect(driver.getState().result).toEqual({
      winner: HOST,
      reason: MatchEndReason.ABANDONED,
    });
  });
});

describe("match driver: another client", () => {
  const createPair = () => ({
    shooter: createDriver({ controlledSeats: [HOST] }),
    watcher: createDriver({ controlledSeats: [GUEST] }),
  });

  it("follows the other client's actions and reaches the same state", () => {
    const { shooter, watcher } = createPair();
    shooter.driver.dispatch(shootAction(HOST));
    const sent = shooter.changes[0].action;
    if (!sent) throw new Error("No action was sent");
    expect(watcher.driver.applyExternalAction(sent).isAccepted).toBe(true);
    watchShot(shooter.driver, 60);
    watchShot(watcher.driver, 144);
    expect(watcher.driver.getState()).toEqual(shooter.driver.getState());
  });

  it("keeps showing the shot when the result arrives early, then takes that result", () => {
    const { shooter, watcher } = createPair();
    shooter.driver.dispatch(shootAction(HOST));
    const sent = shooter.changes[0].action;
    if (!sent) throw new Error("No action was sent");
    watcher.driver.applyExternalAction(sent);
    shooter.driver.finishShot();

    const settled: MatchState = {
      ...shooter.driver.getState(),
      turnsWithoutPocket: 7,
    };
    watcher.driver.advance(0);
    expect(watcher.driver.adoptState(settled)).toBe(true);
    expect(watcher.driver.getState().phase).toBe(MatchPhase.ROLLING);
    watchShot(watcher.driver);
    expect(watcher.driver.getState()).toBe(settled);
    expect(watcher.changes.at(-1)?.cause).toBe(
      DriverChangeCause.EXTERNAL_STATE,
    );
  });

  it("replays a shot from its start when it joins while the balls roll (AC-51, AC-78)", () => {
    const { shooter } = createPair();
    shooter.driver.dispatch(shootAction(HOST));
    const rolling = shooter.driver.getState();
    shooter.driver.finishShot();

    const late = createDriver({ controlledSeats: [GUEST] });
    expect(late.driver.adoptState(rolling)).toBe(true);
    expect(late.driver.getState().phase).toBe(MatchPhase.ROLLING);
    watchShot(late.driver);
    expect(late.driver.getState()).toEqual(shooter.driver.getState());
  });

  it("resumes a saved rolling shot from its start with the same result", () => {
    const first = createDriver();
    first.driver.dispatch(shootAction(HOST));
    const saved: MatchState = JSON.parse(
      JSON.stringify(first.driver.getState()),
    );
    first.driver.finishShot();
    const resumed = createDriver({ initialState: saved });
    watchShot(resumed.driver);
    expect(resumed.driver.getState()).toEqual(first.driver.getState());
  });

  it("ignores a state that is older than its own", () => {
    const { driver } = createDriver();
    const fresh = driver.getState();
    driver.dispatch(shootAction(HOST));
    driver.finishShot();
    const current = driver.getState();
    expect(driver.adoptState(fresh)).toBe(false);
    expect(driver.getState()).toBe(current);
  });

  it("never reopens a finished match with a state from before the end", () => {
    const playing = createAimingMatch();
    const { driver } = createDriver({ initialState: playing });
    driver.dispatch({ type: MatchActionType.SURRENDER, seat: HOST });
    expect(shouldAdoptState(driver.getState(), playing)).toBe(false);
    expect(driver.adoptState({ ...playing })).toBe(false);
    expect(driver.getState().phase).toBe(MatchPhase.GAME_OVER);
  });

  it("takes the rematch that the other client started", () => {
    const { shooter, watcher } = createPair();
    for (const { driver } of [shooter, watcher]) {
      driver.applyExternalAction({
        type: MatchActionType.SURRENDER,
        seat: GUEST,
      });
    }
    shooter.driver.startRematch();
    expect(watcher.driver.adoptState(shooter.driver.getState())).toBe(true);
    expect(watcher.driver.getState().breaker).toBe(GUEST);
  });

  it("gives the settled result of a real shot to both, from the report alone", () => {
    const { driver } = createDriver();
    driver.dispatch(shootAction(HOST));
    const shot = driver.getState().pendingShot;
    driver.finishShot();
    expect(driver.getState().lastShot?.report).toEqual(
      shot ? (simulateShot(shot) ?? undefined) : undefined,
    );
  });
});
