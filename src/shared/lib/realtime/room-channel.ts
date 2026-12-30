import type { PlayerPresence, RealtimeEventLike } from "@/shared/types/room";

export enum TransportKind {
  SUPABASE = "SUPABASE",
  LOCAL = "LOCAL",
  NONE = "NONE",
}

export enum ChannelStatus {
  CONNECTING = "CONNECTING",
  READY = "READY",
  RECONNECTING = "RECONNECTING",
  CLOSED = "CLOSED",
}

export enum TransportNotice {
  LOCAL_ONLY = "LOCAL_ONLY",
  RECONNECTING = "RECONNECTING",
  UNAVAILABLE = "UNAVAILABLE",
}

export interface RoomChannelHandlers<
  TEvent extends RealtimeEventLike = RealtimeEventLike,
> {
  /** The full peer list, this client included. */
  onPeers?: (peers: PlayerPresence[]) => void;
  onEvent?: (event: TEvent) => void;
  onStatus?: (status: ChannelStatus) => void;
  /**
   * Another page already uses this client ID (a duplicated tab copies
   * sessionStorage). The channel stops; the owner must leave and join again
   * with a new ID.
   */
  onClientIdTaken?: () => void;
}

/**
 * One room connection. Neither transport delivers an event to its own
 * sender, and `send` resolves to false when nothing was sent.
 */
export interface RoomChannel<
  TEvent extends RealtimeEventLike = RealtimeEventLike,
> {
  readonly kind: TransportKind;
  join(presence: PlayerPresence): void;
  updatePresence(changes: Partial<PlayerPresence>): void;
  send(event: TEvent): Promise<boolean>;
  leave(): void;
}

export function getRoomChannelName(roomCode: string): string {
  return `room-${roomCode}`;
}

/** What the player must be told about the connection, if anything. */
export function getTransportNotice(
  kind: TransportKind | null,
  status: ChannelStatus | null,
): TransportNotice | null {
  if (kind === TransportKind.NONE) return TransportNotice.UNAVAILABLE;
  if (status === ChannelStatus.RECONNECTING) {
    return TransportNotice.RECONNECTING;
  }
  if (kind === TransportKind.LOCAL) return TransportNotice.LOCAL_ONLY;
  return null;
}
