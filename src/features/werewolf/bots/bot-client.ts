/**
 * Bot client (Werewolf bots, test-only — plan §8.7).
 *
 * The host tab simulates each bot as a real Supabase client: its own
 * Supabase client (`createBotSupabaseClient` — realtime-js reuses channel
 * objects by topic per client, so sharing the singleton would hand the bot
 * the host's channel and ignore its presence key), its own channel object
 * on `room-<CODE>` (same channel name, presence key = the bot's id), its
 * own decision loop driven by the STATE_SYNCs it receives.
 * A bot never calls the engine and never touches host state — it sends
 * WEREWOLF_ACTION on its own channel exactly like a non-host human
 * (submitAction, non-host branch), and the host applies it.
 *
 * A bot derives its role from the shared deal seed, like every client
 * (deriveWerewolfRoles). It has no screen: its state is visible only in
 * the host tab's bot log (§8.2.3). Bots die with the host tab (G-5): the
 * manager hook stops every client on unmount, and closing the tab drops
 * the socket, so presence `leave` fires for every bot.
 */
import type { RealtimeChannel, SupabaseClient } from "@supabase/supabase-js";
import { createBotSupabaseClient } from "@/shared/lib/supabase";
import { PlayerRole } from "@/shared/types";
import {
  deriveExecutionerTarget,
  deriveWerewolfRoles,
  isPackRole,
} from "../utils/werewolf-rules";
import {
  WerewolfActionType,
  WerewolfPhase,
  WerewolfRole,
  WerewolfSeerResult,
  WerewolfRealtimeEventType,
  type WerewolfRealtimeEvent,
  type WerewolfSyncState,
} from "../types";
import {
  decideBotActions,
  randomBotDelayMs,
  type BotAction,
  type BotPublicPlayer,
} from "./bot-decisions";
import {
  getCoordinatedWolfTarget,
  setCoordinatedWolfTarget,
} from "./bot-coordination";

export type BotLogAction = WerewolfActionType | "ABSTAIN";

/** One log line (§8.2.3): every action a bot sends, with its context. */
export interface BotLogEntry {
  timestamp: number;
  botId: string;
  botName: string;
  phase: WerewolfPhase;
  round: number;
  actionType: BotLogAction;
  targetId: string | null;
  /** Roster name for the target, when the bot knows it (from GAME_START). */
  targetName?: string;
  note?: string;
}

export interface BotClientOptions {
  roomCode: string;
  clientId: string;
  name: string;
  onLog?: (entry: BotLogEntry) => void;
}

interface BotDeal {
  seed: number;
  playerIds: string[];
}

const REQUEST_SYNC_DELAY_MS = 800;

export class BotClient {
  readonly clientId: string;
  readonly name: string;
  private readonly roomCode: string;
  private readonly onLog?: (entry: BotLogEntry) => void;

  private channel: RealtimeChannel | null = null;
  private supabaseClient: SupabaseClient | null = null;
  private started = false;
  private deal: BotDeal | null = null;
  private roles: WerewolfRole[] | null = null;
  private roster = new Map<string, { name: string; avatarUrl: string }>();
  private phase: WerewolfPhase | null = null;
  private round = 0;
  private syncPlayers: BotPublicPlayer[] = [];
  private pendingHunterId: string | null = null;
  private phaseDeadline: number | null = null;
  private inspected = new Map<string, WerewolfSeerResult>();
  private witchVictim: { victimId: string; round: number } | null = null;
  private witchHealUsed = false;
  private witchPoisonUsed = false;
  private lastProtectedPlayerId: string | null = null;
  private actedKey: string | null = null;
  private actionTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(options: BotClientOptions) {
    this.roomCode = options.roomCode;
    this.clientId = options.clientId;
    this.name = options.name;
    this.onLog = options.onLog;
  }

  /** Join the room channel and start the decision loop. */
  start(): void {
    if (this.started) return;
    this.started = true;
    const supabase = createBotSupabaseClient();
    this.supabaseClient = supabase;
    const channel = supabase.channel(`room-${this.roomCode}`, {
      config: {
        private: false,
        presence: { key: this.clientId },
        broadcast: { self: false, ack: true },
      },
    });
    this.channel = channel;
    channel
      .on("broadcast", { event: "game_event" }, ({ payload }) => {
        if (payload) this.handleGameEvent(payload as WerewolfRealtimeEvent);
      })
      .subscribe(async (status) => {
        if (status !== "SUBSCRIBED") return;
        await channel.track({
          id: this.clientId,
          role: PlayerRole.SPECTATOR,
          joinedAt: Date.now(),
          name: this.name,
          avatarSeed: this.clientId,
          avatarStyle: "bottts-neutral",
          isBot: true,
        });
        // Late joiners ask the host for the current deal + state, like
        // any human client (REQUEST_SYNC, hasDeal = whether we hold one).
        setTimeout(() => {
          if (!this.started) return;
          void this.sendEvent({
            type: WerewolfRealtimeEventType.WEREWOLF_REQUEST_SYNC,
            payload: {
              from: this.clientId,
              timestamp: Date.now(),
              hasDeal: this.deal !== null,
            },
          });
        }, REQUEST_SYNC_DELAY_MS);
      });
  }

  /** Leave the channel and stop the decision loop (G-5). */
  stop(): void {
    this.started = false;
    if (this.actionTimer) {
      clearTimeout(this.actionTimer);
      this.actionTimer = null;
    }
    if (this.channel) {
      this.supabaseClient?.removeChannel(this.channel);
      this.channel = null;
    }
    // The bot owns its client (one socket per bot): disconnect it so its
    // presence `leave` fires immediately (G-5).
    this.supabaseClient?.realtime.disconnect();
    this.supabaseClient = null;
  }

  private async sendEvent(event: WerewolfRealtimeEvent): Promise<void> {
    if (!this.channel) return;
    try {
      await this.channel.send({
        type: "broadcast",
        event: "game_event",
        payload: event,
      });
    } catch {
      // Broadcast failures are non-fatal; the next state sync recovers.
    }
  }

  private log(
    phase: WerewolfPhase,
    actionType: BotLogAction,
    targetId: string | null,
    note?: string,
  ): void {
    this.onLog?.({
      timestamp: Date.now(),
      botId: this.clientId,
      botName: this.name,
      phase,
      round: this.round,
      actionType,
      targetId,
      targetName: targetId ? this.roster.get(targetId)?.name : undefined,
      note,
    });
  }

  private handleGameEvent(event: WerewolfRealtimeEvent): void {
    switch (event.type) {
      case WerewolfRealtimeEventType.WEREWOLF_GAME_START: {
        const { seed, playerIds, roster } = event.payload as {
          seed: number;
          playerIds: string[];
          roster?: { id: string; name: string; avatarUrl: string }[];
        };
        // A re-deal (new match from the same room) resets per-game memory.
        this.deal = { seed, playerIds };
        this.roles = deriveWerewolfRoles(playerIds.length, seed);
        this.roster = new Map(
          (roster ?? []).map((entry) => [
            entry.id,
            { name: entry.name, avatarUrl: entry.avatarUrl },
          ]),
        );
        this.inspected.clear();
        this.witchVictim = null;
        this.witchHealUsed = false;
        this.witchPoisonUsed = false;
        this.lastProtectedPlayerId = null;
        this.actedKey = null;
        break;
      }
      case WerewolfRealtimeEventType.WEREWOLF_STATE_SYNC: {
        const syncState = event.payload.state as WerewolfSyncState;
        this.phase = syncState.phase as WerewolfPhase;
        this.round = syncState.round;
        this.syncPlayers = syncState.players.map((player) => ({
          id: player.id,
          isAlive: player.isAlive,
          votedTargetId: player.votedTargetId,
        }));
        this.pendingHunterId = syncState.pendingHunterShot?.hunterId ?? null;
        this.phaseDeadline =
          typeof event.payload.phaseDeadline === "number"
            ? event.payload.phaseDeadline
            : null;
        this.maybeAct();
        break;
      }
      case WerewolfRealtimeEventType.WEREWOLF_CONVERTED: {
        // The pack turned someone: fold it into the local deal view.
        // Own role, pack lists and Seer memory all read this.roles.
        if (this.deal && this.roles) {
          const index = this.deal.playerIds.indexOf(event.payload.playerId);
          if (index >= 0) {
            this.roles[index] = WerewolfRole.WEREWOLF;
          }
        }
        break;
      }
      case WerewolfRealtimeEventType.WEREWOLF_PRIVATE_REVEAL: {
        // Only the Witch this reveal is for acts on it; every other
        // client (bot or human) ignores it.
        if (event.payload.forPlayerId !== this.clientId) break;
        this.witchVictim = {
          victimId: event.payload.victimId,
          round: this.round,
        };
        break;
      }
      default:
        break;
    }
  }

  private maybeAct(): void {
    if (!this.deal || !this.roles || this.phase === null) return;
    // A chained Hunter shot repeats the same phase + round with a new
    // pending hunter, so the key must include the hunter for HUNTER_SHOT.
    const key =
      this.phase === WerewolfPhase.HUNTER_SHOT
        ? `${this.phase}:${this.round}:${this.pendingHunterId ?? ""}`
        : `${this.phase}:${this.round}`;
    if (this.actedKey === key) return;
    // Claim this phase/round now: a duplicate sync must not schedule twice.
    this.actedKey = key;
    const phase = this.phase;
    const round = this.round;
    const delay = randomBotDelayMs();
    this.actionTimer = setTimeout(() => {
      this.actionTimer = null;
      // Never act after the phase moved on or the deadline passed — the
      // host's timeout skips a slow bot, same as a slow human.
      if (!this.started || this.phase !== phase || this.round !== round) {
        return;
      }
      if (this.phaseDeadline !== null && Date.now() >= this.phaseDeadline) {
        this.log(phase, "ABSTAIN", null, "phase deadline passed");
        return;
      }
      // Decide at fire time, from the freshest sync: a wolf bot that was
      // scheduled first follows a pack vote that landed after phase start
      // (a human wolf's, or the first wolf bot's) instead of its own
      // stale pick, and a day voter follows the plurality as it forms.
      const actions = this.decideActionsFor(phase);
      if (actions.length === 0) return;
      void this.sendActions(phase, actions);
    }, delay);
  }

  private decideActionsFor(phase: WerewolfPhase): BotAction[] {
    if (!this.deal || !this.roles) return [];
    const ownIndex = this.deal.playerIds.indexOf(this.clientId);
    if (ownIndex < 0) return [];
    const role = this.roles[ownIndex];
    // The Dream Wolf sleeps until a pack member dies: dormant it knows
    // nothing of the pack; awake it joins (and learns) the pack like any
    // other wolf. Deaths are public, so this is legitimately known.
    const dreamWolfAwake =
      role === WerewolfRole.DREAM_WOLF &&
      this.deal.playerIds.some((id, index) => {
        if (id === this.clientId) return false;
        const otherRole = this.roles?.[index];
        const syncPlayer = this.syncPlayers.find((player) => player.id === id);
        return (
          otherRole !== undefined &&
          isPackRole(otherRole) &&
          syncPlayer !== undefined &&
          !syncPlayer.isAlive
        );
      });
    const packPlayerIds =
      isPackRole(role) || role === WerewolfRole.MINION || dreamWolfAwake
        ? this.deal.playerIds.filter((id, index) => {
            const packRole = this.roles?.[index];
            return packRole
              ? isPackRole(packRole) || packRole === WerewolfRole.DREAM_WOLF
              : false;
          })
        : [];
    // The Executioner derives its target from the deal seed; if the
    // target is dead while the game continues, it died unlynched and
    // this bot has become the Fool.
    const execTargetId =
      role === WerewolfRole.EXECUTIONER
        ? deriveExecutionerTarget(
            this.deal.playerIds,
            this.roles,
            this.deal.seed,
          )
        : null;
    const execTarget = execTargetId
      ? this.syncPlayers.find((player) => player.id === execTargetId)
      : undefined;
    const effectiveRole =
      execTarget && !execTarget.isAlive ? WerewolfRole.FOOL : role;
    const actions = decideBotActions({
      botId: this.clientId,
      role: effectiveRole,
      phase,
      players: this.syncPlayers,
      packPlayerIds,
      packVoteTargetId:
        phase === WerewolfPhase.NIGHT_WEREWOLF
          ? getCoordinatedWolfTarget(this.roomCode, this.round)
          : null,
      inspected: this.inspected,
      witchVictimId:
        this.witchVictim && this.witchVictim.round === this.round
          ? this.witchVictim.victimId
          : null,
      witchHealUsed: this.witchHealUsed,
      witchPoisonUsed: this.witchPoisonUsed,
      lastProtectedPlayerId: this.lastProtectedPlayerId,
      pendingHunterId: this.pendingHunterId,
      executionerTargetId: execTargetId,
      dreamWolfAwake,
    });
    // Record the pack's pick so the other wolf bots in this tab follow it.
    if (phase === WerewolfPhase.NIGHT_WEREWOLF) {
      const killVote = actions.find(
        (action) => action.actionType === WerewolfActionType.KILL_VOTE,
      );
      if (killVote?.targetId) {
        setCoordinatedWolfTarget(this.roomCode, this.round, killVote.targetId);
      }
    }
    return actions;
  }

  private async sendActions(
    phase: WerewolfPhase,
    actions: BotAction[],
  ): Promise<void> {
    for (const action of actions) {
      await this.sendEvent({
        type: WerewolfRealtimeEventType.WEREWOLF_ACTION,
        payload: {
          actorId: this.clientId,
          actionType: action.actionType,
          targetId: action.targetId,
          timestamp: Date.now(),
        },
      });
      this.log(phase, action.actionType, action.targetId);
      // Local mirrors of what a human client learns from its own action:
      // the Seer result from the deterministic deck, the protected player,
      // the spent potions. The engine stays the authority and rejects a
      // second potion use with WITCH_POTION_USED.
      if (
        action.actionType === WerewolfActionType.INSPECT &&
        action.targetId &&
        this.deal &&
        this.roles
      ) {
        const targetIndex = this.deal.playerIds.indexOf(action.targetId);
        const targetRole = targetIndex >= 0 ? this.roles[targetIndex] : null;
        if (targetRole) {
          this.inspected.set(
            action.targetId,
            isPackRole(targetRole) || targetRole === WerewolfRole.LYCAN
              ? WerewolfSeerResult.WEREWOLF
              : WerewolfSeerResult.VILLAGER,
          );
        }
      }
      if (action.actionType === WerewolfActionType.PROTECT && action.targetId) {
        this.lastProtectedPlayerId = action.targetId;
      }
      if (action.actionType === WerewolfActionType.WITCH_HEAL) {
        this.witchHealUsed = true;
      }
      if (action.actionType === WerewolfActionType.WITCH_POISON) {
        this.witchPoisonUsed = true;
      }
    }
  }
}
