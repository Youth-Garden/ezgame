"use client";

import { useEffect, useRef, type MouseEvent, type TouchEvent } from "react";
import { usePortal } from "@/shared/components/portal";
import { PlayerRole } from "@/shared/types/room";
import { BidaBall, BidaBallType, BidaTurnState } from "../types";
import { useBidaCueInteraction } from "../hooks/use-bida-cue-interaction";
import {
  initThreeBidaScene,
  type ThreeBidaScene,
} from "../utils/bida-3d-scene";
import {
  stepFallingBallsAnimation,
  syncBidaSceneObjects,
  type FallingBallAnimation,
} from "../utils/bida-table-sync";
import { BidaActionBar } from "./bida-action-bar";
import { BidaSpinDialog, type BidaSpinDialogData } from "./bida-spin-dialog";

interface BidaTableProps {
  balls: BidaBall[];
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

export function BidaTable({
  balls,
  isMyTurn,
  turnState,
  myGroup = null,
  isVertical = false,
  isOpponentOnline = false,
  onFireShot,
  onPlaceCueBall,
}: BidaTableProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const threeSceneRef = useRef<ThreeBidaScene | null>(null);
  const fallingBallsRef = useRef<Map<number, FallingBallAnimation>>(new Map());
  const prevPocketedRef = useRef<Map<number, boolean>>(new Map());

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

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const threeScene = initThreeBidaScene(container, isVertical);
    threeSceneRef.current = threeScene;

    const handleResize = () => {
      if (!container || !threeScene.renderer) return;
      const width = container.clientWidth;
      const height = container.clientHeight;
      threeScene.renderer.setSize(width, height);
      threeScene.camera.aspect = width / height;

      const targetW = isVertical ? 540 : 940;
      const targetH = isVertical ? 940 : 540;
      const fovRad = (threeScene.camera.fov * Math.PI) / 180;
      const zByH = targetH / 2 / Math.tan(fovRad / 2);
      const zByW = targetW / 2 / (Math.tan(fovRad / 2) * (width / height));
      threeScene.camera.position.z = Math.max(zByH, zByW) * 1.02;
      threeScene.camera.updateProjectionMatrix();
    };

    window.addEventListener("resize", handleResize);

    let animationFrameId: number;
    const renderLoop = () => {
      stepFallingBallsAnimation(
        threeScene,
        fallingBallsRef.current,
        performance.now(),
      );
      threeScene.renderer.render(threeScene.scene, threeScene.camera);
      animationFrameId = requestAnimationFrame(renderLoop);
    };
    animationFrameId = requestAnimationFrame(renderLoop);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      threeScene.destroy();
      threeSceneRef.current = null;
    };
  }, [isVertical]);

  useEffect(() => {
    const scene = threeSceneRef.current;
    if (!scene) return;

    syncBidaSceneObjects({
      scene,
      balls,
      cueBall,
      cueAngle: effectiveCueAngle,
      power,
      english,
      canPlay,
      myGroup,
      fallingBalls: fallingBallsRef.current,
      prevPocketed: prevPocketedRef.current,
    });
  }, [balls, cueBall, effectiveCueAngle, power, english, canPlay, myGroup]);

  const handleOpenSpinModal = () => {
    presentSpinDialog({
      initialEnglish: english,
      onApply: (newEnglish) => setEnglish(newEnglish),
    });
  };

  return (
    <div className="relative w-full flex flex-col items-center select-none">
      {/* 3D Viewport Table Container */}
      <div
        ref={containerRef}
        className={`relative w-full rounded-3xl overflow-hidden bg-neutral-950 shadow-2xl transition-all duration-300 ${
          canPlay ? "cursor-crosshair" : "cursor-not-allowed"
        } touch-none ${
          isVertical
            ? "max-w-[620px] aspect-[440/840]"
            : "max-w-[1360px] aspect-[840/440]"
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
      />

      {/* Floating 8-Ball Pool Sleek Action Bar */}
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
