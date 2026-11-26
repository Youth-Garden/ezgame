"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from "react";
import { BidaBall, BidaTurnState } from "../types";
import {
  BALL_RADIUS,
  CUSHION_HEIGHT,
  CUSHION_WIDTH,
  TABLE_HEIGHT,
  TABLE_WIDTH,
} from "../utils/bida-physics";

export interface UseBidaCueInteractionParams {
  containerRef: RefObject<HTMLDivElement | null>;
  balls: BidaBall[];
  cueBall: BidaBall | undefined;
  canPlay: boolean;
  turnState: BidaTurnState;
  onFireShot: (
    angle: number,
    power: number,
    englishX?: number,
    englishY?: number,
  ) => void;
  onPlaceCueBall?: (x: number, y: number) => void;
}

export function useBidaCueInteraction({
  containerRef,
  balls,
  cueBall,
  canPlay,
  turnState,
  onFireShot,
  onPlaceCueBall,
}: UseBidaCueInteractionParams) {
  const [cueAngle, setCueAngle] = useState(0);
  const [power, setPower] = useState(0);
  const [english, setEnglish] = useState({ x: 0, y: 0 });
  const [isCharging, setIsCharging] = useState(false);

  const isDraggingRef = useRef(false);
  const isSpaceChargingRef = useRef(false);
  const spaceChargeIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const dragStartPosRef = useRef({ x: 0, y: 0 });
  const lockedAngleRef = useRef(0);
  const powerRef = useRef(0);

  const cancelShot = useCallback(() => {
    isDraggingRef.current = false;
    isSpaceChargingRef.current = false;
    setIsCharging(false);
    if (spaceChargeIntervalRef.current) {
      clearInterval(spaceChargeIntervalRef.current);
      spaceChargeIntervalRef.current = null;
    }
    powerRef.current = 0;
    setPower(0);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        cancelShot();
        return;
      }

      if (
        event.code === "Space" &&
        canPlay &&
        !isDraggingRef.current &&
        !isSpaceChargingRef.current
      ) {
        event.preventDefault();
        isSpaceChargingRef.current = true;
        setIsCharging(true);
        lockedAngleRef.current = cueAngle;
        powerRef.current = 0;
        setPower(0);

        spaceChargeIntervalRef.current = setInterval(() => {
          powerRef.current = Math.min(100, powerRef.current + 2);
          setPower(powerRef.current);
        }, 16);
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code === "Space" && isSpaceChargingRef.current) {
        event.preventDefault();
        isSpaceChargingRef.current = false;
        setIsCharging(false);
        if (spaceChargeIntervalRef.current) {
          clearInterval(spaceChargeIntervalRef.current);
          spaceChargeIntervalRef.current = null;
        }

        const shotPower = powerRef.current;
        if (shotPower > 2 && canPlay) {
          onFireShot(lockedAngleRef.current, shotPower, english.x, english.y);
        }
        powerRef.current = 0;
        setPower(0);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
      if (spaceChargeIntervalRef.current) {
        clearInterval(spaceChargeIntervalRef.current);
      }
    };
  }, [canPlay, cueAngle, english, onFireShot, cancelShot]);

  const handlePointerDown = useCallback(
    (clientX: number, clientY: number) => {
      if (!canPlay || !cueBall || isSpaceChargingRef.current) return;

      const container = containerRef.current;
      if (
        turnState === BidaTurnState.BALL_IN_HAND &&
        container &&
        onPlaceCueBall
      ) {
        const rect = container.getBoundingClientRect();
        const pointerX = (clientX - rect.left) * (TABLE_WIDTH / rect.width);
        const pointerY = (clientY - rect.top) * (TABLE_HEIGHT / rect.height);
        const distanceToCue = Math.hypot(
          pointerX - cueBall.x,
          pointerY - cueBall.y,
        );

        if (distanceToCue > 45) {
          const minX = CUSHION_WIDTH + BALL_RADIUS * 1.5;
          const maxX = TABLE_WIDTH - CUSHION_WIDTH - BALL_RADIUS * 1.5;
          const minY = CUSHION_HEIGHT + BALL_RADIUS * 1.5;
          const maxY = TABLE_HEIGHT - CUSHION_HEIGHT - BALL_RADIUS * 1.5;

          if (
            pointerX >= minX &&
            pointerX <= maxX &&
            pointerY >= minY &&
            pointerY <= maxY
          ) {
            const hasOverlap = balls.some(
              (ball) =>
                ball.id !== 0 &&
                !ball.isPocketed &&
                Math.hypot(pointerX - ball.x, pointerY - ball.y) <
                  BALL_RADIUS * 2.2,
            );
            if (!hasOverlap) {
              onPlaceCueBall(pointerX, pointerY);
              return;
            }
          }
        }
      }

      isDraggingRef.current = true;
      setIsCharging(true);
      dragStartPosRef.current = { x: clientX, y: clientY };
      lockedAngleRef.current = cueAngle;
      powerRef.current = 0;
      setPower(0);
    },
    [
      canPlay,
      cueBall,
      containerRef,
      turnState,
      onPlaceCueBall,
      balls,
      cueAngle,
    ],
  );

  const handlePointerMove = useCallback(
    (clientX: number, clientY: number) => {
      if (!cueBall || !canPlay || isSpaceChargingRef.current) return;
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();

      if (!isDraggingRef.current) {
        const pointerX = clientX - rect.left;
        const pointerY = clientY - rect.top;
        const scaleX = TABLE_WIDTH / rect.width;
        const scaleY = TABLE_HEIGHT / rect.height;
        const deltaX = pointerX - cueBall.x / scaleX;
        const deltaY = pointerY - cueBall.y / scaleY;
        setCueAngle(Math.atan2(deltaY, deltaX));
      } else {
        const deltaX = clientX - dragStartPosRef.current.x;
        const deltaY = clientY - dragStartPosRef.current.y;
        const aimDirX = Math.cos(lockedAngleRef.current);
        const aimDirY = Math.sin(lockedAngleRef.current);
        const pullAlongAim = -(deltaX * aimDirX + deltaY * aimDirY);
        const dragDistance = Math.max(
          0,
          pullAlongAim > 0 ? pullAlongAim : Math.hypot(deltaX, deltaY),
        );

        if (dragDistance < 8 && powerRef.current > 0) {
          powerRef.current = 0;
          setPower(0);
          return;
        }

        const calculatedPower = Math.min(
          100,
          Math.max(0, (dragDistance / 120) * 100),
        );
        powerRef.current = calculatedPower;
        setPower(calculatedPower);
      }
    },
    [cueBall, canPlay, containerRef],
  );

  const handlePointerUp = useCallback(() => {
    if (!isDraggingRef.current) return;
    isDraggingRef.current = false;
    setIsCharging(false);

    const shotPower = powerRef.current;
    if (shotPower > 2 && canPlay) {
      onFireShot(lockedAngleRef.current, shotPower, english.x, english.y);
    }
    powerRef.current = 0;
    setPower(0);
  }, [canPlay, onFireShot, english]);

  useEffect(() => {
    const handleGlobalMouseMove = (event: globalThis.MouseEvent) => {
      if (!isDraggingRef.current) return;
      handlePointerMove(event.clientX, event.clientY);
    };

    const handleGlobalTouchMove = (event: globalThis.TouchEvent) => {
      if (!isDraggingRef.current) return;
      const touch = event.touches[0];
      if (touch) {
        handlePointerMove(touch.clientX, touch.clientY);
      }
    };

    const handleGlobalUp = () => {
      if (isDraggingRef.current) {
        handlePointerUp();
      }
    };

    window.addEventListener("mousemove", handleGlobalMouseMove);
    window.addEventListener("mouseup", handleGlobalUp);
    window.addEventListener("touchmove", handleGlobalTouchMove, {
      passive: true,
    });
    window.addEventListener("touchend", handleGlobalUp);

    return () => {
      window.removeEventListener("mousemove", handleGlobalMouseMove);
      window.removeEventListener("mouseup", handleGlobalUp);
      window.removeEventListener("touchmove", handleGlobalTouchMove);
      window.removeEventListener("touchend", handleGlobalUp);
    };
  }, [handlePointerMove, handlePointerUp]);

  return {
    effectiveCueAngle: isCharging ? lockedAngleRef.current : cueAngle,
    power,
    english,
    setEnglish,
    isCharging,
    cancelShot,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
  };
}
