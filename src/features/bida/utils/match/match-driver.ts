import { PlayerRole } from "@/shared/types/room";
import {
  BallInHand,
  MatchActionType,
  MatchPhase,
  MatchRejection,
  type MatchAction,
  type MatchState,
  type MatchUpdate,
  type PendingShot,
  type SeatRole,
  type ShotReport,
} from "../../types/match";
import {
  DriverChangeCause,
  MatchNotice,
  type DriverChange,
  type MatchClockView,
  type PlaybackFrame,
  type PlayerAction,
} from "../../types/match-driver";
import { getOtherSeat } from "../bida-match";
import { simulateShot } from "./engine-shot";
import { CUE_BALL_ID } from "./foul-rules";
import { applyAction, isClockRunning } from "./match-machine";
import {
  createShotPlayback,
  type ShotPlayback,
  type ShotPlaybackFactory,
} from "./shot-playback";

/** How long the opponent must be away before the win can be claimed (AC-81). */
export const ABANDON_CLAIM_MS = 60_000;

export interface MatchDriverConfig {
  initialState: MatchState;
  /** Seats that may act from this device: one online, both on a shared device. */
  controlledSeats: SeatRole[];
  /** Called with the input of a shot that was voided (AC-86). */
  onShotFailure?: (shot: PendingShot) => void;
  createPlayback?: ShotPlaybackFactory;
  simulate?: (shot: PendingShot) => ShotReport | null;
}

/**
 * Connects the rules, the engine and the shot clock. It has no React, no
 * timers and no network: the caller feeds it frames, clock ticks and whatever
 * arrives from elsewhere, and listens for changes.
 */
export interface MatchDriver {
  getState: () => MatchState;
  getNotice: () => MatchNotice | null;
  clearNotice: () => void;
  getClock: () => MatchClockView;
  isShotPlaying: () => boolean;
  setControlledSeats: (seats: SeatRole[]) => void;
  /** An action of a player or bot on this device. */
  dispatch: (action: PlayerAction) => MatchUpdate;
  /** An action that was decided elsewhere and is not checked against seats. */
  applyExternalAction: (action: MatchAction) => MatchUpdate;
  /** A whole state from elsewhere; false when it is older than this one. */
  adoptState: (incoming: MatchState) => boolean;
  /** Both players agreed; refused unless the match is over. */
  startRematch: () => MatchUpdate;
  claimAbandoned: (seat: SeatRole, opponentAbsentMs: number) => MatchUpdate;
  /** Call once per animation frame; null when no shot is being shown. */
  advance: (frameTime: number) => PlaybackFrame | null;
  /** Finishes the shot at once and silently (hidden tab); false if none. */
  finishShot: () => boolean;
  tickClock: (now: number, isPaused: boolean) => void;
  subscribe: (listener: (change: DriverChange) => void) => () => void;
}

const NOTICE_BY_REJECTION: Partial<Record<MatchRejection, MatchNotice>> = {
  [MatchRejection.CUE_BALL_OUT_OF_TABLE]: MatchNotice.CUE_BALL_OUT_OF_TABLE,
  [MatchRejection.CUE_BALL_BEYOND_HEAD_STRING]:
    MatchNotice.CUE_BALL_BEYOND_HEAD_STRING,
  [MatchRejection.CUE_BALL_OVERLAPS]: MatchNotice.CUE_BALL_OVERLAPS,
  [MatchRejection.POCKET_NOT_CALLED]: MatchNotice.POCKET_NOT_CALLED,
};

/** Other refusals are not shown: the table simply stays as it was (AC-61). */
export function getNoticeForRejection(
  rejection: MatchRejection,
): MatchNotice | null {
  return NOTICE_BY_REJECTION[rejection] ?? null;
}

/**
 * Shots and clocks only count up, also across a rematch, so they order two
 * states of one match. A finished match is never reopened by a state of the
 * same age.
 */
export function shouldAdoptState(
  current: MatchState,
  incoming: MatchState,
): boolean {
  if (incoming.shotCount !== current.shotCount) {
    return incoming.shotCount > current.shotCount;
  }
  if (incoming.clockId !== current.clockId) {
    return incoming.clockId > current.clockId;
  }
  return !(
    current.phase === MatchPhase.GAME_OVER &&
    incoming.phase !== MatchPhase.GAME_OVER
  );
}

const reject = (rejection: MatchRejection): MatchUpdate => ({
  isAccepted: false,
  rejection,
});

function logShotFailure(shot: PendingShot): void {
  console.error("[bida] A shot could not be settled and was voided", shot);
}

export function createMatchDriver(config: MatchDriverConfig): MatchDriver {
  const createPlayback = config.createPlayback ?? createShotPlayback;
  const simulate = config.simulate ?? simulateShot;
  const onShotFailure = config.onShotFailure ?? logShotFailure;
  const listeners = new Set<(change: DriverChange) => void>();

  let state = config.initialState;
  let controlledSeats = [...config.controlledSeats];
  let notice: MatchNotice | null = null;
  let playback: ShotPlayback | null = null;
  let playbackShotId: number | null = null;
  /** The settled result from elsewhere, held until the shot has been shown. */
  let deferredState: MatchState | null = null;
  const clock = {
    clockId: state.clockId,
    remainingMs: 0,
    lastTickAt: null as number | null,
  };

  const getTotalMs = () =>
    state.options.shotClockSeconds === null
      ? null
      : state.options.shotClockSeconds * 1000;

  const restartClock = () => {
    clock.clockId = state.clockId;
    clock.remainingMs = getTotalMs() ?? 0;
    clock.lastTickAt = null;
  };

  const syncPlayback = () => {
    const shot = state.phase === MatchPhase.ROLLING ? state.pendingShot : null;
    if (!shot) {
      playback = null;
      playbackShotId = null;
      deferredState = null;
    } else if (playbackShotId !== shot.shotId) {
      playback = createPlayback(shot);
      playbackShotId = shot.shotId;
      deferredState = null;
    }
  };

  const emit = (change: DriverChange) =>
    listeners.forEach((listener) => listener(change));

  const commit = (
    next: MatchState,
    cause: DriverChangeCause,
    action: MatchAction | null = null,
  ) => {
    const previous = state;
    state = next;
    syncPlayback();
    if (clock.clockId !== state.clockId) restartClock();
    emit({ cause, state, previous, action });
  };

  const setNotice = (next: MatchNotice | null) => {
    if (next === notice) return;
    notice = next;
    emit({
      cause: DriverChangeCause.NOTICE,
      state,
      previous: state,
      action: null,
    });
  };

  const applyAndCommit = (
    action: MatchAction,
    cause: DriverChangeCause,
  ): MatchUpdate => {
    const update = applyAction(state, action);
    if (update.isAccepted) commit(update.state, cause, action);
    return update;
  };

  /** The other client may not have seen where the cue ball was put. */
  const withCueBall = (action: PlayerAction): PlayerAction => {
    if (
      action.type !== MatchActionType.SHOOT ||
      action.cueBall ||
      state.ballInHand === BallInHand.NONE
    ) {
      return action;
    }
    const cueBall = state.balls.find((ball) => ball.id === CUE_BALL_ID);
    return cueBall
      ? { ...action, cueBall: { x: cueBall.x, y: cueBall.y } }
      : action;
  };

  const settlePlayback = () => {
    const shot = state.pendingShot;
    const finished = playback;
    if (!shot || !finished) return;
    if (deferredState) {
      commit(deferredState, DriverChangeCause.EXTERNAL_STATE);
      return;
    }
    const attempts = [() => finished.getReport(), () => simulate(shot)];
    for (const getReport of attempts) {
      const report = getReport();
      if (!report) continue;
      const action: MatchAction = {
        type: MatchActionType.SHOT_SETTLED,
        shotId: shot.shotId,
        report,
      };
      const update = applyAction(state, action);
      if (update.isAccepted) {
        commit(update.state, DriverChangeCause.SHOT_SETTLED, action);
        return;
      }
    }
    onShotFailure(shot);
    notice = MatchNotice.SHOT_NOT_SETTLED;
    applyAndCommit(
      { type: MatchActionType.SHOT_VOIDED, shotId: shot.shotId },
      DriverChangeCause.SHOT_VOIDED,
    );
  };

  restartClock();
  syncPlayback();

  return {
    getState: () => state,
    getNotice: () => notice,
    clearNotice: () => setNotice(null),
    getClock: () => {
      const totalMs = getTotalMs();
      return {
        remainingMs: totalMs === null ? null : clock.remainingMs,
        totalMs,
      };
    },
    isShotPlaying: () => playback !== null,
    setControlledSeats: (seats) => {
      controlledSeats = [...seats];
    },

    dispatch: (action) => {
      if (!controlledSeats.includes(action.seat)) {
        return reject(MatchRejection.NOT_YOUR_TURN);
      }
      const prepared = withCueBall(action);
      const update = applyAction(state, prepared);
      if (!update.isAccepted) {
        const refusal = getNoticeForRejection(update.rejection);
        if (refusal) setNotice(refusal);
        return update;
      }
      notice = null;
      commit(update.state, DriverChangeCause.LOCAL_ACTION, prepared);
      return update;
    },

    applyExternalAction: (action) =>
      applyAndCommit(action, DriverChangeCause.EXTERNAL_ACTION),

    adoptState: (incoming) => {
      if (!shouldAdoptState(state, incoming)) return false;
      const shownShot =
        playback && !playback.isSettled() ? state.pendingShot : null;
      if (shownShot && incoming.shotCount === shownShot.shotId) {
        if (incoming.phase === MatchPhase.ROLLING) return false;
        if (incoming.lastShot?.shotId === shownShot.shotId) {
          deferredState = incoming;
          return true;
        }
      }
      commit(incoming, DriverChangeCause.EXTERNAL_STATE);
      return true;
    },

    startRematch: () => {
      if (state.phase !== MatchPhase.GAME_OVER) {
        return reject(MatchRejection.WRONG_PHASE);
      }
      const requester = state.rematchRequestedBy ?? PlayerRole.HOST;
      const requested = state.rematchRequestedBy
        ? { isAccepted: true as const, state }
        : applyAction(state, {
            type: MatchActionType.REMATCH_REQUEST,
            seat: requester,
          });
      if (!requested.isAccepted) return requested;
      const accepted = applyAction(requested.state, {
        type: MatchActionType.REMATCH_ACCEPT,
        seat: getOtherSeat(requester),
      });
      if (accepted.isAccepted) {
        notice = null;
        commit(accepted.state, DriverChangeCause.REMATCH);
      }
      return accepted;
    },

    claimAbandoned: (seat, opponentAbsentMs) => {
      if (!controlledSeats.includes(seat)) {
        return reject(MatchRejection.NOT_YOUR_TURN);
      }
      if (!(opponentAbsentMs >= ABANDON_CLAIM_MS)) {
        return reject(MatchRejection.OPPONENT_NOT_ABSENT);
      }
      return applyAndCommit(
        { type: MatchActionType.CLAIM_ABANDONED, seat },
        DriverChangeCause.LOCAL_ACTION,
      );
    },

    advance: (frameTime) => {
      const shown = playback;
      if (!shown) return null;
      const frame = shown.advance(frameTime);
      const played: PlaybackFrame = {
        ...frame,
        balls: shown.getBalls(),
        previousBalls: shown.getPreviousBalls(),
      };
      if (frame.isSettled) settlePlayback();
      return played;
    },

    finishShot: () => {
      if (!playback) return false;
      playback.finish();
      settlePlayback();
      return true;
    },

    tickClock: (now, isPaused) => {
      if (clock.clockId !== state.clockId) restartClock();
      if (getTotalMs() === null || !isClockRunning(state) || isPaused) {
        clock.lastTickAt = null;
        return;
      }
      if (clock.lastTickAt !== null) {
        const elapsedMs = Math.max(0, now - clock.lastTickAt);
        clock.remainingMs = Math.max(0, clock.remainingMs - elapsedMs);
      }
      clock.lastTickAt = now;
      // Only the client of the player at the table rules on the clock; the
      // other one shows zero until the result arrives.
      if (clock.remainingMs === 0 && controlledSeats.includes(state.turn)) {
        applyAndCommit(
          { type: MatchActionType.TIME_EXPIRED, clockId: state.clockId },
          DriverChangeCause.CLOCK_EXPIRED,
        );
      }
    },

    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
