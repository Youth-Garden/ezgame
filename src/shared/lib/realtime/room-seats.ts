import { PlayerRole, type PlayerPresence } from "@/shared/types/room";

export interface RoomSeats {
  /** Seated client IDs in seat order; at most two. */
  seatedIds: string[];
  roles: Map<string, PlayerRole>;
}

function compareByArrival(left: PlayerPresence, right: PlayerPresence): number {
  if (left.joinedAt !== right.joinedAt) return left.joinedAt - right.joinedAt;
  if (left.id === right.id) return 0;
  return left.id < right.id ? -1 : 1;
}

function getOppositeRole(role: PlayerRole): PlayerRole {
  return role === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;
}

/**
 * Seats of a two-player room. Every client runs this on the same peer list
 * and must get the same answer, whatever the order of the list.
 *
 * `role` in a presence is the role its client asks for. A visitor who was
 * given SPECTATOR keeps asking for a player role, so a free seat reaches
 * them; only `?role=SPECTATOR` asks for SPECTATOR.
 */
export function computeRoomSeats(peers: PlayerPresence[]): RoomSeats {
  const uniquePeers = new Map<string, PlayerPresence>();
  peers.forEach((peer) => {
    const existing = uniquePeers.get(peer.id);
    if (!existing || compareByArrival(peer, existing) < 0) {
      uniquePeers.set(peer.id, peer);
    }
  });

  const candidates = Array.from(uniquePeers.values())
    .filter((peer) => peer.role !== PlayerRole.SPECTATOR)
    .sort(compareByArrival);
  const playing = candidates.filter((peer) => peer.inMatch);

  const roles = new Map<string, PlayerRole>();
  uniquePeers.forEach((peer) => roles.set(peer.id, PlayerRole.SPECTATOR));

  const first = playing[0] ?? candidates[0];
  if (!first) return { seatedIds: [], roles };

  const others = candidates.filter((peer) => peer.id !== first.id);
  const namedOpponent = others.find((peer) => peer.id === first.opponentId);
  // A player in a match whose opponent is away (reloading) keeps that seat
  // reserved: a waiting visitor must not take it during the match.
  const isSeatHeld =
    Boolean(first.inMatch) && Boolean(first.opponentId) && !namedOpponent;
  const second =
    playing.find((peer) => peer.id !== first.id) ??
    namedOpponent ??
    (isSeatHeld ? undefined : others[0]);

  roles.set(first.id, first.role);
  if (!second) return { seatedIds: [first.id], roles };

  roles.set(second.id, getOppositeRole(first.role));
  return { seatedIds: [first.id, second.id], roles };
}

/** The seated opponent of `clientId`, or null when it has none. */
export function findSeatedOpponent(
  peers: PlayerPresence[],
  seats: RoomSeats,
  clientId: string,
): PlayerPresence | null {
  if (!seats.seatedIds.includes(clientId)) return null;
  const opponentId = seats.seatedIds.find((seatedId) => seatedId !== clientId);
  if (!opponentId) return null;
  return peers.find((peer) => peer.id === opponentId) ?? null;
}
