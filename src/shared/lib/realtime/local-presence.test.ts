import { describe, expect, test } from "bun:test";
import { PlayerRole, type PlayerPresence } from "@/shared/types/room";
import { LOCAL_PING_INTERVAL_MS, LocalPresence } from "./local-presence";

function peer(id: string, changes: Partial<PlayerPresence> = {}) {
  return {
    id,
    role: PlayerRole.GUEST,
    joinedAt: 10,
    connectionId: `conn_${id}`,
    ...changes,
  };
}

/** Ticks every 2 s from `startAt`; returns when `clientId` was removed. */
function findRemovalTime(
  presence: LocalPresence,
  clientId: string,
  startAt: number,
  endAt: number,
): number | null {
  for (let now = startAt; now <= endAt; now += LOCAL_PING_INTERVAL_MS) {
    if (presence.tick(now).removedIds.includes(clientId)) return now;
  }
  return null;
}

describe("LocalPresence", () => {
  test("adds a peer and reports a change only when its data changed", () => {
    const presence = new LocalPresence(true);
    expect(presence.notePeer(peer("b"), 0)).toBe(true);
    expect(presence.notePeer(peer("b"), 100)).toBe(false);
    expect(presence.notePeer(peer("b", { inMatch: true }), 200)).toBe(true);
    expect(presence.list()).toEqual([peer("b", { inMatch: true })]);
  });

  test.each([1, 1000, 1999])(
    "a visible tab removes a peer 6 to 8 s after it stops (stopped %p ms after a ping) (FND-AC-23)",
    (stoppedAfterPingMs) => {
      const presence = new LocalPresence(true);
      presence.tick(0);
      presence.notePeer(peer("b"), stoppedAfterPingMs);

      const removedAt = findRemovalTime(presence, "b", 2000, 20_000);

      expect(removedAt).not.toBeNull();
      const silentFor = (removedAt ?? 0) - stoppedAfterPingMs;
      expect(silentFor).toBeGreaterThanOrEqual(6000);
      expect(silentFor).toBeLessThanOrEqual(8000);
      expect(presence.list()).toEqual([]);
    },
  );

  test("a peer that keeps answering is never removed", () => {
    const presence = new LocalPresence(true);
    for (let now = 0; now <= 60_000; now += LOCAL_PING_INTERVAL_MS) {
      expect(presence.tick(now).removedIds).toEqual([]);
      presence.notePeer(peer("b"), now + 5);
    }
    expect(presence.list()).toHaveLength(1);
  });

  test("two missed pings then an answer starts the count again", () => {
    const presence = new LocalPresence(true);
    presence.tick(0);
    presence.notePeer(peer("b"), 1);
    presence.tick(2000);
    presence.tick(4000);
    presence.tick(6000);
    presence.notePeer(peer("b"), 6001);
    expect(findRemovalTime(presence, "b", 8000, 12_000)).toBeNull();
    expect(presence.tick(14_000).removedIds).toEqual(["b"]);
  });

  test("a hidden tab neither pings nor removes a silent peer (FND-AC-23)", () => {
    const presence = new LocalPresence(false);
    presence.notePeer(peer("b"), 0);
    for (let now = 0; now <= 120_000; now += LOCAL_PING_INTERVAL_MS) {
      expect(presence.tick(now)).toEqual({ shouldPing: false, removedIds: [] });
    }
    expect(presence.list()).toHaveLength(1);
  });

  test("after becoming visible it pings for a full 6 s before removing", () => {
    const presence = new LocalPresence(true);
    presence.tick(0);
    presence.notePeer(peer("b"), 1);
    presence.tick(2000);
    presence.tick(4000);
    presence.setVisible(false);
    presence.tick(6000);
    presence.tick(8000);

    presence.setVisible(true);
    const visibleAt = 100_000;
    expect(presence.tick(visibleAt)).toEqual({
      shouldPing: true,
      removedIds: [],
    });
    expect(presence.tick(visibleAt + 2000).removedIds).toEqual([]);
    expect(presence.tick(visibleAt + 4000).removedIds).toEqual([]);
    expect(presence.tick(visibleAt + 6000).removedIds).toEqual(["b"]);
  });

  test("a later message brings a removed peer back", () => {
    const presence = new LocalPresence(true);
    presence.tick(0);
    presence.notePeer(peer("b"), 1);
    expect(findRemovalTime(presence, "b", 2000, 20_000)).not.toBeNull();
    expect(presence.notePeer(peer("b"), 30_000)).toBe(true);
    expect(presence.list()).toHaveLength(1);
  });

  test("a BYE from another page with the same ID does not remove the peer", () => {
    const presence = new LocalPresence(true);
    presence.notePeer(peer("b", { connectionId: "conn_new" }), 0);
    expect(presence.removePeer("b", "conn_old")).toBe(false);
    expect(presence.list()).toHaveLength(1);
    expect(presence.removePeer("b", "conn_new")).toBe(true);
    expect(presence.list()).toEqual([]);
  });
});
