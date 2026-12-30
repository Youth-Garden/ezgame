import { describe, expect, it } from "bun:test";
import { BidaTurnState } from "../types";
import {
  cancelCueInput,
  CueInputEffectType,
  CueInputMode,
  CuePointerKind,
  FINE_AIM_STEP_DEGREES,
  FULL_POWER_PULL,
  INITIAL_CUE_INPUT,
  movePowerBar,
  moveOnTable,
  nudgeAim,
  pressPowerBar,
  pressTable,
  releaseKeyCharge,
  releasePowerBar,
  releaseTable,
  startKeyCharge,
  type CueInputContext,
  type CueInputState,
  type CuePointer,
} from "./bida-cue-input";
import { createInitialRack } from "./bida-physics";
import { createPoolSimulation } from "./bida-engine";
import type { Point } from "./bida-view-transform";

const balls = createInitialRack();
const cueBall = balls[0];
const context: CueInputContext = {
  balls,
  cueBall,
  canPlay: true,
  turnState: BidaTurnState.AIMING,
};
const inHand = { ...context, turnState: BidaTurnState.BALL_IN_HAND };

const pointer = (
  kind: CuePointerKind,
  point: Point,
  pointerId = 1,
): CuePointer => ({ kind, pointerId, point });
const angleTo = (point: Point) =>
  Math.atan2(point.y - cueBall.y, point.x - cueBall.x);

/** Presses at the first point, moves through the rest, releases at the last. */
function drag(
  kind: CuePointerKind,
  points: Point[],
  input: CueInputContext = context,
  start: CueInputState = INITIAL_CUE_INPUT,
) {
  let { state, effect } = pressTable(start, pointer(kind, points[0]), input);
  for (const point of points.slice(1)) {
    state = moveOnTable(state, pointer(kind, point), input);
  }
  const beforeRelease = state;
  const released = releaseTable(state, pointer(kind, points.at(-1)!), input);
  effect = released.effect ?? effect;
  return { state: released.state, beforeRelease, effect };
}

function shootWithPowerBar(state: CueInputState, ratio: number) {
  const pressed = pressPowerBar(state, 7, 0, context);
  const moved = movePowerBar(pressed, 7, ratio, context);
  return releasePowerBar(moved, 7, context);
}

describe("touch input (AC-37, AC-38)", () => {
  it("dragging on the table turns the aim and never shoots", () => {
    const end = { x: 640, y: 330 };
    const result = drag(CuePointerKind.TOUCH, [
      { x: 500, y: 120 },
      { x: 560, y: 200 },
      end,
    ]);

    expect(result.beforeRelease.mode).toBe(CueInputMode.AIMING);
    expect(result.beforeRelease.power).toBe(0);
    expect(result.state.angle).toBeCloseTo(angleTo(end), 10);
    expect(result.effect).toBeUndefined();
  });

  it("a tap aims at that point", () => {
    const point = { x: 600, y: 90 };
    const result = drag(CuePointerKind.TOUCH, [point]);
    expect(result.state.angle).toBeCloseTo(angleTo(point), 10);
    expect(result.effect).toBeUndefined();
  });

  it("a tap places the cue ball in hand, a drag still aims", () => {
    const spot = { x: 300, y: 300 };
    expect(drag(CuePointerKind.TOUCH, [spot], inHand).effect).toEqual({
      type: CueInputEffectType.PLACE_CUE_BALL,
      point: spot,
    });
    const dragged = drag(
      CuePointerKind.TOUCH,
      [spot, { x: 400, y: 350 }],
      inHand,
    );
    expect(dragged.effect).toBeUndefined();
    expect(dragged.state.angle).toBeCloseTo(angleTo({ x: 400, y: 350 }), 10);
  });

  it("does not place the cue ball on another ball", () => {
    const rackBall = { x: balls[1].x, y: balls[1].y };
    expect(
      drag(CuePointerKind.TOUCH, [rackBall], inHand).effect,
    ).toBeUndefined();
  });

  it("the power bar shoots a share of its length and cancels at zero", () => {
    const aimed = { ...INITIAL_CUE_INPUT, angle: 0.4 };
    expect(shootWithPowerBar(aimed, 0.65).effect).toEqual({
      type: CueInputEffectType.SHOOT,
      angle: 0.4,
      power: 65,
      english: { x: 0, y: 0 },
    });
    expect(shootWithPowerBar(aimed, 1.4).effect).toMatchObject({ power: 100 });

    const pressed = pressPowerBar(aimed, 7, 0, context);
    const pulled = movePowerBar(pressed, 7, 0.8, context);
    const returned = movePowerBar(pulled, 7, 0, context);
    expect(releasePowerBar(returned, 7, context).effect).toBeUndefined();
  });

  it("tapping the middle of the power bar does not shoot", () => {
    const pressed = pressPowerBar(INITIAL_CUE_INPUT, 7, 0.5, context);
    expect(releasePowerBar(pressed, 7, context).effect).toBeUndefined();
  });

  it("fine adjustment turns the aim by one step", () => {
    const nudged = nudgeAim(INITIAL_CUE_INPUT, 1, context);
    expect(nudged.angle).toBeCloseTo((FINE_AIM_STEP_DEGREES * Math.PI) / 180);
    expect(nudgeAim(nudged, -1, context).angle).toBeCloseTo(0);
  });
});

describe("spin (AC-42)", () => {
  const spun = { ...INITIAL_CUE_INPUT, english: { x: 0.5, y: -0.6 } };

  it("is used by the shot and returns to the centre afterwards", () => {
    const { state, effect } = shootWithPowerBar(spun, 0.5);
    expect(effect).toMatchObject({ english: { x: 0.5, y: -0.6 } });
    expect(state.english).toEqual({ x: 0, y: 0 });
  });

  it("survives a cancelled shot", () => {
    expect(shootWithPowerBar(spun, 0).state.english).toEqual(spun.english);
  });
});

describe("Space charge (AC-40)", () => {
  const chargeFor = (milliseconds: number) =>
    releaseKeyCharge(
      startKeyCharge(INITIAL_CUE_INPUT, 1000, context),
      1000 + milliseconds,
      context,
    ).effect;

  it("depends on how long the key is held, not on renders in between", () => {
    expect(chargeFor(400)).toMatchObject({ power: 50 });
    expect(chargeFor(5000)).toMatchObject({ power: 100 });
  });

  it("a quick press does not shoot", () => {
    expect(chargeFor(10)).toBeUndefined();
  });
});

describe("mouse input (AC-39)", () => {
  it("aims by moving and shoots by pulling back along the aim", () => {
    const target = { x: 600, y: 320 };
    const aimed = moveOnTable(
      INITIAL_CUE_INPUT,
      pointer(CuePointerKind.MOUSE, target),
      context,
    );
    const angle = angleTo(target);
    const pulledTo = {
      x: target.x - Math.cos(angle) * FULL_POWER_PULL * 0.4,
      y: target.y - Math.sin(angle) * FULL_POWER_PULL * 0.4,
    };
    const { effect } = drag(
      CuePointerKind.MOUSE,
      [target, pulledTo],
      context,
      aimed,
    );
    expect(effect?.type).toBe(CueInputEffectType.SHOOT);
    if (effect?.type !== CueInputEffectType.SHOOT) return;
    expect(effect.angle).toBeCloseTo(angle, 10);
    expect(effect.power).toBeCloseTo(40, 8);
  });
});

describe("mouse and touch agree (AC-41)", () => {
  it("the same aim point and power give the same shot and final table", () => {
    const target = { x: 575, y: 226 };
    const byMouse = shootWithPowerBar(
      moveOnTable(
        INITIAL_CUE_INPUT,
        pointer(CuePointerKind.MOUSE, target),
        context,
      ),
      0.8,
    ).effect;
    const byTouch = shootWithPowerBar(
      drag(CuePointerKind.TOUCH, [{ x: 400, y: 100 }, target]).state,
      0.8,
    ).effect;
    expect(byMouse?.type).toBe(CueInputEffectType.SHOOT);
    expect(byTouch).toEqual(byMouse);

    const finalTable = (effect: typeof byMouse) => {
      if (effect?.type !== CueInputEffectType.SHOOT) return null;
      const table = createInitialRack();
      const simulation = createPoolSimulation(table);
      simulation.applyShot(effect.angle, effect.power);
      let steps = 0;
      while (simulation.step().isStillMoving && steps < 1200) steps += 1;
      simulation.syncBallPositions(table);
      return table;
    };
    expect(finalTable(byTouch)).toEqual(finalTable(byMouse));
  });
});

describe("interrupted input (AC-45)", () => {
  it("cancelling keeps the aim and never shoots", () => {
    const charged: CueInputState = {
      ...INITIAL_CUE_INPUT,
      mode: CueInputMode.POWER_BAR,
      pointerId: 7,
      angle: 1.1,
      power: 90,
      hasMoved: true,
    };
    const cancelled = cancelCueInput(charged);
    expect(cancelled).toEqual({ ...INITIAL_CUE_INPUT, angle: 1.1 });
    expect(releasePowerBar(cancelled, 7, context).effect).toBeUndefined();
  });

  it("a second finger cancels a charge", () => {
    const pressed = pressPowerBar(INITIAL_CUE_INPUT, 7, 0, context);
    const charged = movePowerBar(pressed, 7, 0.9, context);
    const touched = pressTable(
      charged,
      pointer(CuePointerKind.TOUCH, { x: 300, y: 300 }, 8),
      context,
    ).state;
    expect(touched.mode).toBe(CueInputMode.IDLE);
    expect(releasePowerBar(touched, 7, context).effect).toBeUndefined();
  });

  it("losing the turn while charging does not shoot", () => {
    const locked = { ...context, canPlay: false };
    const pressed = pressPowerBar(INITIAL_CUE_INPUT, 7, 0, context);
    const charged = movePowerBar(pressed, 7, 0.9, context);
    expect(releasePowerBar(charged, 7, locked).effect).toBeUndefined();
  });
});
