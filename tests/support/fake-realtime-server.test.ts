import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import { afterAll, beforeAll, describe, expect, it } from "bun:test";
import { startFakeRealtimeServer } from "./fake-realtime-server.mjs";

/** Uses the real client library with the channel settings of useRoomRealtime. */
function openClient(url: string, clientId: string, topic: string) {
  const client = createClient(url, "local-test-key", {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const channel = client.channel(topic, {
    config: {
      private: false,
      presence: { key: clientId },
      broadcast: { self: false, ack: true },
    },
  });
  const received: unknown[] = [];
  channel.on("broadcast", { event: "game_event" }, ({ payload }) => {
    received.push(payload);
  });
  channel.on("presence", { event: "sync" }, () => {});
  return { client, channel, received };
}

function subscribe(channel: RealtimeChannel): Promise<void> {
  return new Promise((resolve, reject) => {
    channel.subscribe((status, error) => {
      if (status === "SUBSCRIBED") resolve();
      if (status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
        reject(error ?? new Error(status));
      }
    });
  });
}

async function waitFor(condition: () => boolean) {
  const deadline = Date.now() + 3000;
  while (!condition()) {
    if (Date.now() > deadline) throw new Error("Condition not met in 3 s");
    await Bun.sleep(10);
  }
}

describe("fake realtime server with the real Supabase client", () => {
  let server: ReturnType<typeof startFakeRealtimeServer>;

  beforeAll(() => {
    server = startFakeRealtimeServer();
  });
  afterAll(() => server.stop());

  it("carries presence and broadcasts between two clients of one room", async () => {
    const host = openClient(server.url, "client_host", "room-TEST");
    const guest = openClient(server.url, "client_guest", "room-TEST");
    const stranger = openClient(server.url, "client_other", "room-OTHER");
    const seenBy = (channel: RealtimeChannel) =>
      Object.keys(channel.presenceState()).sort();

    try {
      await subscribe(host.channel);
      expect(await host.channel.track({ role: "HOST" })).toBe("ok");
      await subscribe(guest.channel);
      expect(await guest.channel.track({ role: "GUEST" })).toBe("ok");
      await subscribe(stranger.channel);

      const both = ["client_guest", "client_host"];
      await waitFor(
        () =>
          seenBy(host.channel).length === 2 &&
          seenBy(guest.channel).length === 2,
      );
      expect(seenBy(host.channel)).toEqual(both);
      expect(seenBy(guest.channel)).toEqual(both);

      const move = { type: "GAME_MOVE", payload: { name: "Quân cờ" } };
      expect(
        await host.channel.send({
          type: "broadcast",
          event: "game_event",
          payload: move,
        }),
      ).toBe("ok");
      await waitFor(() => guest.received.length > 0);
      expect(guest.received).toEqual([move]);
      expect(host.received).toEqual([]);
      expect(stranger.received).toEqual([]);

      await guest.client.removeChannel(guest.channel);
      await waitFor(() => seenBy(host.channel).length === 1);
      expect(seenBy(host.channel)).toEqual(["client_host"]);
    } finally {
      for (const { client } of [host, guest, stranger]) {
        await client.removeAllChannels();
        client.realtime.disconnect();
      }
    }
  });
});
