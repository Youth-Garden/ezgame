import { describe, expect, it } from "bun:test";
import { PocketId } from "../types/match";
import { raycastTable } from "./bida-aim";
import { PLAY_AREA, POCKETS } from "./bida-physics";
import {
  CORNER_FREE_WIDTH,
  JAW_CONTACT_DISTANCE,
  JAW_TIPS,
  SIDE_FREE_WIDTH,
} from "./bida-rails";
import { createBalls, playSubsteps } from "./physics-test-kit";

/** Direction into the open side of a pocket, and the middle of its jaws. */
function describePocket(pocketId: PocketId) {
  const pocket = POCKETS.find((candidate) => candidate.id === pocketId)!;
  const isSide = pocket.x === 420;
  const angle = Math.atan2(
    Math.sign(pocket.y - 220),
    isSide ? 0 : Math.sign(pocket.x - 420),
  );
  const jaws = [...JAW_TIPS]
    .sort(
      (first, second) =>
        Math.hypot(first.x - pocket.x, first.y - pocket.y) -
        Math.hypot(second.x - pocket.x, second.y - pocket.y),
    )
    .slice(0, 2);
  return {
    angle,
    middle: {
      x: (jaws[0].x + jaws[1].x) / 2,
      y: (jaws[0].y + jaws[1].y) / 2,
    },
    halfWidth: (isSide ? SIDE_FREE_WIDTH : CORNER_FREE_WIDTH) / 2,
  };
}

/** Rolls the cue ball at a pocket, `offset` units beside its middle line. */
function rollInto(pocketId: PocketId, offset: number, power: number) {
  const { angle, middle } = describePocket(pocketId);
  const start = {
    x: middle.x - 120 * Math.cos(angle) - offset * Math.sin(angle),
    y: middle.y - 120 * Math.sin(angle) + offset * Math.cos(angle),
  };
  const { report } = playSubsteps(
    createBalls([{ id: 0, ...start }]),
    {
      angle,
      power,
      spinY: 0.8,
    },
    () => {},
  );
  return report;
}

describe("pocket jaws", () => {
  it.each(Object.values(PocketId))(
    "AC-34: a slow accurate ball drops into %s without touching a jaw",
    (pocketId) => {
      const { halfWidth } = describePocket(pocketId);
      for (const share of [-0.9, -0.5, 0, 0.5, 0.9]) {
        const report = rollInto(pocketId, share * halfWidth, 14);
        expect(report.pocketed).toEqual([{ ballId: 0, pocket: pocketId }]);
        expect(report.cushionContacts).toEqual([]);
      }
    },
  );

  it.each([PocketId.TOP_LEFT, PocketId.BOTTOM_RIGHT])(
    "AC-34: an off-line fast ball can rattle out of %s",
    (pocketId) => {
      let rattledOut = 0;
      for (let offset = 7; offset <= 20; offset += 0.25) {
        const report = rollInto(pocketId, offset, 90);
        const [first, second] = report.cushionContacts;
        const hasHitBothJaws =
          first !== undefined &&
          second !== undefined &&
          first.side !== second.side &&
          report.impacts[1].step - report.impacts[0].step <= 4;
        if (hasHitBothJaws && report.pocketed.length === 0) rattledOut += 1;
      }
      expect(rattledOut).toBeGreaterThan(0);
    },
  );

  it("AC-34: the rebound turns gradually around the end of a cushion", () => {
    const jaw = JAW_TIPS.find((tip) => tip.y < PLAY_AREA.top && tip.x > 300)!;
    // Straight at the top cushion, from its straight part to the pocket. A
    // round end of radius r sends a ball that is d past its centre along the
    // normal, which is tilted by asin(d / r).
    let previousTilt = 0;
    for (let past = -4; past <= 8; past += 1) {
      let tilt: number | null = null;
      playSubsteps(
        createBalls([{ id: 0, x: jaw.x + past, y: 80 }]),
        { angle: -Math.PI / 2, power: 20, spinY: 0.8 },
        (frame) => {
          const cue = frame.get(0)!;
          if (tilt === null && Math.abs(cue.vx) + Math.max(cue.vy, 0) > 1e-6) {
            tilt = Math.atan2(cue.vx, cue.vy);
          }
        },
        { maxSteps: 20 },
      );
      expect(tilt).not.toBeNull();
      if (past <= 0) expect(Math.abs(tilt!)).toBeLessThan(1e-6);
      else expect(tilt!).toBeGreaterThan(previousTilt);
      expect(tilt! - previousTilt).toBeLessThan(0.25);
      previousTilt = tilt!;
    }
    expect(previousTilt).toBeGreaterThan(Math.asin(8 / JAW_CONTACT_DISTANCE));
  });

  it("AC-34: the aim guide meets a jaw where the engine does", () => {
    let checked = 0;
    for (const jaw of JAW_TIPS) {
      for (const miss of [-10, -5, 5, 10]) {
        const start = { x: 420, y: 220 };
        const towardJaw = Math.atan2(jaw.y - start.y, jaw.x - start.x);
        const distance = Math.hypot(jaw.x - start.x, jaw.y - start.y);
        const angle = towardJaw + Math.asin(miss / distance);
        const hit = raycastTable(
          start.x,
          start.y,
          Math.cos(angle),
          Math.sin(angle),
          2000,
        )!;
        let hasTurned = false;
        let last = start;
        let headingX = 0;
        playSubsteps(
          createBalls([{ id: 0, ...start }]),
          { angle, power: 60, spinY: 0.8 },
          (frame) => {
            const cue = frame.get(0)!;
            headingX = cue.vx * Math.cos(angle) + cue.vy * Math.sin(angle);
            const speed = Math.hypot(cue.vx, cue.vy);
            if (hasTurned || cue.pocketed) return;
            if (headingX < speed * 0.9999) hasTurned = true;
            else last = { x: cue.x, y: cue.y };
          },
          { maxSteps: 120 },
        );
        if (hit.kind !== "cushion") continue;
        expect(hasTurned).toBe(true);
        // One substep at 990 units/s is 4.1 units.
        expect(
          Math.hypot(hit.point.x - last.x, hit.point.y - last.y),
        ).toBeLessThan(4.2);
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(20);
  });
});
