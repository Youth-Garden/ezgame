import type { PlayerPresence, RealtimeEventLike } from "@/shared/types/room";
import { LOCAL_PING_INTERVAL_MS, LocalPresence } from "./local-presence";
import {
  ChannelStatus,
  TransportKind,
  getRoomChannelName,
  type RoomChannel,
  type RoomChannelHandlers,
} from "./room-channel";

export enum LocalMessageType {
  HELLO = "HELLO",
  PRESENCE = "PRESENCE",
  PING = "PING",
  PONG = "PONG",
  ID_TAKEN = "ID_TAKEN",
  BYE = "BYE",
  EVENT = "EVENT",
}

type LocalMessage =
  | {
      type:
        | LocalMessageType.HELLO
        | LocalMessageType.PRESENCE
        | LocalMessageType.PING
        | LocalMessageType.PONG;
      presence: PlayerPresence;
    }
  | {
      type: LocalMessageType.ID_TAKEN | LocalMessageType.BYE;
      clientId: string;
      connectionId: string;
    }
  | { type: LocalMessageType.EVENT; event: RealtimeEventLike };

export interface BroadcastChannelLike {
  onmessage: ((message: { data: unknown }) => void) | null;
  postMessage(message: unknown): void;
  close(): void;
}

/** Everything the channel needs from the browser, so tests can fake it. */
export interface LocalChannelEnvironment {
  createBroadcastChannel(name: string): BroadcastChannelLike;
  createConnectionId(): string;
  now(): number;
  isVisible(): boolean;
  startInterval(callback: () => void, intervalMs: number): () => void;
  onVisibilityChange(callback: () => void): () => void;
  onPageHide(callback: () => void): () => void;
  /** Fires only when the page returns from the back/forward cache. */
  onPageRestore(callback: () => void): () => void;
}

function listenTo(
  target: Window | Document,
  eventName: string,
  listener: (event: Event) => void,
): () => void {
  target.addEventListener(eventName, listener);
  return () => target.removeEventListener(eventName, listener);
}

export function createBrowserLocalEnvironment(): LocalChannelEnvironment {
  return {
    createBroadcastChannel: (name) => {
      const channel = new BroadcastChannel(name);
      return {
        get onmessage() {
          return channel.onmessage as
            | ((message: { data: unknown }) => void)
            | null;
        },
        set onmessage(
          handler: ((message: { data: unknown }) => void) | null,
        ) {
          channel.onmessage = handler;
        },
        postMessage: (message) => channel.postMessage(message),
        close: () => channel.close(),
      };
    },
    createConnectionId: () =>
      `conn_${Math.random().toString(36).substring(2, 11)}`,
    now: () => Date.now(),
    isVisible: () => document.visibilityState === "visible",
    startInterval: (callback, intervalMs) => {
      const handle = window.setInterval(callback, intervalMs);
      return () => window.clearInterval(handle);
    },
    onVisibilityChange: (callback) =>
      listenTo(document, "visibilitychange", callback),
    onPageHide: (callback) => listenTo(window, "pagehide", callback),
    onPageRestore: (callback) =>
      listenTo(window, "pageshow", (event) => {
        if ((event as PageTransitionEvent).persisted) callback();
      }),
  };
}

function isLocalMessage(data: unknown): data is LocalMessage {
  if (typeof data !== "object" || data === null) return false;
  const message = data as {
    type?: unknown;
    presence?: { id?: unknown; connectionId?: unknown };
    clientId?: unknown;
    connectionId?: unknown;
    event?: unknown;
  };
  switch (message.type) {
    case LocalMessageType.HELLO:
    case LocalMessageType.PRESENCE:
    case LocalMessageType.PING:
    case LocalMessageType.PONG:
      return (
        typeof message.presence === "object" &&
        message.presence !== null &&
        typeof message.presence.id === "string" &&
        typeof message.presence.connectionId === "string"
      );
    case LocalMessageType.ID_TAKEN:
    case LocalMessageType.BYE:
      return (
        typeof message.clientId === "string" &&
        typeof message.connectionId === "string"
      );
    case LocalMessageType.EVENT:
      return typeof message.event === "object" && message.event !== null;
    default:
      return false;
  }
}

/**
 * Room transport between tabs of one browser profile on one origin, used
 * only when Supabase is not configured. A BroadcastChannel never delivers a
 * message to the object that posted it, but it does reach other channel
 * objects in the same page, which is how Werewolf bots share the host's tab.
 */
export class LocalRoomChannel<
  TEvent extends RealtimeEventLike = RealtimeEventLike,
> implements RoomChannel<TEvent> {
  readonly kind = TransportKind.LOCAL;

  private readonly channelName: string;
  private readonly handlers: RoomChannelHandlers<TEvent>;
  private readonly environment: LocalChannelEnvironment;
  private readonly connectionId: string;
  private readonly presenceTable: LocalPresence;
  private broadcastChannel: BroadcastChannelLike | null = null;
  private presence: PlayerPresence | null = null;
  private stopInterval: (() => void) | null = null;
  private stopListeners: Array<() => void> = [];

  constructor(
    roomCode: string,
    handlers: RoomChannelHandlers<TEvent>,
    environment: LocalChannelEnvironment = createBrowserLocalEnvironment(),
  ) {
    this.channelName = getRoomChannelName(roomCode);
    this.handlers = handlers;
    this.environment = environment;
    this.connectionId = environment.createConnectionId();
    this.presenceTable = new LocalPresence(environment.isVisible());
  }

  join(presence: PlayerPresence): void {
    if (this.broadcastChannel) return;
    const { environment } = this;
    this.presence = { ...presence, connectionId: this.connectionId };

    const broadcastChannel = environment.createBroadcastChannel(
      this.channelName,
    );
    broadcastChannel.onmessage = (message) => this.handleMessage(message.data);
    this.broadcastChannel = broadcastChannel;

    this.presenceTable.setVisible(environment.isVisible());
    this.restartPingInterval();
    this.stopListeners = [
      environment.onVisibilityChange(() => this.handleVisibilityChange()),
      environment.onPageHide(() => this.postBye()),
      environment.onPageRestore(() => this.postPresence(LocalMessageType.HELLO)),
    ];

    this.handlers.onStatus?.(ChannelStatus.READY);
    this.postPresence(LocalMessageType.HELLO);
    this.emitPeers();
  }

  updatePresence(changes: Partial<PlayerPresence>): void {
    if (!this.presence) return;
    this.presence = {
      ...this.presence,
      ...changes,
      connectionId: this.connectionId,
    };
    this.postPresence(LocalMessageType.PRESENCE);
    this.emitPeers();
  }

  async send(event: TEvent): Promise<boolean> {
    return this.post({ type: LocalMessageType.EVENT, event });
  }

  leave(): void {
    if (!this.broadcastChannel) return;
    this.postBye();
    this.stopInterval?.();
    this.stopInterval = null;
    this.stopListeners.forEach((stop) => stop());
    this.stopListeners = [];
    this.broadcastChannel.onmessage = null;
    this.broadcastChannel.close();
    this.broadcastChannel = null;
    this.presence = null;
    this.presenceTable.clear();
    this.handlers.onStatus?.(ChannelStatus.CLOSED);
  }

  private post(message: LocalMessage): boolean {
    if (!this.broadcastChannel) return false;
    try {
      this.broadcastChannel.postMessage(message);
      return true;
    } catch {
      return false;
    }
  }

  private postPresence(
    type:
      | LocalMessageType.HELLO
      | LocalMessageType.PRESENCE
      | LocalMessageType.PING
      | LocalMessageType.PONG,
  ): void {
    if (!this.presence) return;
    this.post({ type, presence: this.presence });
  }

  private postBye(): void {
    if (!this.presence) return;
    this.post({
      type: LocalMessageType.BYE,
      clientId: this.presence.id,
      connectionId: this.connectionId,
    });
  }

  private emitPeers(): void {
    if (!this.presence) return;
    this.handlers.onPeers?.([this.presence, ...this.presenceTable.list()]);
  }

  private restartPingInterval(): void {
    this.stopInterval?.();
    this.stopInterval = this.environment.startInterval(
      () => this.handleTick(),
      LOCAL_PING_INTERVAL_MS,
    );
  }

  private handleTick(): void {
    const { shouldPing, removedIds } = this.presenceTable.tick(
      this.environment.now(),
    );
    if (shouldPing) this.postPresence(LocalMessageType.PING);
    if (removedIds.length > 0) this.emitPeers();
  }

  private handleVisibilityChange(): void {
    const isVisible = this.environment.isVisible();
    this.presenceTable.setVisible(isVisible);
    if (!isVisible) return;
    // Ping at once and count the three missed pings from now.
    this.restartPingInterval();
    this.handleTick();
  }

  private handleMessage(data: unknown): void {
    const own = this.presence;
    if (!own || !isLocalMessage(data)) return;

    switch (data.type) {
      case LocalMessageType.EVENT:
        this.handlers.onEvent?.(data.event as TEvent);
        return;
      case LocalMessageType.BYE:
        if (this.presenceTable.removePeer(data.clientId, data.connectionId)) {
          this.emitPeers();
        }
        return;
      case LocalMessageType.ID_TAKEN:
        if (
          data.clientId === own.id &&
          data.connectionId === this.connectionId
        ) {
          this.handlers.onClientIdTaken?.();
        }
        return;
      default:
        this.handlePresenceMessage(data.type, data.presence, own);
    }
  }

  private handlePresenceMessage(
    type:
      | LocalMessageType.HELLO
      | LocalMessageType.PRESENCE
      | LocalMessageType.PING
      | LocalMessageType.PONG,
    peer: PlayerPresence,
    own: PlayerPresence,
  ): void {
    if (peer.id === own.id) {
      // Two pages hold one client ID. The page that joined first keeps it
      // and tells the newcomer; when both joined at once, the smaller
      // connection ID keeps it, so exactly one of them changes.
      const isOwnOlder =
        own.joinedAt < peer.joinedAt ||
        (own.joinedAt === peer.joinedAt &&
          this.connectionId < (peer.connectionId ?? ""));
      if (type === LocalMessageType.HELLO && isOwnOlder && peer.connectionId) {
        this.post({
          type: LocalMessageType.ID_TAKEN,
          clientId: own.id,
          connectionId: peer.connectionId,
        });
        // Other tabs took the newcomer's HELLO for this client: correct it.
        this.postPresence(LocalMessageType.PRESENCE);
      }
      return;
    }

    const hasChanged = this.presenceTable.notePeer(
      peer,
      this.environment.now(),
    );
    if (type === LocalMessageType.HELLO) {
      this.postPresence(LocalMessageType.PRESENCE);
    } else if (type === LocalMessageType.PING) {
      this.postPresence(LocalMessageType.PONG);
    }
    if (hasChanged) this.emitPeers();
  }
}
