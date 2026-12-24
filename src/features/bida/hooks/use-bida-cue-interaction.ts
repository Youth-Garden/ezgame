"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type MouseEvent,
  type PointerEvent,
} from "react";
import { BidaBall, BidaTurnState } from "../types";
import {
  cancelCueInput,
  CueInputEffectType,
  CueInputMode,
  CuePointerKind,
  INITIAL_CUE_INPUT,
  moveOnTable,
  movePowerBar,
  nudgeAim as nudgeCueAim,
  pressPowerBar,
  pressTable,
  releaseKeyCharge,
  releasePowerBar,
  releaseTable,
  setKeyCharge,
  startKeyCharge,
  type CueInputContext,
  type CueInputResult,
  type CuePointer,
} from "../utils/bida-cue-input";
import { screenToTable, type Point } from "../utils/bida-view-transform";

export interface UseBidaCueInteractionParams {
  isVertical: boolean;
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

const RIGHT_BUTTON_MASK = 2;

function toCuePointer(
  event: PointerEvent<HTMLElement>,
  isVertical: boolean,
): CuePointer {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    kind:
      event.pointerType === "mouse"
        ? CuePointerKind.MOUSE
        : CuePointerKind.TOUCH,
    pointerId: event.pointerId,
    point: screenToTable(
      { x: event.clientX - rect.left, y: event.clientY - rect.top },
      rect,
      isVertical,
    ),
  };
}

/** Position along the bar's long side, so it works lying down or upright. */
function toPowerRatio(event: PointerEvent<HTMLElement>): number {
  const rect = event.currentTarget.getBoundingClientRect();
  return rect.width >= rect.height
    ? (event.clientX - rect.left) / rect.width
    : (event.clientY - rect.top) / rect.height;
}

export function useBidaCueInteraction({
  isVertical,
  balls,
  cueBall,
  canPlay,
  turnState,
  onFireShot,
  onPlaceCueBall,
}: UseBidaCueInteractionParams) {
  const [input, setInput] = useState(INITIAL_CUE_INPUT);
  // Several pointer events can arrive before React renders, so handlers read
  // and write the ref; the state copy only drives rendering.
  const inputRef = useRef(INITIAL_CUE_INPUT);
  const spaceChargeIntervalRef = useRef<NodeJS.Timeout | null>(null);

  const context: CueInputContext = { balls, cueBall, canPlay, turnState };

  const apply = ({ state, effect }: CueInputResult) => {
    inputRef.current = state;
    setInput(state);
    if (effect?.type === CueInputEffectType.SHOOT) {
      onFireShot(
        effect.angle,
        effect.power,
        effect.english.x,
        effect.english.y,
      );
    } else if (effect?.type === CueInputEffectType.PLACE_CUE_BALL) {
      onPlaceCueBall?.(effect.point.x, effect.point.y);
    }
  };

  const cancelShot = useCallback(() => {
    if (spaceChargeIntervalRef.current) {
      clearInterval(spaceChargeIntervalRef.current);
      spaceChargeIntervalRef.current = null;
    }
    inputRef.current = cancelCueInput(inputRef.current);
    setInput(inputRef.current);
  }, []);

  useEffect(() => {
    if (!canPlay) return;
    window.addEventListener("blur", cancelShot);
    return () => {
      window.removeEventListener("blur", cancelShot);
      cancelShot();
    };
  }, [canPlay, cancelShot]);

  useEffect(() => {
    const chargeContext = { balls, cueBall, canPlay, turnState };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        cancelShot();
        return;
      }
      if (event.code !== "Space" || !canPlay) return;
      event.preventDefault();
      if (inputRef.current.mode !== CueInputMode.IDLE) return;
      inputRef.current = startKeyCharge(inputRef.current, chargeContext);
      setInput(inputRef.current);
      spaceChargeIntervalRef.current = setInterval(() => {
        inputRef.current = setKeyCharge(
          inputRef.current,
          inputRef.current.power + 2,
        );
        setInput(inputRef.current);
      }, 16);
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (
        event.code !== "Space" ||
        inputRef.current.mode !== CueInputMode.KEY_CHARGING
      ) {
        return;
      }
      event.preventDefault();
      const { state, effect } = releaseKeyCharge(
        inputRef.current,
        chargeContext,
      );
      cancelShot();
      inputRef.current = state;
      setInput(state);
      if (effect?.type === CueInputEffectType.SHOOT) {
        onFireShot(
          effect.angle,
          effect.power,
          effect.english.x,
          effect.english.y,
        );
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
  }, [balls, cueBall, canPlay, turnState, onFireShot, cancelShot]);

  const tableHandlers = {
    onContextMenu: (event: MouseEvent<HTMLElement>) => {
      event.preventDefault();
      cancelShot();
    },
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) {
        cancelShot();
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      apply(
        pressTable(inputRef.current, toCuePointer(event, isVertical), context),
      );
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      // A second mouse button arrives as a move, not as a new press.
      if (event.buttons & RIGHT_BUTTON_MASK) {
        cancelShot();
        return;
      }
      const pointer = toCuePointer(event, isVertical);
      apply({ state: moveOnTable(inputRef.current, pointer, context) });
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) => {
      const pointer = toCuePointer(event, isVertical);
      apply(releaseTable(inputRef.current, pointer, context));
    },
    onPointerCancel: cancelShot,
    onLostPointerCapture: cancelShot,
  };

  const powerBarHandlers = {
    onContextMenu: tableHandlers.onContextMenu,
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) {
        cancelShot();
        return;
      }
      event.currentTarget.setPointerCapture(event.pointerId);
      apply({
        state: pressPowerBar(
          inputRef.current,
          event.pointerId,
          toPowerRatio(event),
          context,
        ),
      });
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      if (event.buttons & RIGHT_BUTTON_MASK) {
        cancelShot();
        return;
      }
      apply({
        state: movePowerBar(
          inputRef.current,
          event.pointerId,
          toPowerRatio(event),
          context,
        ),
      });
    },
    onPointerUp: (event: PointerEvent<HTMLElement>) =>
      apply(releasePowerBar(inputRef.current, event.pointerId, context)),
    onPointerCancel: cancelShot,
    onLostPointerCapture: cancelShot,
  };

  const setEnglish = (english: Point) =>
    apply({ state: { ...inputRef.current, english } });

  const nudgeAim = (steps: number) =>
    apply({ state: nudgeCueAim(inputRef.current, steps, context) });

  return {
    effectiveCueAngle: input.angle,
    power: input.power,
    english: input.english,
    setEnglish,
    isCharging:
      input.mode === CueInputMode.PULLING ||
      input.mode === CueInputMode.POWER_BAR ||
      input.mode === CueInputMode.KEY_CHARGING,
    cancelShot,
    nudgeAim,
    tableHandlers,
    powerBarHandlers,
  };
}

export type BidaPowerBarHandlers = ReturnType<
  typeof useBidaCueInteraction
>["powerBarHandlers"];
