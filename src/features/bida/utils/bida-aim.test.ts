import { describe, it, expect } from "bun:test";
import {
  calculateTargetTrajectory,
  computeAimGuides,
  type AimPoint,
} from "./bida-aim";
import { createPoolSimulation } from "./bida-engine";
import { BALL_RADIUS, POCKETS } from "./bida-physics";
import { BidaBall, BidaBallType } from "../types";

function makeBall(
  id: number,
  x: number,
  y: number,
  opts: Partial<BidaBall> = {},
): BidaBall {
  return {
    id,
    type: id === 0 ? BidaBallType.CUE : BidaBallType.SOLIDS,
    x,
    y,
    vx: 0,
    vy: 0,
    radius: BALL_RADIUS,
    color: "#ffffff",
    isPocketed: false,
    ...opts,
  };
}

function pathLength(points: AimPoint[]): number {
  let total = 0;
  for (let idx = 1; idx < points.length; idx++) {
    total += Math.hypot(
      points[idx].x - points[idx - 1].x,
      points[idx].y - points[idx - 1].y,
    );
  }
  return total;
}

const POCKET_GREEN = "#22c55e";

describe("bida-aim pocket prediction", () => {
  it("target ball hugging the corner pocket is predicted into the pocket and drops in the simulation", () => {
    const pocket = POCKETS[0]; // top-left corner
    const diag = Math.SQRT1_2;
    // Target centre sits in the pocket jaw, 30 px from the pocket centre.
    const target = makeBall(1, pocket.x + 30 * diag, pocket.y + 30 * diag);
    const dirToPocket = { x: -diag, y: -diag };
    const ghost = {
      x: target.x - dirToPocket.x * BALL_RADIUS * 2,
      y: target.y - dirToPocket.y * BALL_RADIUS * 2,
    };
    const cue = makeBall(
      0,
      ghost.x - dirToPocket.x * 60,
      ghost.y - dirToPocket.y * 60,
    );
    const angle = Math.atan2(dirToPocket.y, dirToPocket.x);

    const trajectory = calculateTargetTrajectory(
      target.x,
      target.y,
      dirToPocket.x,
      dirToPocket.y,
      200,
    );
    expect(trajectory.isPocket).toBe(true);

    const guides = computeAimGuides({
      cueBall: cue,
      cueAngle: angle,
      power: 60,
      englishX: 0,
      englishY: 0,
      balls: [cue, target],
    });
    expect(guides.targetGuide).not.toBeNull();
    expect(guides.targetGuide?.color).toBe(POCKET_GREEN);
    const guidePoints = guides.targetGuide?.points ?? [];
    const lastPoint = guidePoints[guidePoints.length - 1];
    expect(
      Math.hypot(lastPoint.x - pocket.x, lastPoint.y - pocket.y),
    ).toBeLessThan(1.5);

    // The deterministic engine agrees: the target ball drops.
    const simBalls = [
      makeBall(0, cue.x, cue.y),
      makeBall(1, target.x, target.y),
    ];
    const sim = createPoolSimulation(simBalls);
    sim.applyShot(angle, 60, 0, 0);
    const pocketed: number[] = [];
    for (let stepIdx = 0; stepIdx < 300; stepIdx++) {
      pocketed.push(...sim.step().pocketedIds);
    }
    expect(pocketed).toContain(1);
  });

  it("main aim line passes through the corner pocket mouth instead of stopping at an invisible wall", () => {
    const pocket = POCKETS[0];
    const cue = makeBall(0, 300, 300);
    const angle = Math.atan2(pocket.y - cue.y, pocket.x - cue.x);

    const guides = computeAimGuides({
      cueBall: cue,
      cueAngle: angle,
      power: 60,
      englishX: 0,
      englishY: 0,
      balls: [cue],
    });
    // The old rectangle raycast stopped at the cushion line (x = 76.3);
    // the line must now run all the way into the pocket centre.
    expect(
      Math.hypot(
        guides.aimLine.end.x - pocket.x,
        guides.aimLine.end.y - pocket.y,
      ),
    ).toBeLessThan(1.5);

    const simBalls = [makeBall(0, 300, 300)];
    const sim = createPoolSimulation(simBalls);
    sim.applyShot(angle, 60, 0, 0);
    const pocketed: number[] = [];
    for (let stepIdx = 0; stepIdx < 240 && pocketed.length === 0; stepIdx++) {
      pocketed.push(...sim.step().pocketedIds);
    }
    expect(pocketed).toContain(0);
  });
});

describe("bida-aim cue ball path prediction", () => {
  // Cut shot: target at (500, 220) driven along +x, cue arriving at ~58
  // degrees to the collision normal so the tangent direction is (0, -1).
  const targetPos = { x: 500, y: 220 };
  const ghostPos = { x: targetPos.x - BALL_RADIUS * 2, y: targetPos.y };
  const rawAimDir = { x: 0.85, y: -0.524 };
  const aimLen = Math.hypot(rawAimDir.x, rawAimDir.y);
  const aimDir = { x: rawAimDir.x / aimLen, y: rawAimDir.y / aimLen };
  const cuePos = {
    x: ghostPos.x - aimDir.x * 86,
    y: ghostPos.y - aimDir.y * 86,
  };
  const cueAngle = Math.atan2(aimDir.y, aimDir.x);
  const shotPower = 55;

  function aimDisplacement(englishY: number): AimPoint {
    const cue = makeBall(0, cuePos.x, cuePos.y);
    const target = makeBall(1, targetPos.x, targetPos.y);
    const guides = computeAimGuides({
      cueBall: cue,
      cueAngle,
      power: shotPower,
      englishX: 0,
      englishY,
      balls: [cue, target],
    });
    expect(guides.cueTangent).not.toBeNull();
    const points = guides.cueTangent?.points ?? [];
    const first = points[0];
    const last = points[points.length - 1];
    return { x: last.x - first.x, y: last.y - first.y };
  }

  function simDisplacement(englishY: number): AimPoint {
    const balls = [
      makeBall(0, cuePos.x, cuePos.y),
      makeBall(1, targetPos.x, targetPos.y),
    ];
    const sim = createPoolSimulation(balls);
    sim.applyShot(cueAngle, shotPower, 0, englishY);
    let contactPos: AimPoint | null = null;
    let stepsAfterContact = 0;
    for (let stepIdx = 0; stepIdx < 300 && stepsAfterContact < 30; stepIdx++) {
      sim.step();
      sim.syncBallPositions(balls);
      if (!contactPos) {
        if (Math.hypot(balls[1].vx, balls[1].vy) > 0.01) {
          contactPos = { x: balls[0].x, y: balls[0].y };
        }
      } else {
        stepsAfterContact++;
      }
    }
    expect(contactPos).not.toBeNull();
    const origin = contactPos ?? { x: 0, y: 0 };
    return { x: balls[0].x - origin.x, y: balls[0].y - origin.y };
  }

  it("follow, stun and draw produce visibly different cue paths matching the simulation", () => {
    const follow = aimDisplacement(1);
    const stun = aimDisplacement(0);
    const draw = aimDisplacement(-1);

    // Along the collision normal (+x): follow pushes forward, draw pulls back.
    expect(follow.x).toBeGreaterThan(stun.x + 8);
    expect(stun.x).toBeGreaterThan(draw.x + 8);
    expect(draw.x).toBeLessThan(0);
    // Stun runs out mostly along the tangent (0, -1).
    expect(-stun.y).toBeGreaterThan(2.5 * Math.abs(stun.x));

    // The deterministic engine shows the same ordering.
    const simFollow = simDisplacement(1);
    const simStun = simDisplacement(0);
    const simDraw = simDisplacement(-1);
    expect(simFollow.x).toBeGreaterThan(simStun.x);
    expect(simStun.x).toBeGreaterThan(simDraw.x);
    expect(simDraw.x).toBeLessThan(0);
  });

  it("a steep cut shot gets a shorter target guide than a straight shot at the same power", () => {
    const straightCue = makeBall(0, 300, 220);
    const straightTarget = makeBall(1, 500, 220);
    const straight = computeAimGuides({
      cueBall: straightCue,
      cueAngle: 0,
      power: 60,
      englishX: 0,
      englishY: 0,
      balls: [straightCue, straightTarget],
    });

    const normal = { x: 0.8, y: -0.6 };
    const cutGhost = {
      x: 500 - normal.x * BALL_RADIUS * 2,
      y: 220 - normal.y * BALL_RADIUS * 2,
    };
    const rotate = 0.96; // ~55 degrees of cut
    const cutAimDir = {
      x: normal.x * Math.cos(rotate) - normal.y * Math.sin(rotate),
      y: normal.x * Math.sin(rotate) + normal.y * Math.cos(rotate),
    };
    const cutCue = makeBall(
      0,
      cutGhost.x - cutAimDir.x * 150,
      cutGhost.y - cutAimDir.y * 150,
    );
    const cutTarget = makeBall(1, 500, 220);
    const cut = computeAimGuides({
      cueBall: cutCue,
      cueAngle: Math.atan2(cutAimDir.y, cutAimDir.x),
      power: 60,
      englishX: 0,
      englishY: 0,
      balls: [cutCue, cutTarget],
    });

    expect(straight.targetGuide).not.toBeNull();
    expect(cut.targetGuide).not.toBeNull();
    const straightLen = pathLength(straight.targetGuide?.points ?? []);
    const cutLen = pathLength(cut.targetGuide?.points ?? []);
    expect(cutLen).toBeLessThan(straightLen * 0.8);
  });
});
