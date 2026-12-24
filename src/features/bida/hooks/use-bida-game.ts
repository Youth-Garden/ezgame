import { useState, useCallback, useRef, useEffect } from "react";
import { PlayerRole, GameWinner } from "@/shared/types/room";
import { sounds } from "@/shared/lib/sound-effects";
import {
  BidaBall,
  BidaBallType,
  BidaFoulCode,
  BidaTurnState,
  BidaRealtimeEventType,
  type BidaRealtimeEvent,
} from "../types";
import { createInitialRack } from "../utils/bida-physics";
import {
  createBidaSimulation,
  type BidaSimulation,
  type SimulationStepResult,
} from "../utils/bida-simulation";
import { createShotRunner, stopAllBalls } from "../utils/bida-shot-runner";
import {
  buildSyncPayload,
  getPhaseAfterShot,
  getRematchBreaker,
  isRepeatedRematch,
  type SeatRole,
} from "../utils/bida-match";
import { evaluate8BallShot } from "../utils/bida-rules";
import { FALL_PHASE_1_MS } from "../utils/bida-2d-render";

interface UseBidaGameParams {
  myRole: PlayerRole;
  sendEvent: (event: BidaRealtimeEvent) => Promise<void>;
  onShowResultDialog: (winner: GameWinner | null) => void;
  onDismissResultDialog: () => void;
}

export function useBidaGame({
  myRole,
  sendEvent,
  onShowResultDialog,
  onDismissResultDialog,
}: UseBidaGameParams) {
  const [balls, setBalls] = useState<BidaBall[]>(() => createInitialRack());
  const [currentTurn, setCurrentTurn] = useState<
    PlayerRole.HOST | PlayerRole.GUEST
  >(PlayerRole.HOST);
  const [turnState, setTurnState] = useState<BidaTurnState>(
    BidaTurnState.AIMING,
  );
  const [lastFoul, setLastFoul] = useState<BidaFoulCode | null>(null);
  const [isBreakShot, setIsBreakShot] = useState(true);
  const [winner, setWinner] = useState<GameWinner | null>(null);
  const [assignedGroups, setAssignedGroups] = useState<{
    [PlayerRole.HOST]: BidaBallType | null;
    [PlayerRole.GUEST]: BidaBallType | null;
  }>({ [PlayerRole.HOST]: null, [PlayerRole.GUEST]: null });

  // Read by the rematch handler, which may be called from an older render.
  const breakerRef = useRef<SeatRole>(PlayerRole.HOST);
  const [breaker, setBreaker] = useState<SeatRole>(PlayerRole.HOST);

  const animFrameRef = useRef<number | null>(null);
  const simulationRef = useRef<BidaSimulation | null>(null);
  // Live physics snapshots for the render loop: while balls roll, the
  // table interpolates between prevBallsRef and liveBallsRef instead of
  // reading React state, so motion is not throttled by re-renders.
  const liveBallsRef = useRef<BidaBall[]>(balls);
  const prevBallsRef = useRef<BidaBall[]>(balls);
  const lastStepAtRef = useRef(0);

  const syncLiveSnapshot = useCallback((next: BidaBall[]) => {
    prevBallsRef.current = next;
    liveBallsRef.current = next;
    lastStepAtRef.current = performance.now();
  }, []);
  const sendEventRef = useRef(sendEvent);
  sendEventRef.current = sendEvent;

  const stateRef = useRef({
    balls,
    currentTurn,
    myRole,
    turnState,
    assignedGroups,
    isBreakShot,
  });
  stateRef.current = {
    balls,
    currentTurn,
    myRole,
    turnState,
    assignedGroups,
    isBreakShot,
  };

  // Events and double releases can arrive before React renders, so the phase
  // is readable at once through stateRef.
  const setPhase = useCallback((nextPhase: BidaTurnState) => {
    stateRef.current.turnState = nextPhase;
    setTurnState(nextPhase);
  }, []);

  // A surrender or a player leaving ends the match outside the rules; a state
  // sync still on its way must not reopen it.
  const isForfeitedRef = useRef(false);
  const isFreshRackRef = useRef(false);

  // Keep stateRef.current.myRole up to date whenever myRole changes
  useEffect(() => {
    stateRef.current.myRole = myRole;
  }, [myRole]);

  const resetGame = useCallback(
    (startingRole: PlayerRole.HOST | PlayerRole.GUEST = PlayerRole.HOST) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      const newRack = createInitialRack();
      setBalls(newRack);
      breakerRef.current = startingRole;
      setBreaker(startingRole);
      isForfeitedRef.current = false;
      setWinner(null);
      setCurrentTurn(startingRole);
      setPhase(BidaTurnState.AIMING);
      setLastFoul(null);
      setIsBreakShot(true);
      setAssignedGroups({ [PlayerRole.HOST]: null, [PlayerRole.GUEST]: null });
      onDismissResultDialog();
      simulationRef.current?.destroy();
      simulationRef.current = createBidaSimulation(newRack);
      syncLiveSnapshot(newRack);
      sounds.playRematchSound();
    },
    [onDismissResultDialog, setPhase, syncLiveSnapshot],
  );

  const startRematch = useCallback(() => {
    const isRepeated = isRepeatedRematch({
      isFreshRack: isFreshRackRef.current,
      turnState: stateRef.current.turnState,
    });
    if (isRepeated) return;
    resetGame(getRematchBreaker(breakerRef.current));
    isFreshRackRef.current = true;
  }, [resetGame]);

  /** Ends the match outside the rules: surrender or opponent gone. */
  const forfeitMatch = useCallback(
    (forfeitWinner: GameWinner) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
      isForfeitedRef.current = true;
      setWinner(forfeitWinner);
      setPhase(BidaTurnState.GAME_OVER);
    },
    [setPhase],
  );

  useEffect(() => {
    simulationRef.current = createBidaSimulation(balls);
    syncLiveSnapshot(balls);
    return () => {
      simulationRef.current?.destroy();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const runPhysicsLoop = useCallback(
    (
      onSettled: (
        stepResult: SimulationStepResult,
        finalBalls: BidaBall[],
      ) => void,
    ) => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      const simulation = simulationRef.current;
      if (!simulation) return;
      const runner = createShotRunner(simulation, liveBallsRef.current);

      const tick = (frameTime: number) => {
        const frame = runner.advance(frameTime);
        if (frame.pocketedIds.length > 0) {
          // The fall animation slides to the pocket centre first; time
          // the pocket sound to the sink phase, not the capture instant.
          window.setTimeout(
            () => sounds.playBidaPocketSound(),
            FALL_PHASE_1_MS,
          );
        }
        if (frame.hasCollisions) sounds.playBallCollisionSound();

        // The renderer blends the two latest snapshots by the time since the
        // last step, which is the frame time minus what is left over.
        prevBallsRef.current = runner.getPreviousBalls();
        liveBallsRef.current = runner.getBalls();
        lastStepAtRef.current = frameTime - frame.leftoverMs;

        // React state is dispatched only once, when the shot settles;
        // while balls roll, the table renders from the live refs.
        if (frame.isSettled) {
          animFrameRef.current = null;
          onSettled(runner.getResult(), runner.getBalls());
        } else {
          animFrameRef.current = requestAnimationFrame(tick);
        }
      };
      animFrameRef.current = requestAnimationFrame(tick);
    },
    [],
  );

  const handleShotSettled = useCallback(
    (stepResult: SimulationStepResult, currentBalls: BidaBall[]) => {
      const activePlayer = stateRef.current.currentTurn;
      const evaluation = evaluate8BallShot({
        isBreakShot: stateRef.current.isBreakShot,
        activePlayer,
        assignedGroups: stateRef.current.assignedGroups,
        stepResult,
        currentBalls,
      });

      setBalls(evaluation.settledBalls);
      syncLiveSnapshot(evaluation.settledBalls);
      setCurrentTurn(evaluation.nextTurn);
      setAssignedGroups(evaluation.assignedGroups);
      setLastFoul(evaluation.foulCode);
      setIsBreakShot(false);
      setWinner(evaluation.winner);
      setPhase(getPhaseAfterShot(evaluation));

      if (simulationRef.current) {
        simulationRef.current.destroy();
        simulationRef.current = createBidaSimulation(evaluation.settledBalls);
      }

      if (evaluation.winner) {
        if (evaluation.winner === (activePlayer as unknown as GameWinner))
          sounds.playWinFanfare();
        else sounds.playLoseTone();
        onShowResultDialog(evaluation.winner);
      } else if (evaluation.foulCode) {
        sounds.playLoseTone();
      }

      if (stateRef.current.myRole === activePlayer) {
        sendEventRef.current({
          type: BidaRealtimeEventType.BIDA_STATE_SYNC,
          payload: buildSyncPayload(
            {
              balls: evaluation.settledBalls,
              currentTurn: evaluation.nextTurn,
              turnState: getPhaseAfterShot(evaluation),
              assignedGroups: evaluation.assignedGroups,
              isBreakShot: false,
              lastFoul: evaluation.foulCode,
              winner: evaluation.winner,
              breaker: breakerRef.current,
            },
            Date.now(),
          ),
        });
      }
    },
    [onShowResultDialog, setPhase, syncLiveSnapshot],
  );

  const applyShot = useCallback(
    (
      _player: PlayerRole.HOST | PlayerRole.GUEST,
      cueAngle: number,
      power: number,
      cueBallX: number,
      cueBallY: number,
      englishX = 0,
      englishY = 0,
    ) => {
      if (stateRef.current.turnState === BidaTurnState.GAME_OVER) return;
      isFreshRackRef.current = false;
      setPhase(BidaTurnState.ROLLING);
      sounds.playCueHitSound();
      setBalls((prev) =>
        prev.map((b) =>
          b.type === BidaBallType.CUE ? { ...b, x: cueBallX, y: cueBallY } : b,
        ),
      );
      syncLiveSnapshot(
        stateRef.current.balls.map((b) =>
          b.type === BidaBallType.CUE ? { ...b, x: cueBallX, y: cueBallY } : b,
        ),
      );

      if (simulationRef.current) {
        simulationRef.current.placeBall(0, cueBallX, cueBallY);
        simulationRef.current.applyShot(cueAngle, power, englishX, englishY);
      }
      runPhysicsLoop(handleShotSettled);
    },
    [runPhysicsLoop, handleShotSettled, setPhase, syncLiveSnapshot],
  );

  const applyAuthoritativeSync = useCallback(
    (payload: {
      balls: BidaBall[];
      currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
      assignedGroups?: {
        [PlayerRole.HOST]: string | null;
        [PlayerRole.GUEST]: string | null;
      };
      winner?: PlayerRole | null;
      foulCode?: BidaFoulCode | null;
      isBallInHand?: boolean;
      isBreakShot?: boolean;
      breaker?: SeatRole;
    }) => {
      if (isForfeitedRef.current) return;
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      const incomingBalls = stopAllBalls(payload.balls);
      setBalls((prev) =>
        incomingBalls.map((b) => {
          const existing = prev.find((p) => p.id === b.id);
          return {
            ...existing,
            ...b,
            id: b.id,
            type:
              b.type ??
              existing?.type ??
              (b.id === 0
                ? BidaBallType.CUE
                : b.id === 8
                  ? BidaBallType.EIGHT_BALL
                  : b.id < 8
                    ? BidaBallType.SOLIDS
                    : BidaBallType.STRIPES),
            color: b.color ?? existing?.color ?? "#ffffff",
          };
        }),
      );
      setCurrentTurn(payload.currentTurn);
      if (payload.breaker) {
        breakerRef.current = payload.breaker;
        setBreaker(payload.breaker);
      }
      const payloadWinner = !payload.winner
        ? null
        : payload.winner === PlayerRole.HOST
          ? GameWinner.HOST
          : GameWinner.GUEST;
      setWinner(payloadWinner);
      setPhase(
        getPhaseAfterShot({
          winner: payloadWinner,
          isBallInHand: payload.isBallInHand,
        }),
      );
      setLastFoul(payload.foulCode ?? null);
      setIsBreakShot(payload.isBreakShot ?? false);

      if (payload.assignedGroups) {
        setAssignedGroups({
          [PlayerRole.HOST]:
            (payload.assignedGroups[PlayerRole.HOST] as BidaBallType) ?? null,
          [PlayerRole.GUEST]:
            (payload.assignedGroups[PlayerRole.GUEST] as BidaBallType) ?? null,
        });
      }
      simulationRef.current?.destroy();
      simulationRef.current = createBidaSimulation(incomingBalls);
      syncLiveSnapshot(
        stateRef.current.balls.map((b) => {
          const incoming = incomingBalls.find((p) => p.id === b.id);
          return incoming ? { ...b, ...incoming } : b;
        }),
      );

      if (payloadWinner) onShowResultDialog(payloadWinner);
    },
    [onShowResultDialog, setPhase, syncLiveSnapshot],
  );

  const fireShot = useCallback(
    (angle: number, power: number, englishX = 0, englishY = 0) => {
      const { turnState: phase } = stateRef.current;
      if (
        phase !== BidaTurnState.AIMING &&
        phase !== BidaTurnState.BALL_IN_HAND
      ) {
        return;
      }
      const cueBall = stateRef.current.balls.find(
        (b) => b.type === BidaBallType.CUE && !b.isPocketed,
      );
      if (!cueBall) return;
      const currentTurnPlayer = stateRef.current.currentTurn;

      applyShot(
        currentTurnPlayer,
        angle,
        power,
        cueBall.x,
        cueBall.y,
        englishX,
        englishY,
      );
      sendEventRef
        .current({
          type: BidaRealtimeEventType.BIDA_SHOT,
          payload: {
            player: currentTurnPlayer,
            cueAngle: angle,
            power,
            cueBallX: cueBall.x,
            cueBallY: cueBall.y,
            englishX,
            englishY,
            timestamp: Date.now(),
          },
        })
        .catch((err) => console.error("Failed to broadcast shot:", err));
    },
    [applyShot],
  );

  return {
    balls,
    liveBallsRef,
    prevBallsRef,
    lastStepAtRef,
    currentTurn,
    turnState,
    lastFoul,
    assignedGroups,
    isBreakShot,
    passTurnTimeout: (nextTurnPlayer: PlayerRole.HOST | PlayerRole.GUEST) => {
      if (stateRef.current.turnState === BidaTurnState.GAME_OVER) return;
      setCurrentTurn(nextTurnPlayer);
      setLastFoul(BidaFoulCode.SHOT_CLOCK);
      setPhase(BidaTurnState.AIMING);
      // Ensure cue ball is unpocketed and active if it was accidentally marked pocketed
      setBalls((prev) =>
        prev.map((b) =>
          b.type === BidaBallType.CUE && b.isPocketed
            ? { ...b, isPocketed: false }
            : b,
        ),
      );
    },
    breaker,
    winner,
    forfeitMatch,
    resetGame,
    startRematch,
    applyShot,
    applyAuthoritativeSync,
    fireShot,
    placeCueBall: (x: number, y: number) => {
      if (stateRef.current.turnState !== BidaTurnState.BALL_IN_HAND) return;
      setBalls((prev) =>
        prev.map((b) =>
          b.type === BidaBallType.CUE
            ? { ...b, x, y, vx: 0, vy: 0, isPocketed: false }
            : b,
        ),
      );
      syncLiveSnapshot(
        stateRef.current.balls.map((b) =>
          b.type === BidaBallType.CUE
            ? { ...b, x, y, vx: 0, vy: 0, isPocketed: false }
            : b,
        ),
      );
      setPhase(BidaTurnState.AIMING);
      if (simulationRef.current) {
        simulationRef.current.placeBall(0, x, y);
      }
    },
  };
}
