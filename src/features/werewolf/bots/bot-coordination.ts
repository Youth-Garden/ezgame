/**
 * Host-tab-only wolf coordination (Werewolf bots, test-only).
 *
 * Night wolf votes are never broadcast — the engine keeps them in
 * `nightWolfVotes`, and the public state's `votedTargetId` is only set by
 * the day vote. So wolf bots in the host tab cannot follow each other (or
 * a human wolf) by reading syncs; instead the first wolf bot to decide a
 * round records its pick here, and the other wolf bots in this tab follow
 * it. This is test-harness coordination, not an engine special case: the
 * engine still receives one ordinary KILL_VOTE per wolf, and a human
 * wolf's vote simply joins the same majority tally.
 *
 * One entry per room, replaced every round; nothing is shared across tabs
 * or persisted.
 */

const wolfTargets = new Map<string, string>();

function key(roomCode: string, round: number): string {
  return `${roomCode}:${round}`;
}

/** Agreed night-kill target for this room + round, if a wolf bot picked one. */
export function getCoordinatedWolfTarget(
  roomCode: string,
  round: number,
): string | null {
  return wolfTargets.get(key(roomCode, round)) ?? null;
}

/** Record the pack's pick for this room + round (first wolf bot decides). */
export function setCoordinatedWolfTarget(
  roomCode: string,
  round: number,
  targetId: string,
): void {
  for (const existingKey of [...wolfTargets.keys()]) {
    if (existingKey.startsWith(`${roomCode}:`)) {
      wolfTargets.delete(existingKey);
    }
  }
  wolfTargets.set(key(roomCode, round), targetId);
}
