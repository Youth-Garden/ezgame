/**
 * Bot decisions (Werewolf bots, test-only — plan §8.3).
 *
 * Pure functions: every rule in the §8.3 decision table, unit-testable with
 * an injected `random`. A bot decides from exactly what a human client
 * knows — the public state, its own derived role, its own inspection
 * history, and (for the Witch) the private reveal. It never reads the host
 * state, another player's derived role, or the engine.
 */
import {
  WerewolfActionType,
  WerewolfPhase,
  WerewolfRole,
  WerewolfSeerResult,
} from "../types";

/** One alive player as the bot sees them in the public state. */
export interface BotPublicPlayer {
  id: string;
  isAlive: boolean;
  votedTargetId: string | null;
}

/** Everything a bot decision may read. */
export interface BotDecisionInput {
  botId: string;
  role: WerewolfRole;
  phase: WerewolfPhase;
  players: BotPublicPlayer[];
  /**
   * Ids of the wolf pack. Only populated when this bot is a Werewolf or a
   * Minion — the two roles that know the pack from the deal. Every other
   * role passes an empty list: it must not know the pack.
   */
  packPlayerIds: readonly string[];
  /**
   * Night-kill target the pack already agreed on (host-tab coordination,
   * see decideWolfKillVote). Null when no wolf has picked yet this round.
   */
  packVoteTargetId?: string | null;
  /** Past inspections of this bot: player id -> Seer result. */
  inspected: ReadonlyMap<string, WerewolfSeerResult>;
  /** Wolf victim revealed to the Witch this round; null = no reveal arrived. */
  witchVictimId: string | null;
  witchHealUsed: boolean;
  witchPoisonUsed: boolean;
  /** Player this Doctor bot protected last night (consecutive-protect ban). */
  lastProtectedPlayerId: string | null;
  /** Hunter awaiting a shot this phase (may be dead); null when unknown. */
  pendingHunterId?: string | null;
  /** The Executioner's target, derived from the deal; null for other roles. */
  executionerTargetId?: string | null;
  /** Dream Wolf only: true once another pack member has died and it hunts with the pack. */
  dreamWolfAwake?: boolean;
  /** Injectable randomness; defaults to Math.random. */
  random?: () => number;
}

export interface BotAction {
  actionType: WerewolfActionType;
  targetId: string | null;
}

function rng(input: BotDecisionInput): () => number {
  return input.random ?? Math.random;
}

function pickRandom<T>(items: readonly T[], random: () => number): T {
  return items[Math.floor(random() * items.length)];
}

function alivePlayers(input: BotDecisionInput): BotPublicPlayer[] {
  return input.players.filter((player) => player.isAlive);
}

function aliveOthers(input: BotDecisionInput): BotPublicPlayer[] {
  return alivePlayers(input).filter((player) => player.id !== input.botId);
}

function isPackMember(input: BotDecisionInput, playerId: string): boolean {
  return input.packPlayerIds.includes(playerId);
}

/**
 * Doctor: protect a random alive player — not self 80% of the time, self
 * 20% — never the player protected last night. No valid target → null
 * (the caller sends SKIP).
 */
export function decideDoctorProtect(input: BotDecisionInput): string | null {
  const random = rng(input);
  const candidates = alivePlayers(input).filter(
    (player) => player.id !== input.lastProtectedPlayerId,
  );
  if (candidates.length === 0) return null;
  const others = candidates.filter((player) => player.id !== input.botId);
  if (others.length > 0 && random() < 0.8) return pickRandom(others, random).id;
  const self = candidates.find((player) => player.id === input.botId);
  if (self) return self.id;
  return pickRandom(candidates, random).id;
}

/**
 * Wolf night vote: follow the pack's agreed target when one exists,
 * otherwise pick a random alive non-wolf (and the caller records the pick
 * so the other wolf bots follow it). Never votes a pack member.
 *
 * The agreed target does NOT come from the public state: night wolf votes
 * are never broadcast — the engine keeps them in `nightWolfVotes`, and
 * `votedTargetId` is only set by the day vote. So a bot can never read a
 * human wolf's night vote from a sync (the plan's §8.3 "follow the human's
 * vote" assumes otherwise); wolf bots coordinate through the host tab's
 * shared registry instead, and a human wolf's vote simply joins the same
 * majority tally. No valid target → null.
 */
export function decideWolfKillVote(input: BotDecisionInput): string | null {
  const random = rng(input);
  const agreed = input.packVoteTargetId ?? null;
  if (agreed !== null) {
    const target = alivePlayers(input).find(
      (player) => player.id === agreed && !isPackMember(input, player.id),
    );
    if (target) return target.id;
  }
  const targets = aliveOthers(input).filter(
    (player) => !isPackMember(input, player.id),
  );
  if (targets.length === 0) return null;
  return pickRandom(targets, random).id;
}

/** Seer: inspect a random alive player never inspected before, never self. */
export function decideSeerInspect(input: BotDecisionInput): string | null {
  const random = rng(input);
  const candidates = aliveOthers(input).filter(
    (player) => !input.inspected.has(player.id),
  );
  if (candidates.length === 0) return null;
  return pickRandom(candidates, random).id;
}

/**
 * Witch heal: never heal blind — with no reveal, return null even though
 * a potion is left (a blind heal would mask a missing reveal, §8.3).
 * With a reveal, always heal when the victim is the Witch herself,
 * otherwise heal with 70% probability. A spent potion → null.
 */
export function decideWitchHeal(input: BotDecisionInput): string | null {
  if (input.witchHealUsed || input.witchVictimId === null) return null;
  const victim = alivePlayers(input).find(
    (player) => player.id === input.witchVictimId,
  );
  if (!victim) return null;
  if (input.witchVictimId === input.botId) return input.witchVictimId;
  return rng(input)() < 0.7 ? input.witchVictimId : null;
}

/**
 * Witch poison: 15% per night, a random alive player other than self.
 * A spent potion → null.
 */
export function decideWitchPoison(input: BotDecisionInput): string | null {
  if (input.witchPoisonUsed) return null;
  if (rng(input)() >= 0.15) return null;
  const targets = aliveOthers(input);
  if (targets.length === 0) return null;
  return pickRandom(targets, rng(input)).id;
}

/**
 * Day vote: weighted random among alive players other than self — ×3
 * toward a player this bot inspected as WEREWOLF, ×2 toward the current
 * plurality target in the public votes (follow the room), ×0 for pack
 * members (wolf / Minion bots never vote their own pack). Abstain 10% →
 * null. A Minion bot votes a random alive non-pack player (same weights,
 * with no inspections of its own it follows the room).
 */
export function decideDayVote(input: BotDecisionInput): string | null {
  const random = rng(input);
  // The Fool plays to be lynched: it votes for itself most days.
  if (input.role === WerewolfRole.FOOL && random() < 0.7) {
    return input.botId;
  }
  // The Executioner always pushes its target.
  if (input.role === WerewolfRole.EXECUTIONER && input.executionerTargetId) {
    const target = alivePlayers(input).find(
      (player) => player.id === input.executionerTargetId,
    );
    if (target) return target.id;
  }
  if (random() < 0.1) return null;
  const candidates = aliveOthers(input).filter(
    (player) => !isPackMember(input, player.id),
  );
  if (candidates.length === 0) return null;
  const voteCounts = new Map<string, number>();
  for (const player of alivePlayers(input)) {
    if (player.votedTargetId) {
      voteCounts.set(
        player.votedTargetId,
        (voteCounts.get(player.votedTargetId) ?? 0) + 1,
      );
    }
  }
  const maxVotes = Math.max(0, ...voteCounts.values());
  const weights = candidates.map((player) => {
    let weight = 1;
    if (input.inspected.get(player.id) === WerewolfSeerResult.WEREWOLF) {
      weight *= 3;
    }
    if (maxVotes > 0 && voteCounts.get(player.id) === maxVotes) {
      weight *= 2;
    }
    return weight;
  });
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  let roll = random() * totalWeight;
  for (let index = 0; index < candidates.length; index += 1) {
    roll -= weights[index];
    if (roll < 0) return candidates[index].id;
  }
  return candidates[candidates.length - 1].id;
}

/**
 * Hunter shot: shoot a player this bot inspected as WEREWOLF if one is
 * still alive, else a random alive player other than self.
 */
export function decideHunterShot(input: BotDecisionInput): string | null {
  const random = rng(input);
  const knownWolf = aliveOthers(input).find(
    (player) => input.inspected.get(player.id) === WerewolfSeerResult.WEREWOLF,
  );
  if (knownWolf) return knownWolf.id;
  const targets = aliveOthers(input);
  if (targets.length === 0) return null;
  return pickRandom(targets, random).id;
}

/** Wolf Seer: scry a random alive non-pack player, never self. */
export function decideWolfScry(input: BotDecisionInput): string | null {
  const random = rng(input);
  const candidates = aliveOthers(input).filter(
    (player) => !isPackMember(input, player.id),
  );
  if (candidates.length === 0) return null;
  return pickRandom(candidates, random).id;
}

/** Random 0.5–2 s delay from phase start, so bots act in a human-like burst. */
export function randomBotDelayMs(random: () => number = Math.random): number {
  return 500 + random() * 1500;
}

/**
 * The §8.3 table as one dispatcher: the actions this bot sends for its
 * phase and role, in send order. Empty = no action (abstain, or a passive
 * role at night). A lone SKIP ends the bot's turn when it has a turn but
 * nothing to do (no valid target); the host's phase timeout is the
 * backstop. The Witch may return three actions (heal then poison then
 * SKIP — the SKIP ends her turn, since a potion use does not advance the
 * phase).
 */
export function decideBotActions(input: BotDecisionInput): BotAction[] {
  const isAlive = alivePlayers(input).some(
    (player) => player.id === input.botId,
  );
  // A Hunter answers the shot even dead — but only the pending Hunter, never
  // any other dead Hunter.
  if (input.phase === WerewolfPhase.HUNTER_SHOT) {
    if (input.role !== WerewolfRole.HUNTER) return [];
    if (
      input.pendingHunterId !== undefined &&
      input.pendingHunterId !== null &&
      input.pendingHunterId !== input.botId
    ) {
      return [];
    }
  } else if (!isAlive) {
    return [];
  }

  switch (input.phase) {
    case WerewolfPhase.NIGHT_DOCTOR: {
      if (input.role !== WerewolfRole.DOCTOR) return [];
      const target = decideDoctorProtect(input);
      return [
        target === null
          ? { actionType: WerewolfActionType.SKIP, targetId: null }
          : { actionType: WerewolfActionType.PROTECT, targetId: target },
      ];
    }
    case WerewolfPhase.NIGHT_GUARDIAN: {
      if (input.role !== WerewolfRole.GUARDIAN) return [];
      // Same instincts as the Doctor: guard a random alive player,
      // usually not itself.
      const target = decideDoctorProtect(input);
      return [
        target === null
          ? { actionType: WerewolfActionType.SKIP, targetId: null }
          : { actionType: WerewolfActionType.PROTECT, targetId: target },
      ];
    }
    case WerewolfPhase.NIGHT_WEREWOLF: {
      if (
        input.role !== WerewolfRole.WEREWOLF &&
        input.role !== WerewolfRole.WOLF_SEER &&
        input.role !== WerewolfRole.WOLF_CUB &&
        input.role !== WerewolfRole.KITTEN_WOLF &&
        !(input.role === WerewolfRole.DREAM_WOLF && input.dreamWolfAwake)
      ) {
        return [];
      }
      const target = decideWolfKillVote(input);
      return [
        target === null
          ? { actionType: WerewolfActionType.SKIP, targetId: null }
          : { actionType: WerewolfActionType.KILL_VOTE, targetId: target },
      ];
    }
    case WerewolfPhase.NIGHT_WOLF_SEER: {
      if (input.role !== WerewolfRole.WOLF_SEER) return [];
      const target = decideWolfScry(input);
      return [
        target === null
          ? { actionType: WerewolfActionType.SKIP, targetId: null }
          : { actionType: WerewolfActionType.WOLF_SCRY, targetId: target },
      ];
    }
    case WerewolfPhase.NIGHT_SEER: {
      if (input.role !== WerewolfRole.SEER) return [];
      const target = decideSeerInspect(input);
      return [
        target === null
          ? { actionType: WerewolfActionType.SKIP, targetId: null }
          : { actionType: WerewolfActionType.INSPECT, targetId: target },
      ];
    }
    case WerewolfPhase.NIGHT_WITCH: {
      if (input.role !== WerewolfRole.WITCH) return [];
      const actions: BotAction[] = [];
      const healTarget = decideWitchHeal(input);
      if (healTarget !== null) {
        actions.push({
          actionType: WerewolfActionType.WITCH_HEAL,
          targetId: healTarget,
        });
      }
      const poisonTarget = decideWitchPoison(input);
      if (poisonTarget !== null) {
        actions.push({
          actionType: WerewolfActionType.WITCH_POISON,
          targetId: poisonTarget,
        });
      }
      // A potion use stays in NIGHT_WITCH (the engine does not advance),
      // so end the turn with SKIP once the potions are done; SKIP alone
      // (or the phase timeout) ends a turn with no potion use.
      actions.push({ actionType: WerewolfActionType.SKIP, targetId: null });
      return actions;
    }
    case WerewolfPhase.DAY_VOTE: {
      const target = decideDayVote(input);
      return target === null
        ? []
        : [
            {
              actionType: WerewolfActionType.ELIMINATE_VOTE,
              targetId: target,
            },
          ];
    }
    case WerewolfPhase.HUNTER_SHOT: {
      if (input.role !== WerewolfRole.HUNTER) return [];
      const target = decideHunterShot(input);
      return target === null
        ? []
        : [
            {
              actionType: WerewolfActionType.HUNTER_SHOT,
              targetId: target,
            },
          ];
    }
    default:
      return [];
  }
}
