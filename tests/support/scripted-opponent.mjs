/*
 * A second player without a browser: joins a room through the local realtime
 * server and is driven over HTTP, so a page can be tested against exact events.
 *
 * Run: bun tests/support/scripted-opponent.mjs <realtimeUrl> [port]
 *   POST /join  { room, role }   take the seat (leaves the previous room)
 *   POST /send  <game event>     broadcast an event
 *   GET  /events                 every event received since /join
 *   POST /leave
 */
import { createClient } from "@supabase/supabase-js";

const [realtimeUrl, port = "3112"] = process.argv.slice(2);
const client = createClient(realtimeUrl, "local-test-key");
const clientId = "client_0000000";
let channel = null;
let received = [];

async function leave() {
  if (channel) await client.removeChannel(channel);
  channel = null;
}

async function join({ room, role }) {
  await leave();
  received = [];
  channel = client.channel(`room-${room}`, {
    config: {
      private: false,
      presence: { key: clientId },
      broadcast: { self: false, ack: true },
    },
  });
  channel
    .on("presence", { event: "sync" }, () => {})
    .on("broadcast", { event: "game_event" }, ({ payload }) => {
      received.push({ at: Date.now(), ...payload });
    });
  await new Promise((resolve, reject) => {
    channel.subscribe((status, error) => {
      if (status === "SUBSCRIBED") resolve();
      else reject(error ?? new Error(status));
    });
  });
  await channel.track({
    id: clientId,
    role,
    joinedAt: Date.now(),
    name: "Scripted",
    avatarSeed: "qa",
    avatarStyle: "bottts-neutral",
  });
}

const headers = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "content-type",
};
const routes = {
  "/join": join,
  "/leave": leave,
  "/send": (event) =>
    channel.send({ type: "broadcast", event: "game_event", payload: event }),
};

Bun.serve({
  port: Number(port),
  hostname: "127.0.0.1",
  async fetch(request) {
    const { pathname } = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers });
    if (pathname === "/events") return Response.json(received, { headers });
    const handle = routes[pathname];
    if (!handle) return new Response("Unknown", { status: 404, headers });
    const body = await request.json().catch(() => ({}));
    return Response.json({ ok: true, result: await handle(body) }, { headers });
  },
});
console.log(`Scripted opponent on http://127.0.0.1:${port}`);
