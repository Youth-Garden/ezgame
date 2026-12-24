"use client";

import {
  useEffect,
  useRef,
  type MouseEvent,
  type RefObject,
  type TouchEvent,
} from "react";
import { usePortal } from "@/shared/components/portal";
import { PlayerRole } from "@/shared/types/room";
import { BidaBall, BidaBallType, BidaTurnState } from "../types";
import { useBidaCueInteraction } from "../hooks/use-bida-cue-interaction";
import { POCKETS } from "../utils/bida-physics";
import { computeAimGuides } from "../utils/bida-aim";
import {
  VIEW_WIDTH,
  VIEW_HEIGHT,
  TABLE_BLEED,
  createTableCanvas,
  drawAimGuides,
  drawBall,
  drawCue,
  drawFallingBall,
  FALL_PHASE_2_MS,
  type FallingBallAnimation,
} from "../utils/bida-2d-render";
import { BidaActionBar } from "./bida-action-bar";
import { BidaSpinDialog, type BidaSpinDialogData } from "./bida-spin-dialog";

interface BidaTable2DProps {
  balls: BidaBall[];
  liveBallsRef?: RefObject<BidaBall[]>;
  prevBallsRef?: RefObject<BidaBall[]>;
  lastStepAtRef?: RefObject<number>;
  isMyTurn: boolean;
  turnState: BidaTurnState;
  currentRole: PlayerRole;
  myGroup?: BidaBallType | null;
  isVertical?: boolean;
  isOpponentOnline?: boolean;
  onFireShot: (
    angle: number,
    power: number,
    englishX?: number,
    englishY?: number,
  ) => void;
  onPlaceCueBall?: (x: number, y: number) => void;
}

interface FrameState {
  balls: BidaBall[];
  liveBallsRef: RefObject<BidaBall[]> | undefined;
  prevBallsRef: RefObject<BidaBall[]> | undefined;
  lastStepAtRef: RefObject<number> | undefined;
  cueBall: BidaBall | undefined;
  cueAngle: number;
  power: number;
  english: { x: number; y: number };
  canPlay: boolean;
  myGroup: BidaBallType | null | undefined;
  isVertical: boolean;
}

/** Builds the two-phase fall into the nearest pocket; the slide phase grows slightly with the distance the ball still has to travel to the centre. */
function createFallingAnimation(
  ball: BidaBall,
  startX: number,
  startY: number,
  now: number,
): FallingBallAnimation {
  let closestPocket = POCKETS[0];
  let minDistance = Infinity;
  POCKETS.forEach((pocket) => {
    const distance = Math.hypot(ball.x - pocket.x, ball.y - pocket.y);
    if (distance < minDistance) {
      minDistance = distance;
      closestPocket = pocket;
    }
  });
  const slideDistance = Math.hypot(
    closestPocket.x - startX,
    closestPocket.y - startY,
  );
  const phase1Duration = Math.round(
    Math.min(135, Math.max(95, 90 + slideDistance * 1.2)),
  );
  return {
    ballId: ball.id,
    ball,
    startX,
    startY,
    pocketX: closestPocket.x,
    pocketY: closestPocket.y,
    pocketRadius: closestPocket.radius,
    phase1Duration,
    startTime: now,
    duration: phase1Duration + FALL_PHASE_2_MS,
  };
}

export function BidaTable2D({
  balls,
  liveBallsRef,
  prevBallsRef,
  lastStepAtRef,
  isMyTurn,
  turnState,
  myGroup = null,
  isVertical = false,
  isOpponentOnline = false,
  onFireShot,
  onPlaceCueBall,
}: BidaTable2DProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const tableCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fallingBallsRef = useRef<Map<number, FallingBallAnimation>>(new Map());
  const prevPocketedRef = useRef<Map<number, boolean>>(new Map());
  const prevPositionsRef = useRef<Map<number, { x: number; y: number }>>(
    new Map(),
  );
  const livePrevPositionsRef = useRef<Map<number, { x: number; y: number }>>(
    new Map(),
  );
  const lastSignatureRef = useRef("");
  const frameStateRef = useRef<FrameState | null>(null);

  const [presentSpinDialog] = usePortal<BidaSpinDialogData>(BidaSpinDialog);

  const cueBall = balls.find(
    (ball) => ball.type === BidaBallType.CUE && !ball.isPocketed,
  );
  const canPlay =
    isMyTurn &&
    isOpponentOnline &&
    (turnState === BidaTurnState.AIMING ||
      turnState === BidaTurnState.BALL_IN_HAND);

  const {
    effectiveCueAngle,
    power,
    english,
    setEnglish,
    isCharging,
    cancelShot,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  } = useBidaCueInteraction({
    containerRef,
    balls,
    cueBall,
    canPlay,
    turnState,
    onFireShot,
    onPlaceCueBall,
  });

  frameStateRef.current = {
    balls,
    liveBallsRef,
    prevBallsRef,
    lastStepAtRef,
    cueBall,
    cueAngle: effectiveCueAngle,
    power,
    english,
    canPlay,
    myGroup,
    isVertical,
  };

  useEffect(() => {
    const falling = fallingBallsRef.current;
    const prevPocketed = prevPocketedRef.current;
    const prevPositions = prevPositionsRef.current;
    balls.forEach((ball) => {
      const prev = prevPositions.get(ball.id);
      prevPositions.set(ball.id, { x: ball.x, y: ball.y });

      const wasPocketed = prevPocketed.get(ball.id) ?? false;
      if (ball.isPocketed) {
        if (!wasPocketed) {
          falling.set(
            ball.id,
            createFallingAnimation(
              ball,
              prev?.x ?? ball.x,
              prev?.y ?? ball.y,
              performance.now(),
            ),
          );
          prevPocketed.set(ball.id, true);
        }
      } else {
        prevPocketed.set(ball.id, false);
        falling.delete(ball.id);
      }
    });
  }, [balls]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    if (!tableCanvasRef.current) {
      tableCanvasRef.current = createTableCanvas();
    }
    const tableCanvas = tableCanvasRef.current;

    let animationFrameId = 0;
    const draw = (now: number) => {
      animationFrameId = requestAnimationFrame(draw);
      const state = frameStateRef.current;
      if (!state) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssWidth = container.clientWidth;
      const cssHeight = container.clientHeight;
      if (cssWidth === 0 || cssHeight === 0) return;
      const backingWidth = Math.max(1, Math.round(cssWidth * dpr));
      const backingHeight = Math.max(1, Math.round(cssHeight * dpr));
      const resized =
        canvas.width !== backingWidth || canvas.height !== backingHeight;
      if (resized) {
        canvas.width = backingWidth;
        canvas.height = backingHeight;
      }

      const falling = fallingBallsRef.current;

      // Start fall animations from the live physics snapshot so a ball
      // drops at the moment it is pocketed, not when React state settles.
      const liveBalls = state.liveBallsRef?.current;
      if (liveBalls) {
        const prevPocketed = prevPocketedRef.current;
        const livePrevPositions = livePrevPositionsRef.current;
        liveBalls.forEach((ball) => {
          const lastPos = livePrevPositions.get(ball.id);
          livePrevPositions.set(ball.id, { x: ball.x, y: ball.y });
          if (!ball.isPocketed || (prevPocketed.get(ball.id) ?? false)) {
            return;
          }
          falling.set(
            ball.id,
            createFallingAnimation(
              ball,
              lastPos?.x ?? ball.x,
              lastPos?.y ?? ball.y,
              now,
            ),
          );
          prevPocketed.set(ball.id, true);
        });
      }

      // Interpolate between the two most recent physics steps: rendering
      // runs one step behind, blended by the elapsed fraction of a step,
      // so motion stays smooth on 120Hz+ displays.
      let displayBalls = state.balls;
      const prevBalls = state.prevBallsRef?.current;
      const lastStepAt = state.lastStepAtRef?.current ?? 0;
      if (liveBalls && prevBalls && lastStepAt > 0 && now - lastStepAt < 150) {
        const alpha = Math.min(
          1,
          Math.max(0, (now - lastStepAt) / (1000 / 60)),
        );
        if (alpha >= 1) {
          displayBalls = liveBalls;
        } else {
          const prevById = new Map(prevBalls.map((b) => [b.id, b]));
          displayBalls = liveBalls.map((ball) => {
            const prevBall = prevById.get(ball.id);
            if (!prevBall || ball.isPocketed) return ball;
            return {
              ...ball,
              x: prevBall.x + (ball.x - prevBall.x) * alpha,
              y: prevBall.y + (ball.y - prevBall.y) * alpha,
            };
          });
        }
      }

      const signature = buildSignature(state, displayBalls, falling.size > 0);
      if (
        !resized &&
        signature === lastSignatureRef.current &&
        falling.size === 0
      ) {
        return;
      }
      lastSignatureRef.current = signature;

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, cssWidth, cssHeight);
      const scale = state.isVertical
        ? Math.min(cssWidth / VIEW_HEIGHT, cssHeight / VIEW_WIDTH)
        : Math.min(cssWidth / VIEW_WIDTH, cssHeight / VIEW_HEIGHT);
      ctx.translate(cssWidth / 2, cssHeight / 2);
      ctx.scale(scale, scale);
      if (state.isVertical) ctx.rotate(Math.PI / 2);
      ctx.translate(-VIEW_WIDTH / 2, -VIEW_HEIGHT / 2);

      ctx.drawImage(
        tableCanvas,
        -TABLE_BLEED,
        -TABLE_BLEED,
        VIEW_WIDTH + TABLE_BLEED * 2,
        VIEW_HEIGHT + TABLE_BLEED * 2,
      );

      if (state.cueBall && state.canPlay) {
        drawCue(ctx, state.cueBall, state.cueAngle, state.power, state.english);
        drawAimGuides(
          ctx,
          computeAimGuides({
            cueBall: state.cueBall,
            cueAngle: state.cueAngle,
            power: state.power,
            englishX: state.english.x,
            englishY: state.english.y,
            balls: state.balls,
            myGroup: state.myGroup ?? null,
          }),
          state.cueBall,
        );
      }

      displayBalls.forEach((ball) => {
        if (ball.isPocketed || falling.has(ball.id)) return;
        drawBall(ctx, ball);
      });

      falling.forEach((anim, ballId) => {
        if (now - anim.startTime >= anim.duration) {
          falling.delete(ballId);
          return;
        }
        drawFallingBall(ctx, anim, now);
      });
    };
    animationFrameId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(animationFrameId);
  }, []);

  const handleOpenSpinModal = () => {
    presentSpinDialog({
      initialEnglish: english,
      onApply: (newEnglish) => setEnglish(newEnglish),
    });
  };

  return (
    <div className="relative w-full flex flex-col items-center select-none">
      <div
        ref={containerRef}
        className={`relative w-full rounded-3xl overflow-hidden bg-neutral-950 shadow-[0_28px_55px_-12px_rgba(2,6,23,0.5)] transition-all duration-300 ${
          canPlay ? "cursor-crosshair" : "cursor-not-allowed"
        } touch-none ${
          isVertical
            ? "max-w-[620px] aspect-[540/940]"
            : "max-w-[1360px] aspect-[940/540]"
        }`}
        onContextMenu={(event) => {
          event.preventDefault();
          cancelShot();
        }}
        onMouseDown={(event: MouseEvent<HTMLDivElement>) => {
          if (event.button === 2) {
            cancelShot();
            return;
          }
          handlePointerDown(event.clientX, event.clientY);
        }}
        onMouseMove={(event: MouseEvent<HTMLDivElement>) =>
          handlePointerMove(event.clientX, event.clientY)
        }
        onMouseUp={handlePointerUp}
        onTouchStart={(event: TouchEvent<HTMLDivElement>) => {
          const touch = event.touches[0];
          if (touch) handlePointerDown(touch.clientX, touch.clientY);
        }}
        onTouchMove={(event: TouchEvent<HTMLDivElement>) => {
          const touch = event.touches[0];
          if (touch) handlePointerMove(touch.clientX, touch.clientY);
        }}
        onTouchEnd={handlePointerUp}
      >
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
      </div>

      <div className="w-full max-w-[1360px] flex justify-center">
        <BidaActionBar
          isOpponentOnline={isOpponentOnline}
          isMyTurn={isMyTurn}
          turnState={turnState}
          isDragging={isCharging}
          power={power}
          english={english}
          onOpenSpinModal={handleOpenSpinModal}
          onCancelShot={cancelShot}
        />
      </div>
    </div>
  );
}

function buildSignature(
  state: FrameState,
  displayBalls: BidaBall[],
  hasFalling: boolean,
): string {
  const balls = displayBalls
    .map(
      (ball) =>
        `${ball.id}:${ball.x.toFixed(1)},${ball.y.toFixed(1)},${ball.isPocketed ? 1 : 0}`,
    )
    .join(";");
  return [
    balls,
    state.cueAngle.toFixed(4),
    state.power.toFixed(2),
    state.english.x.toFixed(3),
    state.english.y.toFixed(3),
    state.canPlay ? 1 : 0,
    state.myGroup ?? "",
    state.isVertical ? 1 : 0,
    hasFalling ? 1 : 0,
  ].join("|");
}
