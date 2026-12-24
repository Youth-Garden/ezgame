"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sounds } from "@/shared/lib/sound-effects";
import type { BidaBall } from "../types";
import {
  MatchActionType,
  MatchPhase,
  type MatchState,
  type SeatRole,
} from "../types/match";
import {
  DriverChangeCause,
  type DriverChange,
  type MatchNotice,
} from "../types/match-driver";
import { FALL_PHASE_1_MS } from "../utils/bida-2d-render";
import { toTableBalls } from "../utils/match/engine-shot";
import { createMatchDriver } from "../utils/match/match-driver";

/** Hidden tabs run timers about once a second, which is enough for a clock. */
const CLOCK_TICK_MS = 200;
const NOTICE_MS = 4000;
const CLOCK_WARNING_SECONDS = 10;

export interface UseBidaMatchParams {
  /** Read once, when the page mounts. */
  createInitialState: () => MatchState;
  /** One seat online, both on a shared device, none for a spectator. */
  controlledSeats: SeatRole[];
  /** Stops the shot clock; a rolling shot is never paused. */
  isPaused: boolean;
  /** Every accepted change, for saving and for sending to another client. */
  onChange?: (change: DriverChange) => void;
}

export interface BidaMatchClock {
  /** Whole seconds left; undefined when the match has no shot clock. */
  timeLeft: number | undefined;
  timeFraction: number | undefined;
  totalSeconds: number | undefined;
  isWarning: boolean;
}

const NO_CLOCK: BidaMatchClock = {
  timeLeft: undefined,
  timeFraction: undefined,
  totalSeconds: undefined,
  isWarning: false,
};

/**
 * Runs one billiards match on this device: rules, shot playback and shot
 * clock. It knows nothing about rooms or networks, so the online page and the
 * solo and same-device page use it alike.
 */
export function useBidaMatch({
  createInitialState,
  controlledSeats,
  isPaused,
  onChange,
}: UseBidaMatchParams) {
  const [driver] = useState(() =>
    createMatchDriver({
      initialState: createInitialState(),
      controlledSeats,
    }),
  );
  const [state, setState] = useState(driver.getState);
  const [notice, setNotice] = useState<MatchNotice | null>(null);
  const [clock, setClock] = useState<BidaMatchClock>(NO_CLOCK);

  const balls = useMemo(() => toTableBalls(state.balls), [state.balls]);
  // While balls roll the table draws from these snapshots, not from React
  // state, so motion is not held back by re-renders.
  const liveBallsRef = useRef<BidaBall[]>(balls);
  const prevBallsRef = useRef<BidaBall[]>(balls);
  const lastStepAtRef = useRef(0);

  const onChangeRef = useRef(onChange);
  const isPausedRef = useRef(isPaused);
  useEffect(() => {
    onChangeRef.current = onChange;
    isPausedRef.current = isPaused;
  });

  const seatsKey = controlledSeats.join(",");
  useEffect(() => {
    driver.setControlledSeats(controlledSeats);
    // The key stands for the array, which is new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [driver, seatsKey]);

  useEffect(() => {
    const showResting = (next: MatchState) => {
      const resting = toTableBalls(next.balls);
      prevBallsRef.current = resting;
      liveBallsRef.current = resting;
      lastStepAtRef.current = performance.now();
    };
    showResting(driver.getState());

    return driver.subscribe((change) => {
      setNotice(driver.getNotice());
      if (change.cause === DriverChangeCause.NOTICE) return;

      setState(change.state);
      if (change.state.phase !== MatchPhase.ROLLING) showResting(change.state);

      if (change.action?.type === MatchActionType.SHOOT) {
        sounds.playCueHitSound();
      } else if (change.cause === DriverChangeCause.REMATCH) {
        sounds.playRematchSound();
      } else if (
        change.state.lastFoul &&
        change.state.lastFoul !== change.previous.lastFoul &&
        !change.state.result
      ) {
        sounds.playLoseTone();
      }
      onChangeRef.current?.(change);
    });
  }, [driver]);

  const playingShotId = state.pendingShot?.shotId ?? null;
  useEffect(() => {
    if (playingShotId === null) return;
    let frameId = 0;
    const showFrame = (frameTime: number) => {
      // A hidden tab gets no frames: the shot is finished at once instead,
      // without the sounds of the part nobody saw (AC-46).
      if (document.hidden) {
        driver.finishShot();
        return;
      }
      const frame = driver.advance(frameTime);
      if (!frame) return;
      if (frame.pocketedIds.length > 0) {
        // The ball first slides to the pocket centre, then sinks.
        window.setTimeout(() => sounds.playBidaPocketSound(), FALL_PHASE_1_MS);
      }
      if (frame.hasCollisions) sounds.playBallCollisionSound();
      if (!frame.isSettled) {
        prevBallsRef.current = frame.previousBalls;
        liveBallsRef.current = frame.balls;
        lastStepAtRef.current = frameTime - frame.leftoverMs;
        frameId = requestAnimationFrame(showFrame);
      }
    };
    frameId = requestAnimationFrame(showFrame);

    const finishWhenHidden = () => {
      if (document.hidden) driver.finishShot();
    };
    document.addEventListener("visibilitychange", finishWhenHidden);
    // Covers a shot that starts while the tab is already hidden.
    finishWhenHidden();
    return () => {
      cancelAnimationFrame(frameId);
      document.removeEventListener("visibilitychange", finishWhenHidden);
    };
  }, [driver, playingShotId]);

  useEffect(() => {
    let lastTickSecond = -1;
    const tick = () => {
      driver.tickClock(performance.now(), isPausedRef.current);
      const { remainingMs, totalMs } = driver.getClock();
      if (remainingMs === null || totalMs === null) {
        setClock((previous) => (previous === NO_CLOCK ? previous : NO_CLOCK));
        return;
      }
      const timeLeft = Math.ceil(remainingMs / 1000);
      const isWarning = timeLeft <= CLOCK_WARNING_SECONDS && timeLeft > 0;
      const isCounting =
        !isPausedRef.current &&
        driver.getState().phase !== MatchPhase.ROLLING &&
        driver.getState().phase !== MatchPhase.GAME_OVER;
      if (isWarning && isCounting && timeLeft !== lastTickSecond) {
        lastTickSecond = timeLeft;
        sounds.playTimerTickSound();
      }
      const timeFraction = remainingMs / totalMs;
      setClock((previous) =>
        previous.timeLeft === timeLeft &&
        previous.timeFraction === timeFraction
          ? previous
          : { timeLeft, timeFraction, totalSeconds: totalMs / 1000, isWarning },
      );
    };
    tick();
    const intervalId = window.setInterval(tick, CLOCK_TICK_MS);
    return () => window.clearInterval(intervalId);
  }, [driver]);

  useEffect(() => {
    if (!notice) return;
    const timeoutId = window.setTimeout(driver.clearNotice, NOTICE_MS);
    return () => window.clearTimeout(timeoutId);
  }, [driver, notice]);

  return {
    state,
    /** For handlers that may run before the next render. */
    getState: driver.getState,
    balls,
    liveBallsRef,
    prevBallsRef,
    lastStepAtRef,
    clock,
    notice,
    dispatch: driver.dispatch,
    applyExternalAction: driver.applyExternalAction,
    adoptState: driver.adoptState,
    startRematch: driver.startRematch,
    claimAbandoned: driver.claimAbandoned,
  };
}

export type BidaMatch = ReturnType<typeof useBidaMatch>;
