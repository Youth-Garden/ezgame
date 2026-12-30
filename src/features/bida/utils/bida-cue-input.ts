import { BidaTurnState, type BidaBall } from "../types";
import { BALL_RADIUS, PLAY_AREA } from "./bida-physics";
import type { Point } from "./bida-view-transform";

export enum CueInputMode {
  IDLE = "IDLE",
  AIMING = "AIMING",
  PULLING = "PULLING",
  POWER_BAR = "POWER_BAR",
  KEY_CHARGING = "KEY_CHARGING",
}

export enum CuePointerKind {
  MOUSE = "MOUSE",
  TOUCH = "TOUCH",
}

export enum CueInputEffectType {
  SHOOT = "SHOOT",
  PLACE_CUE_BALL = "PLACE_CUE_BALL",
}

export type CueInputEffect =
  | {
      type: CueInputEffectType.SHOOT;
      angle: number;
      power: number;
      english: Point;
    }
  | { type: CueInputEffectType.PLACE_CUE_BALL; point: Point };

export interface CueInputState {
  mode: CueInputMode;
  angle: number;
  power: number;
  /** Chosen contact point on the cue ball, inside the unit disc. */
  english: Point;
  pointerId: number | null;
  pressPoint: Point | null;
  pressRatio: number;
  hasMoved: boolean;
  chargeStartedAt: number;
}

export interface CueInputContext {
  balls: BidaBall[];
  cueBall: Point | undefined;
  canPlay: boolean;
  turnState: BidaTurnState;
}

/** A pointer already converted to table units, so both orientations match. */
export interface CuePointer {
  kind: CuePointerKind;
  pointerId: number;
  point: Point;
}

export interface CueInputResult {
  state: CueInputState;
  effect?: CueInputEffect;
}

export const MIN_SHOT_POWER = 2;
export const FINE_AIM_STEP_DEGREES = 0.25;
/** Pull-back for full power, in table units (120 px on the 720 px table). */
export const FULL_POWER_PULL = 157;
/** Holding Space this long gives full power. */
const FULL_CHARGE_MS = 800;
/** A touch that travels less than this is a tap, in table units. */
const TAP_SLOP = 12;
/** A press on the power bar only arms after this share of its length. */
const POWER_BAR_SLOP = 0.03;
/** Presses this close to the cue ball never move it. */
const PLACEMENT_DEAD_ZONE = 45;

export const INITIAL_CUE_INPUT: CueInputState = {
  mode: CueInputMode.IDLE,
  angle: 0,
  power: 0,
  english: { x: 0, y: 0 },
  pointerId: null,
  pressPoint: null,
  pressRatio: 0,
  hasMoved: false,
  chargeStartedAt: 0,
};

const distanceBetween = (from: Point, to: Point) =>
  Math.hypot(to.x - from.x, to.y - from.y);

const clampPower = (power: number) => Math.min(100, Math.max(0, power));

export function isCueBallPlacementLegal(
  point: Point,
  balls: BidaBall[],
): boolean {
  const margin = BALL_RADIUS * 1.5;
  if (
    point.x < PLAY_AREA.left + margin ||
    point.x > PLAY_AREA.right - margin ||
    point.y < PLAY_AREA.top + margin ||
    point.y > PLAY_AREA.bottom - margin
  ) {
    return false;
  }
  return !balls.some(
    (ball) =>
      ball.id !== 0 &&
      !ball.isPocketed &&
      distanceBetween(point, ball) < BALL_RADIUS * 2.2,
  );
}

function canPlaceAt(point: Point, context: CueInputContext): boolean {
  return (
    context.turnState === BidaTurnState.BALL_IN_HAND &&
    context.cueBall !== undefined &&
    distanceBetween(point, context.cueBall) > PLACEMENT_DEAD_ZONE &&
    isCueBallPlacementLegal(point, context.balls)
  );
}

function aimAt(
  state: CueInputState,
  point: Point,
  cueBall: Point,
): CueInputState {
  // The direction is meaningless while the pointer is on the cue ball.
  if (distanceBetween(cueBall, point) < BALL_RADIUS) return state;
  return {
    ...state,
    angle: Math.atan2(point.y - cueBall.y, point.x - cueBall.x),
  };
}

/** Drops any press or charge without shooting; aim and spin are kept. */
export function cancelCueInput(state: CueInputState): CueInputState {
  if (state.mode === CueInputMode.IDLE) return state;
  return {
    ...INITIAL_CUE_INPUT,
    angle: state.angle,
    english: state.english,
  };
}

function releaseShot(
  state: CueInputState,
  context: CueInputContext,
): CueInputResult {
  const nextState = cancelCueInput(state);
  if (!context.canPlay || state.power <= MIN_SHOT_POWER) {
    return { state: nextState };
  }
  return {
    state: { ...nextState, english: INITIAL_CUE_INPUT.english },
    effect: {
      type: CueInputEffectType.SHOOT,
      angle: state.angle,
      power: state.power,
      english: state.english,
    },
  };
}

export function pressTable(
  state: CueInputState,
  { kind, pointerId, point }: CuePointer,
  context: CueInputContext,
): CueInputResult {
  if (!context.canPlay || !context.cueBall) return { state };
  if (state.mode !== CueInputMode.IDLE) {
    const isSecondFinger = state.pointerId !== pointerId;
    return {
      state:
        isSecondFinger && state.mode !== CueInputMode.AIMING
          ? cancelCueInput(state)
          : state,
    };
  }
  // A finger has no hover: it aims first and shoots with the power bar.
  const isTouch = kind === CuePointerKind.TOUCH;
  if (!isTouch && canPlaceAt(point, context)) {
    return {
      state,
      effect: { type: CueInputEffectType.PLACE_CUE_BALL, point },
    };
  }
  return {
    state: {
      ...state,
      mode: isTouch ? CueInputMode.AIMING : CueInputMode.PULLING,
      pointerId,
      pressPoint: point,
      hasMoved: false,
      power: 0,
    },
  };
}

export function moveOnTable(
  state: CueInputState,
  { kind, pointerId, point }: CuePointer,
  context: CueInputContext,
): CueInputState {
  if (!context.canPlay || !context.cueBall) return cancelCueInput(state);
  if (state.mode === CueInputMode.IDLE) {
    return kind === CuePointerKind.MOUSE
      ? aimAt(state, point, context.cueBall)
      : state;
  }
  if (state.pointerId !== pointerId || !state.pressPoint) return state;

  if (state.mode === CueInputMode.AIMING) {
    if (!state.hasMoved && distanceBetween(state.pressPoint, point) < TAP_SLOP)
      return state;
    return aimAt({ ...state, hasMoved: true }, point, context.cueBall);
  }
  if (state.mode === CueInputMode.PULLING) {
    const pull = -(
      (point.x - state.pressPoint.x) * Math.cos(state.angle) +
      (point.y - state.pressPoint.y) * Math.sin(state.angle)
    );
    return { ...state, power: clampPower((pull / FULL_POWER_PULL) * 100) };
  }
  return state;
}

export function releaseTable(
  state: CueInputState,
  { pointerId, point }: CuePointer,
  context: CueInputContext,
): CueInputResult {
  if (state.pointerId !== pointerId) return { state };
  if (state.mode === CueInputMode.PULLING) return releaseShot(state, context);
  if (state.mode !== CueInputMode.AIMING) return { state };

  const nextState = cancelCueInput(state);
  if (state.hasMoved || !context.canPlay || !context.cueBall) {
    return { state: nextState };
  }
  if (canPlaceAt(point, context)) {
    return {
      state: nextState,
      effect: { type: CueInputEffectType.PLACE_CUE_BALL, point },
    };
  }
  return { state: aimAt(nextState, point, context.cueBall) };
}

/** `ratio` is the position along the power bar, 0 at the start and 1 at the end. */
export function pressPowerBar(
  state: CueInputState,
  pointerId: number,
  ratio: number,
  context: CueInputContext,
): CueInputState {
  if (!context.canPlay || !context.cueBall) return state;
  if (state.mode === CueInputMode.AIMING) return state;
  if (state.mode !== CueInputMode.IDLE) return cancelCueInput(state);
  return {
    ...state,
    mode: CueInputMode.POWER_BAR,
    pointerId,
    pressRatio: ratio,
    hasMoved: false,
    power: 0,
  };
}

export function movePowerBar(
  state: CueInputState,
  pointerId: number,
  ratio: number,
  context: CueInputContext,
): CueInputState {
  if (state.mode !== CueInputMode.POWER_BAR || state.pointerId !== pointerId) {
    return state;
  }
  if (!context.canPlay) return cancelCueInput(state);
  if (!state.hasMoved && Math.abs(ratio - state.pressRatio) < POWER_BAR_SLOP) {
    return state;
  }
  return { ...state, hasMoved: true, power: clampPower(ratio * 100) };
}

export function releasePowerBar(
  state: CueInputState,
  pointerId: number,
  context: CueInputContext,
): CueInputResult {
  if (state.mode !== CueInputMode.POWER_BAR || state.pointerId !== pointerId) {
    return { state };
  }
  return releaseShot(state, context);
}

export function nudgeAim(
  state: CueInputState,
  steps: number,
  context: CueInputContext,
): CueInputState {
  if (!context.canPlay || state.mode !== CueInputMode.IDLE) return state;
  return {
    ...state,
    angle: state.angle + (steps * FINE_AIM_STEP_DEGREES * Math.PI) / 180,
  };
}

/** Times are in milliseconds from any one monotonic clock. */
export function startKeyCharge(
  state: CueInputState,
  now: number,
  context: CueInputContext,
): CueInputState {
  if (
    !context.canPlay ||
    !context.cueBall ||
    state.mode !== CueInputMode.IDLE
  ) {
    return state;
  }
  return {
    ...state,
    mode: CueInputMode.KEY_CHARGING,
    power: 0,
    chargeStartedAt: now,
  };
}

/**
 * Power follows the time the key was held, so a missed or late tick changes
 * only what is shown, never the shot.
 */
export function tickKeyCharge(
  state: CueInputState,
  now: number,
): CueInputState {
  if (state.mode !== CueInputMode.KEY_CHARGING) return state;
  const heldMs = now - state.chargeStartedAt;
  return { ...state, power: clampPower((heldMs / FULL_CHARGE_MS) * 100) };
}

export function releaseKeyCharge(
  state: CueInputState,
  now: number,
  context: CueInputContext,
): CueInputResult {
  if (state.mode !== CueInputMode.KEY_CHARGING) return { state };
  return releaseShot(tickKeyCharge(state, now), context);
}
