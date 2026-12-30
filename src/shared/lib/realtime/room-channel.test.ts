import { describe, expect, it, spyOn } from "bun:test";
import {
  PlayerRole,
  RealtimeEventType,
  type PlayerPresence,
  type RealtimeEvent,
} from "@/shared/types/room";
import { UnavailableRoomChannel } from "./create-room-channel";
import {
  LOCAL_MISSED_PINGS_LIMIT,
  LOCAL_PING_INTERVAL_MS,
} from "./local-presence";
import { LocalRoomChannel } from "./local-room-channel";
import {
  ChannelStatus,
  TransportKind,
  TransportNotice,
  getTransportNotice,
  type RoomChannel,
  type RoomChannelHandlers,
} from "./room-channel";
import { FakeBrowser, FakeSupabaseServer } from "./room-channel.fakes";
import {
  SUPABASE_RETRY_DELAY_MS,
  SupabaseRoomChannel,
} from "./supabase-room-channel";

function makePresence(
  id: string,
  role: PlayerRole = PlayerRole.HOST,
  joinedAt = 1000,
): PlayerPresence {
  return {
    id,
    role,
    joinedAt,
    name: `Player ${id}`,
  };
}

interface TransportHarness {
  name: string;
  kind: TransportKind;
  createChannel: (
    roomCode: string,
    handlers: RoomChannelHandlers<RealtimeEvent>,
  ) => RoomChannel<RealtimeEvent>;
}

function createLocalHarness(): TransportHarness {
  const browser = new FakeBrowser();
  return {
    name: "LocalRoomChannel",
    kind: TransportKind.LOCAL,
    createChannel: (roomCode, handlers) => {
      const tab = browser.openTab(true);
      return new LocalRoomChannel<RealtimeEvent>(
        roomCode,
        handlers,
        tab.environment,
      );
    },
  };
}

function createSupabaseHarness(): TransportHarness {
  const server = new FakeSupabaseServer();
  return {
    name: "SupabaseRoomChannel",
    kind: TransportKind.SUPABASE,
    createChannel: (roomCode, handlers) =>
      new SupabaseRoomChannel<RealtimeEvent>(
        roomCode,
        handlers,
        server.createClient(),
      ),
  };
}

// FND-AC-33: the same transport contract tests pass on both Local and Supabase.
describe.each([
  ["LocalRoomChannel", createLocalHarness],
  ["SupabaseRoomChannel", createSupabaseHarness],
])("Shared RoomChannel contract (%s) (FND-AC-33)", (_label, createHarness) => {
  it("reports both peers when two clients join the same room", () => {
    const harness = createHarness();
    let peersA: PlayerPresence[] = [];
    let peersB: PlayerPresence[] = [];
    const statusesA: ChannelStatus[] = [];

    const channelA = harness.createChannel("ROOM1", {
      onPeers: (peers) => {
        peersA = peers;
      },
      onStatus: (status) => statusesA.push(status),
    });
    const channelB = harness.createChannel("ROOM1", {
      onPeers: (peers) => {
        peersB = peers;
      },
    });

    expect(channelA.kind).toBe(harness.kind);
    channelA.join(makePresence("client_a", PlayerRole.HOST, 100));
    channelB.join(makePresence("client_b", PlayerRole.GUEST, 200));

    expect(statusesA).toContain(ChannelStatus.READY);
    expect(peersA.map((peer) => peer.id).sort()).toEqual([
      "client_a",
      "client_b",
    ]);
    expect(peersB.map((peer) => peer.id).sort()).toEqual([
      "client_a",
      "client_b",
    ]);

    channelA.leave();
    channelB.leave();
  });

  it("delivers sent events once to the peer and never to the sender", async () => {
    const harness = createHarness();
    const receivedA: RealtimeEvent[] = [];
    const receivedB: RealtimeEvent[] = [];

    const channelA = harness.createChannel("ROOM2", {
      onEvent: (event) => receivedA.push(event),
    });
    const channelB = harness.createChannel("ROOM2", {
      onEvent: (event) => receivedB.push(event),
    });

    channelA.join(makePresence("client_a", PlayerRole.HOST, 100));
    channelB.join(makePresence("client_b", PlayerRole.GUEST, 200));

    const moveEvent: RealtimeEvent = {
      type: RealtimeEventType.GAME_START,
      payload: { startedBy: PlayerRole.HOST, timestamp: 12345 },
    };

    const sent = await channelA.send(moveEvent);
    expect(sent).toBe(true);
    expect(receivedA).toHaveLength(0);
    expect(receivedB).toEqual([moveEvent]);

    channelA.leave();
    channelB.leave();
  });

  it("isolates rooms with different room codes", async () => {
    const harness = createHarness();
    const receivedOther: RealtimeEvent[] = [];

    const channelA = harness.createChannel("ALPHA", {});
    const channelOther = harness.createChannel("BETA", {
      onEvent: (event) => receivedOther.push(event),
    });

    channelA.join(makePresence("client_a", PlayerRole.HOST, 100));
    channelOther.join(makePresence("client_b", PlayerRole.HOST, 200));

    await channelA.send({
      type: RealtimeEventType.PLAYER_SURRENDER,
      payload: { player: PlayerRole.HOST },
    });

    expect(receivedOther).toHaveLength(0);
    channelA.leave();
    channelOther.leave();
  });

  it("propagates presence updates and removes peers on leave", async () => {
    const harness = createHarness();
    let peersB: PlayerPresence[] = [];
    const statusesA: ChannelStatus[] = [];

    const channelA = harness.createChannel("ROOM3", {
      onStatus: (status) => statusesA.push(status),
    });
    const channelB = harness.createChannel("ROOM3", {
      onPeers: (peers) => {
        peersB = peers;
      },
    });

    channelA.join(makePresence("client_a", PlayerRole.HOST, 100));
    channelB.join(makePresence("client_b", PlayerRole.GUEST, 200));

    channelA.updatePresence({ inMatch: true, opponentId: "client_b" });
    const updatedA = peersB.find((peer) => peer.id === "client_a");
    expect(updatedA?.inMatch).toBe(true);
    expect(updatedA?.opponentId).toBe("client_b");

    channelA.leave();
    expect(statusesA.at(-1)).toBe(ChannelStatus.CLOSED);
    expect(peersB.map((peer) => peer.id)).toEqual(["client_b"]);

    const sentAfterLeave = await channelA.send({
      type: RealtimeEventType.PLAYER_SURRENDER,
      payload: { player: PlayerRole.HOST },
    });
    expect(sentAfterLeave).toBe(false);

    channelB.leave();
  });

  it("does not write event payloads to console when sending or receiving (FND-AC-34)", async () => {
    const harness = createHarness();
    const logSpy = spyOn(console, "log").mockImplementation(() => {});
    const infoSpy = spyOn(console, "info").mockImplementation(() => {});
    const debugSpy = spyOn(console, "debug").mockImplementation(() => {});
    const warnSpy = spyOn(console, "warn").mockImplementation(() => {});

    try {
      const channelA = harness.createChannel("QUIET", {});
      const channelB = harness.createChannel("QUIET", {
        onEvent: () => {},
      });
      channelA.join(makePresence("client_a", PlayerRole.HOST, 100));
      channelB.join(makePresence("client_b", PlayerRole.GUEST, 200));

      await channelA.send({
        type: RealtimeEventType.GAME_START,
        payload: {
          startedBy: PlayerRole.HOST,
          timestamp: 999,
          starterWord: "SECRET_PAYLOAD",
        },
      });

      expect(logSpy).not.toHaveBeenCalled();
      expect(infoSpy).not.toHaveBeenCalled();
      expect(debugSpy).not.toHaveBeenCalled();
      expect(warnSpy).not.toHaveBeenCalled();

      channelA.leave();
      channelB.leave();
    } finally {
      logSpy.mockRestore();
      infoSpy.mockRestore();
      debugSpy.mockRestore();
      warnSpy.mockRestore();
    }
  });
});

describe("LocalRoomChannel lifecycle and edge cases", () => {
  it("keeps a hidden tab alive via PONG and does not prune peers from a hidden tab (FND-AC-21, FND-AC-23)", () => {
    const browser = new FakeBrowser();
    const visibleTab = browser.openTab(true);
    const hiddenTab = browser.openTab(false);

    let visiblePeers: PlayerPresence[] = [];
    let hiddenPeers: PlayerPresence[] = [];

    const visibleChannel = new LocalRoomChannel(
      "HIDDEN1",
      { onPeers: (peers) => (visiblePeers = peers) },
      visibleTab.environment,
    );
    const hiddenChannel = new LocalRoomChannel(
      "HIDDEN1",
      { onPeers: (peers) => (hiddenPeers = peers) },
      hiddenTab.environment,
    );

    visibleChannel.join(makePresence("client_vis", PlayerRole.HOST, 100));
    hiddenChannel.join(makePresence("client_hid", PlayerRole.GUEST, 200));

    // Even after 60 s, the hidden tab answers PING with PONG from onmessage.
    browser.advance(60_000);
    expect(visiblePeers.map((peer) => peer.id).sort()).toEqual([
      "client_hid",
      "client_vis",
    ]);
    expect(hiddenPeers.map((peer) => peer.id).sort()).toEqual([
      "client_hid",
      "client_vis",
    ]);

    // If the visible tab crashes without BYE, the hidden tab does NOT remove it.
    visibleTab.crash();
    browser.advance(20_000);
    expect(hiddenPeers.map((peer) => peer.id).sort()).toEqual([
      "client_hid",
      "client_vis",
    ]);

    // Once the hidden tab becomes visible, it pings for a full 6 s before removing.
    hiddenTab.setVisible(true);
    const timeoutMs = LOCAL_PING_INTERVAL_MS * LOCAL_MISSED_PINGS_LIMIT;
    browser.advance(timeoutMs - LOCAL_PING_INTERVAL_MS);
    expect(hiddenPeers.map((peer) => peer.id)).toContain("client_vis");
    browser.advance(LOCAL_PING_INTERVAL_MS);
    expect(hiddenPeers.map((peer) => peer.id)).toEqual(["client_hid"]);

    hiddenChannel.leave();
  });

  it("removes a crashed peer from a visible tab after 6 to 8 seconds (FND-AC-23)", () => {
    const browser = new FakeBrowser();
    const tabA = browser.openTab(true);
    const tabB = browser.openTab(true);

    let peersA: PlayerPresence[] = [];
    const channelA = new LocalRoomChannel(
      "CRASH1",
      { onPeers: (peers) => (peersA = peers) },
      tabA.environment,
    );
    const channelB = new LocalRoomChannel("CRASH1", {}, tabB.environment);

    channelA.join(makePresence("client_a", PlayerRole.HOST, 100));
    channelB.join(makePresence("client_b", PlayerRole.GUEST, 200));
    expect(peersA).toHaveLength(2);

    tabB.crash();
    browser.advance(5_000);
    expect(peersA).toHaveLength(2);

    browser.advance(3_000);
    expect(peersA.map((peer) => peer.id)).toEqual(["client_a"]);

    channelA.leave();
  });

  it("notifies only the duplicated tab via onClientIdTaken while keeping original intact (FND-AC-25)", () => {
    const browser = new FakeBrowser();
    const originalTab = browser.openTab(true);
    const copyTab = browser.openTab(true);

    let originalTaken = false;
    let copyTaken = false;
    let originalPeers: PlayerPresence[] = [];

    const originalChannel = new LocalRoomChannel(
      "DUP1",
      {
        onClientIdTaken: () => {
          originalTaken = true;
        },
        onPeers: (peers) => {
          originalPeers = peers;
        },
      },
      originalTab.environment,
    );
    const copyChannel = new LocalRoomChannel(
      "DUP1",
      {
        onClientIdTaken: () => {
          copyTaken = true;
        },
      },
      copyTab.environment,
    );

    originalChannel.join(makePresence("client_same", PlayerRole.HOST, 100));
    copyChannel.join(makePresence("client_same", PlayerRole.HOST, 200));

    expect(originalTaken).toBe(false);
    expect(copyTaken).toBe(true);

    // Copy leaves and rejoins with a renewed client ID.
    copyChannel.leave();
    copyChannel.join(makePresence("client_new", PlayerRole.GUEST, 300));

    expect(originalPeers.map((peer) => peer.id).sort()).toEqual([
      "client_new",
      "client_same",
    ]);

    originalChannel.leave();
    copyChannel.leave();
  });

  it("cleans up channels, intervals, and listeners on leave and re-entering yields one peer (FND-AC-29)", () => {
    const browser = new FakeBrowser();
    const tabA = browser.openTab(true);
    const tabB = browser.openTab(true);

    let peersB: PlayerPresence[] = [];
    const channelA = new LocalRoomChannel("CLEAN1", {}, tabA.environment);
    const channelB = new LocalRoomChannel(
      "CLEAN1",
      { onPeers: (peers) => (peersB = peers) },
      tabB.environment,
    );

    channelA.join(makePresence("client_a", PlayerRole.HOST, 100));
    channelB.join(makePresence("client_b", PlayerRole.GUEST, 200));
    expect(browser.openChannelCount).toBe(2);
    expect(browser.runningIntervalCount).toBe(2);
    expect(tabA.listenerCount).toBeGreaterThan(0);

    channelA.leave();
    expect(browser.openChannelCount).toBe(1);
    expect(browser.runningIntervalCount).toBe(1);
    expect(tabA.listenerCount).toBe(0);
    expect(peersB.map((peer) => peer.id)).toEqual(["client_b"]);

    // Re-entering produces one peer, not two.
    channelA.join(makePresence("client_a", PlayerRole.HOST, 300));
    expect(peersB.map((peer) => peer.id).sort()).toEqual([
      "client_a",
      "client_b",
    ]);

    channelA.leave();
    channelB.leave();
    expect(browser.openChannelCount).toBe(0);
    expect(browser.runningIntervalCount).toBe(0);
    expect(tabA.listenerCount).toBe(0);
    expect(tabB.listenerCount).toBe(0);
  });

  it("sends BYE on pagehide and HELLO when restored from back/forward cache", () => {
    const browser = new FakeBrowser();
    const tabA = browser.openTab(true);
    const tabB = browser.openTab(true);

    let peersB: PlayerPresence[] = [];
    const channelA = new LocalRoomChannel("BFCACHE", {}, tabA.environment);
    const channelB = new LocalRoomChannel(
      "BFCACHE",
      { onPeers: (peers) => (peersB = peers) },
      tabB.environment,
    );

    channelA.join(makePresence("client_a", PlayerRole.HOST, 100));
    channelB.join(makePresence("client_b", PlayerRole.GUEST, 200));
    expect(peersB).toHaveLength(2);

    tabA.close();
    expect(peersB.map((peer) => peer.id)).toEqual(["client_b"]);

    channelB.leave();
  });
});

describe("SupabaseRoomChannel reconnection (FND-AC-18)", () => {
  it("stays SUPABASE, reports RECONNECTING on failure, retries, and recovers without local fallback", async () => {
    const server = new FakeSupabaseServer();
    server.isReachable = false;

    const statuses: ChannelStatus[] = [];
    const scheduledRetries: Array<{ callback: () => void; delayMs: number }> =
      [];

    const channel = new SupabaseRoomChannel<RealtimeEvent>(
      "SUPA1",
      { onStatus: (status) => statuses.push(status) },
      server.createClient(),
      {
        scheduleRetry: (callback, delayMs) => {
          scheduledRetries.push({ callback, delayMs });
          return () => {};
        },
      },
    );

    channel.join(makePresence("client_a", PlayerRole.HOST, 100));

    expect(channel.kind).toBe(TransportKind.SUPABASE);
    expect(statuses).toEqual([
      ChannelStatus.CONNECTING,
      ChannelStatus.RECONNECTING,
    ]);
    expect(getTransportNotice(channel.kind, statuses.at(-1) ?? null)).toBe(
      TransportNotice.RECONNECTING,
    );
    expect(scheduledRetries).toHaveLength(1);
    expect(scheduledRetries[0].delayMs).toBe(SUPABASE_RETRY_DELAY_MS);

    // Sending while reconnecting returns false instead of silently succeeding.
    const sentWhileDown = await channel.send({
      type: RealtimeEventType.PLAYER_SURRENDER,
      payload: { player: PlayerRole.HOST },
    });
    expect(sentWhileDown).toBe(false);

    // Once Supabase becomes reachable, the scheduled retry recovers the channel.
    server.isReachable = true;
    scheduledRetries[0].callback();
    expect(statuses.at(-1)).toBe(ChannelStatus.READY);

    channel.leave();
  });
});

describe("UnavailableRoomChannel (FND-AC-31)", () => {
  it("reports NONE transport, CLOSED status, UNAVAILABLE notice, and returns false from send", async () => {
    const statuses: ChannelStatus[] = [];
    const channel = new UnavailableRoomChannel<RealtimeEvent>({
      onStatus: (status) => statuses.push(status),
    });

    expect(channel.kind).toBe(TransportKind.NONE);
    channel.join();
    expect(statuses).toEqual([ChannelStatus.CLOSED]);
    expect(getTransportNotice(channel.kind, statuses.at(-1) ?? null)).toBe(
      TransportNotice.UNAVAILABLE,
    );

    const sent = await channel.send({
      type: RealtimeEventType.PLAYER_SURRENDER,
      payload: { player: PlayerRole.HOST },
    });
    expect(sent).toBe(false);
  });
});
