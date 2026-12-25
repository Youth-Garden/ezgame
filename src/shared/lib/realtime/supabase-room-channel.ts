import type { PlayerPresence, RealtimeEventLike } from "@/shared/types/room";
import {
  ChannelStatus,
  TransportKind,
  getRoomChannelName,
  type RoomChannel,
  type RoomChannelHandlers,
} from "./room-channel";

export const SUPABASE_GAME_EVENT = "game_event";
export const SUPABASE_RETRY_DELAY_MS = 2000;

export enum SupabaseSubscribeStatus {
  SUBSCRIBED = "SUBSCRIBED",
  TIMED_OUT = "TIMED_OUT",
  CLOSED = "CLOSED",
  CHANNEL_ERROR = "CHANNEL_ERROR",
}

interface SupabaseChannelMessage {
  payload?: unknown;
  newPresences?: unknown;
  leftPresences?: unknown;
}

/** The part of a Supabase realtime channel this transport uses. */
export interface SupabaseChannelLike {
  on(
    type: string,
    filter: { event: string },
    callback: (message: SupabaseChannelMessage) => void,
  ): SupabaseChannelLike;
  subscribe(callback?: (status: string) => void): unknown;
  track(presence: PlayerPresence): Promise<unknown>;
  send(message: {
    type: string;
    event: string;
    payload: unknown;
  }): Promise<unknown>;
  presenceState(): Record<string, unknown[]>;
}

export interface SupabaseClientLike {
  channel(
    name: string,
    options: {
      config: {
        private: boolean;
        presence: { key: string };
        broadcast: { self: boolean; ack: boolean };
      };
    },
  ): SupabaseChannelLike;
  removeChannel(channel: SupabaseChannelLike): unknown;
}

export interface SupabaseRoomChannelOptions {
  /** Called on leave, for a client that belongs to this channel alone. */
  disposeClient?: () => void;
  scheduleRetry?: (callback: () => void, delayMs: number) => () => void;
}

function scheduleWithTimeout(callback: () => void, delayMs: number) {
  const handle = setTimeout(callback, delayMs);
  return () => clearTimeout(handle);
}

/**
 * Supabase Realtime transport: channel `room-<CODE>`, broadcast event
 * `game_event`, presence keyed by client ID. A failed connection keeps
 * retrying here; it never switches to the local transport (decision D-22).
 */
export class SupabaseRoomChannel<
  TEvent extends RealtimeEventLike = RealtimeEventLike,
> implements RoomChannel<TEvent> {
  readonly kind = TransportKind.SUPABASE;

  private readonly channelName: string;
  private readonly handlers: RoomChannelHandlers<TEvent>;
  private readonly client: SupabaseClientLike;
  private readonly options: SupabaseRoomChannelOptions;
  private channel: SupabaseChannelLike | null = null;
  private presence: PlayerPresence | null = null;
  private isSubscribed = false;
  private cancelRetry: (() => void) | null = null;

  constructor(
    roomCode: string,
    handlers: RoomChannelHandlers<TEvent>,
    client: SupabaseClientLike,
    options: SupabaseRoomChannelOptions = {},
  ) {
    this.channelName = getRoomChannelName(roomCode);
    this.handlers = handlers;
    this.client = client;
    this.options = options;
  }

  join(presence: PlayerPresence): void {
    if (this.channel) return;
    this.presence = presence;
    this.handlers.onStatus?.(ChannelStatus.CONNECTING);

    const channel = this.client.channel(this.channelName, {
      config: {
        private: false,
        presence: { key: presence.id },
        broadcast: { self: false, ack: true },
      },
    });
    this.channel = channel;

    const emitPeers = () => {
      if (this.channel !== channel) return;
      const peers: PlayerPresence[] = [];
      Object.values(channel.presenceState()).forEach((presences) => {
        // Presence payloads are untyped on the wire: single transport cast.
        presences.forEach((peer) => peers.push(peer as PlayerPresence));
      });
      this.handlers.onPeers?.(peers);
    };

    channel
      .on("presence", { event: "sync" }, emitPeers)
      .on("presence", { event: "join" }, emitPeers)
      .on("presence", { event: "leave" }, emitPeers)
      .on("broadcast", { event: SUPABASE_GAME_EVENT }, ({ payload }) => {
        if (this.channel !== channel || !payload) return;
        this.handlers.onEvent?.(payload as TEvent);
      });
    channel.subscribe((status) => this.handleSubscribeStatus(channel, status));
  }

  updatePresence(changes: Partial<PlayerPresence>): void {
    if (!this.presence) return;
    this.presence = { ...this.presence, ...changes };
    this.trackPresence();
  }

  async send(event: TEvent): Promise<boolean> {
    if (!this.channel || !this.isSubscribed) return false;
    try {
      const response = await this.channel.send({
        type: "broadcast",
        event: SUPABASE_GAME_EVENT,
        payload: event,
      });
      return response === "ok";
    } catch {
      return false;
    }
  }

  leave(): void {
    const channel = this.channel;
    if (!channel) return;
    this.channel = null;
    this.presence = null;
    this.isSubscribed = false;
    this.cancelRetry?.();
    this.cancelRetry = null;
    this.client.removeChannel(channel);
    this.options.disposeClient?.();
    this.handlers.onStatus?.(ChannelStatus.CLOSED);
  }

  private trackPresence(): void {
    if (!this.channel || !this.presence || !this.isSubscribed) return;
    this.channel.track(this.presence).catch(() => {});
  }

  private handleSubscribeStatus(
    channel: SupabaseChannelLike,
    status: string,
  ): void {
    if (this.channel !== channel) return;

    if (status === SupabaseSubscribeStatus.SUBSCRIBED) {
      this.isSubscribed = true;
      this.handlers.onStatus?.(ChannelStatus.READY);
      this.trackPresence();
      return;
    }

    this.isSubscribed = false;
    this.handlers.onStatus?.(ChannelStatus.RECONNECTING);
    if (this.cancelRetry) return;
    const scheduleRetry = this.options.scheduleRetry ?? scheduleWithTimeout;
    this.cancelRetry = scheduleRetry(() => {
      this.cancelRetry = null;
      if (this.channel !== channel) return;
      // The client rejoins an errored channel by itself; this call only
      // acts on a channel that has closed.
      channel.subscribe((nextStatus) =>
        this.handleSubscribeStatus(channel, nextStatus),
      );
    }, SUPABASE_RETRY_DELAY_MS);
  }
}
