import {
  createBotSupabaseClient,
  getSupabaseClient,
  isSupabaseConfigured,
} from "@/shared/lib/supabase";
import type { RealtimeEventLike } from "@/shared/types/room";
import { LocalRoomChannel } from "./local-room-channel";
import {
  ChannelStatus,
  TransportKind,
  type RoomChannel,
  type RoomChannelHandlers,
} from "./room-channel";
import { selectTransport } from "./select-transport";
import {
  SupabaseRoomChannel,
  type SupabaseClientLike,
} from "./supabase-room-channel";

let transportKindOfPage: TransportKind | null = null;

function readTransportKind(): TransportKind {
  return selectTransport({
    isSupabaseConfigured: isSupabaseConfigured(),
    hasBroadcastChannel: typeof BroadcastChannel !== "undefined",
  });
}

/** Decided once per page load and never changed afterwards (D-22). */
export function getTransportKind(): TransportKind {
  if (typeof window === "undefined") return readTransportKind();
  transportKindOfPage ??= readTransportKind();
  return transportKindOfPage;
}

/** Stands in when no transport exists: nothing is sent, and it says so. */
export class UnavailableRoomChannel<
  TEvent extends RealtimeEventLike = RealtimeEventLike,
> implements RoomChannel<TEvent> {
  readonly kind = TransportKind.NONE;

  constructor(private readonly handlers: RoomChannelHandlers<TEvent>) {}

  join(): void {
    this.handlers.onStatus?.(ChannelStatus.CLOSED);
  }

  updatePresence(): void {}

  async send(event?: TEvent): Promise<boolean> {
    void event;
    return false;
  }

  leave(): void {}
}

export interface CreateRoomChannelOptions {
  /**
   * Werewolf bots: realtime-js reuses a channel object per topic and client,
   * so a bot on the shared client would get the host's channel and its own
   * presence key would be ignored. Each bot needs its own client.
   */
  useDedicatedClient?: boolean;
}

export function createRoomChannel<
  TEvent extends RealtimeEventLike = RealtimeEventLike,
>(
  roomCode: string,
  handlers: RoomChannelHandlers<TEvent>,
  options: CreateRoomChannelOptions = {},
): RoomChannel<TEvent> {
  const kind = getTransportKind();
  if (kind === TransportKind.LOCAL) {
    return new LocalRoomChannel<TEvent>(roomCode, handlers);
  }
  if (kind === TransportKind.NONE) {
    return new UnavailableRoomChannel<TEvent>(handlers);
  }
  if (options.useDedicatedClient) {
    const client = createBotSupabaseClient();
    return new SupabaseRoomChannel<TEvent>(
      roomCode,
      handlers,
      client as unknown as SupabaseClientLike,
      { disposeClient: () => client.realtime.disconnect() },
    );
  }
  return new SupabaseRoomChannel<TEvent>(
    roomCode,
    handlers,
    getSupabaseClient() as unknown as SupabaseClientLike,
  );
}
