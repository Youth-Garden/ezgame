import type { PlayerPresence } from "@/shared/types/room";

export const LOCAL_PING_INTERVAL_MS = 2000;
export const LOCAL_MISSED_PINGS_LIMIT = 3;

interface LocalPeerEntry {
  presence: PlayerPresence;
  lastSeenAt: number;
  missedPings: number;
}

/**
 * Peer table of one BroadcastChannel client. Pure: the clock is passed in.
 *
 * Only a visible tab may judge silence, because browsers slow timers in
 * hidden tabs. A peer is removed after missing three pings in a row, counted
 * from the moment this tab became visible.
 */
export class LocalPresence {
  private readonly peers = new Map<string, LocalPeerEntry>();
  private lastPingAt: number | null = null;
  private isVisible: boolean;

  constructor(isVisible: boolean) {
    this.isVisible = isVisible;
  }

  /** Any message from a peer: adds it, updates it, or brings it back. */
  notePeer(presence: PlayerPresence, now: number): boolean {
    const existing = this.peers.get(presence.id);
    this.peers.set(presence.id, {
      presence,
      lastSeenAt: now,
      missedPings: 0,
    });
    return !existing || !isSamePresence(existing.presence, presence);
  }

  /** A BYE only counts when it comes from the page that holds the entry. */
  removePeer(clientId: string, connectionId?: string): boolean {
    const existing = this.peers.get(clientId);
    if (!existing) return false;
    if (
      connectionId !== undefined &&
      existing.presence.connectionId !== undefined &&
      existing.presence.connectionId !== connectionId
    ) {
      return false;
    }
    this.peers.delete(clientId);
    return true;
  }

  setVisible(isVisible: boolean): void {
    if (isVisible && !this.isVisible) {
      this.lastPingAt = null;
      this.peers.forEach((entry) => {
        entry.missedPings = 0;
      });
    }
    this.isVisible = isVisible;
  }

  /**
   * Called when a ping is due. Returns whether to send one and which peers
   * went silent. A hidden tab neither pings nor removes anyone.
   */
  tick(now: number): { shouldPing: boolean; removedIds: string[] } {
    if (!this.isVisible) return { shouldPing: false, removedIds: [] };

    const removedIds: string[] = [];
    const previousPingAt = this.lastPingAt;
    if (previousPingAt !== null) {
      this.peers.forEach((entry, clientId) => {
        if (entry.lastSeenAt >= previousPingAt) {
          entry.missedPings = 0;
          return;
        }
        entry.missedPings += 1;
        if (entry.missedPings >= LOCAL_MISSED_PINGS_LIMIT) {
          removedIds.push(clientId);
        }
      });
      removedIds.forEach((clientId) => this.peers.delete(clientId));
    }
    this.lastPingAt = now;
    return { shouldPing: true, removedIds };
  }

  list(): PlayerPresence[] {
    return Array.from(this.peers.values(), (entry) => entry.presence);
  }

  clear(): void {
    this.peers.clear();
    this.lastPingAt = null;
  }
}

function isSamePresence(left: PlayerPresence, right: PlayerPresence): boolean {
  const keys = new Set([...Object.keys(left), ...Object.keys(right)]) as Set<
    keyof PlayerPresence
  >;
  for (const key of keys) {
    if (left[key] !== right[key]) return false;
  }
  return true;
}
