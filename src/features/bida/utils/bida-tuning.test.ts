import { describe, it, expect } from "bun:test";
import { createPoolSimulation, type PoolSimulation } from "./bida-engine";
import {
  BALL_RADIUS,
  PLAY_AREA,
  POCKETS,
  createInitialRack,
} from "./bida-physics";
import { BidaBall, BidaBallType } from "../types";

/**
 * Game-feel tuning guards for BIDA_PHYSICS_CONSTANTS. Each test replays a
 * standard shot against the deterministic engine and asserts the measured
 * behaviour stays inside the feel window the constants were tuned to
 * (Đợt 4). If a retune moves a number outside its window, this file is the
 * place that should fail first.
 */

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

const speed = (b: BidaBall) => Math.hypot(b.vx, b.vy) * 60;
const TABLE_LEN = PLAY_AREA.right - PLAY_AREA.left;

interface RunResult {
  steps: number;
  pocketed: Set<number>;
  paths: Map<number, number>;
}

function runSim(
  sim: PoolSimulation,
  balls: BidaBall[],
  maxSteps: number,
  hook?: (balls: BidaBall[]) => void,
): RunResult {
  const pocketed = new Set<number>();
  const paths = new Map<number, number>();
  const last = new Map<number, { x: number; y: number }>();
  balls.forEach((b) => {
    paths.set(b.id, 0);
    last.set(b.id, { x: b.x, y: b.y });
  });
  let steps = 0;
  for (let i = 0; i < maxSteps; i++) {
    const result = sim.step();
    result.pocketedIds.forEach((id) => pocketed.add(id));
    sim.syncBallPositions(balls);
    steps = i + 1;
    for (const b of balls) {
      if (pocketed.has(b.id)) continue;
      const l = last.get(b.id)!;
      paths.set(
        b.id,
        (paths.get(b.id) ?? 0) + Math.hypot(b.x - l.x, b.y - l.y),
      );
      l.x = b.x;
      l.y = b.y;
    }
    hook?.(balls);
    if (!result.isStillMoving) break;
  }
  return { steps, pocketed, paths };
}

function freeRoll(power: number) {
  const balls = [makeBall(0, 420, 220)];
  const sim = createPoolSimulation(balls);
  sim.applyShot(0, power, 0, 0);
  const res = runSim(sim, balls, 1800);
  return {
    time_s: res.steps / 60,
    pathPct: ((res.paths.get(0) ?? 0) / TABLE_LEN) * 100,
    pathPx: res.paths.get(0) ?? 0,
  };
}

/**
 * Head-on shot (200 px gap, power 60) aimed so the target drops into the
 * top-right corner pocket and cannot bounce back into the cue ball; returns
 * the cue ball's post-contact travel along the shot direction, frozen when
 * the cue ball stops (or is pocketed).
 */
function headOnToPocket(englishY: number) {
  const pocket = POCKETS[2];
  const target = { x: 680, y: 120 };
  const dv = { x: pocket.x - target.x, y: pocket.y - target.y };
  const dl = Math.hypot(dv.x, dv.y);
  const dir = { x: dv.x / dl, y: dv.y / dl };
  const cueStart = {
    x: target.x - dir.x * (200 + 2 * BALL_RADIUS),
    y: target.y - dir.y * (200 + 2 * BALL_RADIUS),
  };
  const balls = [
    makeBall(0, cueStart.x, cueStart.y),
    makeBall(1, target.x, target.y),
  ];
  const sim = createPoolSimulation(balls);
  sim.applyShot(Math.atan2(dir.y, dir.x), 60, 0, englishY);
  let contact = false;
  let contactPos = { x: 0, y: 0 };
  let cuePath = 0;
  let cuePathAtContact = 0;
  let frozenAlong: number | null = null;
  let frozenPath = 0;
  let lastX = cueStart.x;
  let lastY = cueStart.y;
  const res = runSim(sim, balls, 1800, (bs) => {
    const cue = bs[0];
    cuePath += Math.hypot(cue.x - lastX, cue.y - lastY);
    lastX = cue.x;
    lastY = cue.y;
    if (!contact && speed(bs[1]) > 1) {
      contact = true;
      cuePathAtContact = cuePath;
      contactPos = { x: cue.x, y: cue.y };
    }
    if (contact && frozenAlong === null && speed(cue) === 0) {
      frozenAlong =
        (cue.x - contactPos.x) * dir.x + (cue.y - contactPos.y) * dir.y;
      frozenPath = cuePath - cuePathAtContact;
    }
  });
  if (frozenAlong === null) {
    frozenAlong =
      (balls[0].x - contactPos.x) * dir.x + (balls[0].y - contactPos.y) * dir.y;
    frozenPath = cuePath - cuePathAtContact;
  }
  return {
    contact,
    cueAlong: frozenAlong,
    cuePath: frozenPath,
    targetPocketed: res.pocketed.has(1),
    cuePocketed: res.pocketed.has(0),
  };
}

describe("bida tuning: free rolls", () => {
  it("power 40 roll runs 60-85% of the table length in ~2.5-4 s", () => {
    const roll = freeRoll(40);
    expect(roll.pathPct).toBeGreaterThanOrEqual(60);
    expect(roll.pathPct).toBeLessThanOrEqual(85);
    expect(roll.time_s).toBeGreaterThanOrEqual(2.35);
    expect(roll.time_s).toBeLessThanOrEqual(4);
  });

  it("power 15 slow roll still travels at least ~25% of the table", () => {
    const roll = freeRoll(15);
    expect(roll.pathPx).toBeGreaterThanOrEqual(170);
    expect(roll.time_s).toBeGreaterThanOrEqual(0.8);
  });
});

describe("bida tuning: cue ball control at 200 px / power 60", () => {
  it("stun (centre hit): cue ball drifts forward at least 40 px, target drops", () => {
    const shot = headOnToPocket(0);
    expect(shot.contact).toBe(true);
    expect(shot.targetPocketed).toBe(true);
    expect(shot.cueAlong).toBeGreaterThanOrEqual(40);
  });

  it("follow (max top english): cue ball follows at least 60 px", () => {
    const shot = headOnToPocket(1);
    expect(shot.targetPocketed).toBe(true);
    // The cue ball follows the target into the pocket on this line; its
    // travel is then bounded by the pocket, which still proves follow.
    expect(shot.cueAlong).toBeGreaterThanOrEqual(60);
  });

  it("draw (max bottom english): cue ball pulls back at least 60 px", () => {
    const shot = headOnToPocket(-1);
    expect(shot.targetPocketed).toBe(true);
    expect(shot.cueAlong).toBeLessThanOrEqual(-60);
  });

  it("stun on a 30-degree cut: cue ball runs along the tangent line", () => {
    const target = { x: 500, y: 220 };
    const d = { x: Math.cos(-Math.PI / 6), y: Math.sin(-Math.PI / 6) };
    const ghost = {
      x: target.x - 2 * BALL_RADIUS * d.x,
      y: target.y - 2 * BALL_RADIUS * d.y,
    };
    const cueStart = { x: ghost.x - 200, y: ghost.y };
    const balls = [
      makeBall(0, cueStart.x, cueStart.y),
      makeBall(1, target.x, target.y),
    ];
    const sim = createPoolSimulation(balls);
    sim.applyShot(0, 60, 0, 0);
    const tangent = { x: -d.y, y: d.x };
    let contact = false;
    let contactPos = { x: 0, y: 0 };
    let tangentDisp: number | null = null;
    runSim(sim, balls, 1800, (bs) => {
      if (!contact && speed(bs[1]) > 1) {
        contact = true;
        contactPos = { x: bs[0].x, y: bs[0].y };
      }
      if (contact && tangentDisp === null && speed(bs[0]) === 0) {
        tangentDisp =
          (bs[0].x - contactPos.x) * tangent.x +
          (bs[0].y - contactPos.y) * tangent.y;
      }
    });
    if (tangentDisp === null) {
      tangentDisp =
        (balls[0].x - contactPos.x) * tangent.x +
        (balls[0].y - contactPos.y) * tangent.y;
    }
    expect(contact).toBe(true);
    expect(tangentDisp).toBeGreaterThanOrEqual(40);
  });
});

describe("bida tuning: cushions, break, throw, pockets", () => {
  it("cushion rebound keeps 75-85% of the incoming speed", () => {
    const balls = [makeBall(0, 300, 220)];
    const sim = createPoolSimulation(balls);
    sim.applyShot(-Math.PI / 2, 50, 0, 0.8);
    let prevVy = 0;
    let ratio = -1;
    runSim(sim, balls, 1800, (bs) => {
      const vy = bs[0].vy * 60;
      if (ratio < 0 && prevVy < -1 && vy > 0) ratio = Math.abs(vy / prevVy);
      prevVy = vy;
    });
    expect(ratio).toBeGreaterThanOrEqual(0.75);
    expect(ratio).toBeLessThanOrEqual(0.85);
  });

  it("break: balls scatter across the table and settle within ~6 s", () => {
    const balls = createInitialRack();
    const sim = createPoolSimulation(balls);
    sim.applyShot(0, 100, 0, 0);
    const res = runSim(sim, balls, 2400);
    expect(res.steps / 60).toBeLessThanOrEqual(6);
    expect(
      balls.filter((b) => (res.paths.get(b.id) ?? 0) > 50).length,
    ).toBeGreaterThanOrEqual(8);
    const inPlay = balls.filter((b) => !res.pocketed.has(b.id));
    const xs = inPlay.map((b) => b.x);
    expect(Math.max(...xs) - Math.min(...xs)).toBeGreaterThanOrEqual(450);
  });

  it("thin cut (~70 deg): throw deflects the target by at most ~10 px", () => {
    const target = { x: 500, y: 220 };
    const angle = (-70 * Math.PI) / 180;
    const d = { x: Math.cos(angle), y: Math.sin(angle) };
    const ghost = {
      x: target.x - 2 * BALL_RADIUS * d.x,
      y: target.y - 2 * BALL_RADIUS * d.y,
    };
    const balls = [
      makeBall(0, ghost.x - 200, ghost.y),
      makeBall(1, target.x, target.y),
    ];
    const sim = createPoolSimulation(balls);
    sim.applyShot(0, 60, 0, 0);
    let lateralAt100: number | null = null;
    runSim(sim, balls, 1800, (bs) => {
      const tb = bs[1];
      const rel = { x: tb.x - target.x, y: tb.y - target.y };
      const along = rel.x * d.x + rel.y * d.y;
      const lateral = rel.x * d.y - rel.y * d.x;
      if (lateralAt100 === null && along >= 100) {
        lateralAt100 = Math.abs(lateral);
      }
    });
    expect(lateralAt100).not.toBeNull();
    expect(lateralAt100!).toBeLessThanOrEqual(10);
  });

  it("a ball rolling along the cushion line drops into the corner pocket", () => {
    const balls = [makeBall(0, 300, PLAY_AREA.top + BALL_RADIUS)];
    const sim = createPoolSimulation(balls);
    sim.applyShot(Math.PI, 22, 0, 0.8);
    const res = runSim(sim, balls, 1800);
    expect(res.pocketed.has(0)).toBe(true);
  });

  it("slow balls grazing the side-pocket mouth are not swallowed", () => {
    const tc = POCKETS[1];
    const rolling = [makeBall(0, 300, PLAY_AREA.top + BALL_RADIUS)];
    const simRolling = createPoolSimulation(rolling);
    simRolling.applyShot(0, 18, 0, 0.8);
    const resRolling = runSim(simRolling, rolling, 1800);
    expect(resRolling.pocketed.has(0)).toBe(false);
    expect(rolling[0].x).toBeGreaterThan(600);

    const resting = [makeBall(1, tc.x + 25, tc.y + 20)];
    const simResting = createPoolSimulation(resting);
    const resResting = runSim(simResting, resting, 120);
    expect(resResting.pocketed.has(1)).toBe(false);

    const overHole = [makeBall(1, tc.x, tc.y + 12)];
    const simOverHole = createPoolSimulation(overHole);
    const resOverHole = runSim(simOverHole, overHole, 120);
    expect(resOverHole.pocketed.has(1)).toBe(true);
  });
});
