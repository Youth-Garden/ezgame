/*
 * In-memory stand-in for the parts of Supabase Realtime that EzGame uses:
 * public channels with broadcast and presence, protocol 2.0.0. It has no
 * authentication, rate limits, persistence or delivery guarantees, so a pass
 * against it says nothing about the real service.
 *
 * Plain JavaScript because the project type check covers every .ts file and the
 * repo has no Bun types yet.
 *
 * Run: bun tests/support/fake-realtime-server.mjs [port]
 */
const USER_BROADCAST_PUSH = 3;
const PUSH_HEADER_LENGTH = 7;

/** Broadcasts arrive as binary frames; see serializer.js in realtime-js. */
function decodeBroadcastPush(data) {
  if (data[0] !== USER_BROADCAST_PUSH) {
    throw new Error(`Unsupported binary frame kind ${data[0]}`);
  }
  const decoder = new TextDecoder();
  let offset = PUSH_HEADER_LENGTH;
  const [joinRef, ref, topic, userEvent] = [1, 2, 3, 4].map((position) => {
    const text = decoder.decode(data.subarray(offset, offset + data[position]));
    offset += data[position];
    return text;
  });
  offset += data[5];
  return [
    joinRef,
    ref,
    topic,
    "broadcast",
    {
      type: "broadcast",
      event: userEvent,
      payload: JSON.parse(decoder.decode(data.subarray(offset))),
    },
  ];
}

export function startFakeRealtimeServer(port = 0) {
  const connections = new Set();
  let nextPresenceRef = 1;

  const send = (socket, frame) => socket.send(JSON.stringify(frame));

  const publish = (topic, event, payload, shouldReceive = () => true) => {
    for (const socket of connections) {
      const membership = socket.data.memberships.get(topic);
      if (membership && shouldReceive(socket, membership)) {
        send(socket, [null, null, topic, event, payload]);
      }
    }
  };

  const publishPresence = (topic, key, joined, left) =>
    publish(topic, "presence_diff", {
      joins: joined ? { [key]: { metas: [joined] } } : {},
      leaves: left ? { [key]: { metas: [left] } } : {},
    });

  const presenceState = (topic) => {
    const state = {};
    for (const socket of connections) {
      const membership = socket.data.memberships.get(topic);
      if (!membership?.meta) continue;
      state[membership.presenceKey] ??= { metas: [] };
      state[membership.presenceKey].metas.push(membership.meta);
    }
    return state;
  };

  const leave = (socket, topic) => {
    const membership = socket.data.memberships.get(topic);
    if (!membership) return;
    socket.data.memberships.delete(topic);
    if (membership.meta) {
      publishPresence(topic, membership.presenceKey, null, membership.meta);
    }
  };

  const handleFrame = (socket, frame) => {
    const [joinRef, ref, topic, event, payload] = frame;
    const reply = (response = {}) =>
      send(socket, [
        joinRef,
        ref,
        topic,
        "phx_reply",
        { status: "ok", response },
      ]);

    if (event === "phx_join") {
      const config = payload.config ?? {};
      socket.data.memberships.set(topic, {
        joinRef,
        presenceKey: config.presence?.key || crypto.randomUUID(),
        meta: null,
        receivesOwnBroadcast: config.broadcast?.self ?? false,
        acknowledgesBroadcast: config.broadcast?.ack ?? false,
      });
      reply({ postgres_changes: [] });
      send(socket, [null, null, topic, "presence_state", presenceState(topic)]);
      return;
    }

    if (event === "phx_leave") {
      leave(socket, topic);
      reply();
      return;
    }

    const membership = socket.data.memberships.get(topic);
    if (event === "presence" && membership) {
      const previous = membership.meta;
      membership.meta =
        payload.event === "track"
          ? {
              ...payload.payload,
              phx_ref: String(nextPresenceRef++),
            }
          : null;
      reply();
      publishPresence(topic, membership.presenceKey, membership.meta, previous);
      return;
    }

    if (event === "broadcast" && membership) {
      publish(
        topic,
        "broadcast",
        payload,
        (receiver, receiverMembership) =>
          receiver !== socket || receiverMembership.receivesOwnBroadcast,
      );
      if (membership.acknowledgesBroadcast) reply();
      return;
    }

    reply();
  };

  const server = Bun.serve({
    port,
    hostname: "127.0.0.1",
    fetch(request, activeServer) {
      const isUpgraded = activeServer.upgrade(request, {
        data: { memberships: new Map() },
      });
      return isUpgraded
        ? undefined
        : new Response("Fake realtime server", { status: 426 });
    },
    websocket: {
      open(socket) {
        connections.add(socket);
      },
      message(socket, message) {
        handleFrame(
          socket,
          typeof message === "string"
            ? JSON.parse(message)
            : decodeBroadcastPush(message),
        );
      },
      close(socket) {
        connections.delete(socket);
        for (const topic of [...socket.data.memberships.keys()]) {
          leave(socket, topic);
        }
      },
    },
  });

  return {
    url: `http://127.0.0.1:${server.port}`,
    stop: () => server.stop(true),
  };
}

if (import.meta.main) {
  const { url } = startFakeRealtimeServer(Number(process.argv[2] ?? 3111));
  console.log(`Fake realtime server on ${url}`);
}
