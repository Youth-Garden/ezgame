import { describe, expect, it } from "bun:test";
import { PlayerRole } from "@/shared/types/room";
import { MatchActionType, type PendingShot } from "../../types/match";
import { MAX_SHOT_STEPS, STEP_MS } from "../bida-shot-runner";
import { simulateShot } from "./engine-shot";
import { expectAccepted } from "./match-driver-fixtures";
import { createMatch } from "./match-machine";
import { createShotPlayback } from "./shot-playback";

function createBreakShot(power = 90, angle = 0.01): PendingShot {
  const match = createMatch(PlayerRole.HOST);
  const rolling = expectAccepted(match, {
    type: MatchActionType.SHOOT,
    seat: match.turn,
    angle,
    power,
    spinX: 0,
    spinY: 0,
  });
  if (!rolling.pendingShot) throw new Error("No shot is pending");
  return rolling.pendingShot;
}

function playAt(shot: PendingShot, displayHz: number) {
  const playback = createShotPlayback(shot);
  let soundFrames = 0;
  for (let frame = 0; frame < 100_000; frame += 1) {
    const result = playback.advance(1000 + (frame * 1000) / displayHz);
    if (result.hasCollisions || result.pocketedIds.length > 0) soundFrames += 1;
    if (result.isSettled) break;
  }
  return { playback, soundFrames };
}

describe("shot playback", () => {
  it("reports exactly what the headless engine reports, at every display rate (AC-24, AC-35)", () => {
    const shot = createBreakShot();
    const expected = simulateShot(shot);
    expect(expected).not.toBeNull();
    for (const displayHz of [30, 60, 120, 144]) {
      const { playback } = playAt(shot, displayHz);
      expect(playback.isSettled()).toBe(true);
      expect(playback.getReport()).toEqual(expected);
    }
  });

  it("gives no report before the balls have stopped", () => {
    const playback = createShotPlayback(createBreakShot());
    playback.advance(0);
    playback.advance(STEP_MS * 3);
    expect(playback.isSettled()).toBe(false);
    expect(playback.getReport()).toBeNull();
  });

  it("finishes a shot in a hidden tab with the same result (AC-46)", () => {
    const shot = createBreakShot();
    const expected = simulateShot(shot);
    const playback = createShotPlayback(shot);
    playback.advance(0);
    playback.advance(STEP_MS * 20);
    playback.finish();
    expect(playback.isSettled()).toBe(true);
    expect(playback.getReport()).toEqual(expected);
    const resting = playback.getBalls();
    expect(resting.every((ball) => ball.vx === 0 && ball.vy === 0)).toBe(true);
  });

  it("makes no sound for the part played while hidden (AC-46)", () => {
    const shot = createBreakShot();
    const visible = playAt(shot, 60);
    expect(visible.soundFrames).toBeGreaterThan(0);

    const playback = createShotPlayback(shot);
    playback.advance(0);
    playback.finish();
    const afterReturn = playback.advance(60_000);
    expect(afterReturn.isSettled).toBe(true);
    expect(afterReturn.hasCollisions).toBe(false);
    expect(afterReturn.pocketedIds).toEqual([]);
  });

  it("returns no report when the balls never stop (AC-86)", () => {
    // One ball, no friction, bouncing between the short rails.
    const shot = createBreakShot(60, 0);
    const playback = createShotPlayback(
      {
        input: shot.input,
        startBalls: shot.startBalls.map((ball) => ({
          ...ball,
          pocketed: ball.id !== 0,
        })),
      },
      { constants: { ROLLING_DECEL: 0, E_CUSHION: 1, MU_CUSHION: 0 } },
    );
    playback.finish();
    expect(playback.isSettled()).toBe(true);
    expect(playback.getStepCount()).toBe(MAX_SHOT_STEPS);
    expect(playback.getReport()).toBeNull();
  });
});
