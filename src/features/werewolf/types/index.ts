export enum WerewolfRole {
  WEREWOLF = "WEREWOLF",
  VILLAGER = "VILLAGER",
  SEER = "SEER",
  DOCTOR = "DOCTOR",
  GUARDIAN = "GUARDIAN",
  HUNTER = "HUNTER",
  WITCH = "WITCH",
  LYCAN = "LYCAN",
  MINION = "MINION",
  FOOL = "FOOL",
  EXECUTIONER = "EXECUTIONER",
  MAYOR = "MAYOR",
  WOLF_SEER = "WOLF_SEER",
  WOLF_CUB = "WOLF_CUB",
  KITTEN_WOLF = "KITTEN_WOLF",
  DREAM_WOLF = "DREAM_WOLF",
}

export enum WerewolfFaction {
  VILLAGE = "VILLAGE",
  WEREWOLF = "WEREWOLF",
  NEUTRAL = "NEUTRAL",
}

export enum WerewolfPhase {
  LOBBY = "LOBBY",
  NIGHT_DOCTOR = "NIGHT_DOCTOR",
  NIGHT_GUARDIAN = "NIGHT_GUARDIAN",
  NIGHT_WEREWOLF = "NIGHT_WEREWOLF",
  NIGHT_WOLF_SEER = "NIGHT_WOLF_SEER",
  NIGHT_SEER = "NIGHT_SEER",
  NIGHT_WITCH = "NIGHT_WITCH",
  DAY_DAWN = "DAY_DAWN",
  DAY_VOTE = "DAY_VOTE",
  HUNTER_SHOT = "HUNTER_SHOT",
  GAME_OVER = "GAME_OVER",
}

export enum WerewolfWinReason {
  ALL_WEREWOLVES_ELIMINATED = "ALL_WEREWOLVES_ELIMINATED",
  WEREWOLVES_DOMINATE = "WEREWOLVES_DOMINATE",
  FOOL_LYNCHED = "FOOL_LYNCHED",
  EXECUTIONER_TARGET_LYNCHED = "EXECUTIONER_TARGET_LYNCHED",
}

export enum WerewolfActionType {
  PROTECT = "PROTECT",
  KILL_VOTE = "KILL_VOTE",
  INSPECT = "INSPECT",
  ELIMINATE_VOTE = "ELIMINATE_VOTE",
  SKIP = "SKIP",
  HUNTER_SHOT = "HUNTER_SHOT",
  WITCH_HEAL = "WITCH_HEAL",
  WITCH_POISON = "WITCH_POISON",
  WOLF_SCRY = "WOLF_SCRY",
}

export enum WerewolfSeerResult {
  WEREWOLF = "WEREWOLF",
  VILLAGER = "VILLAGER",
}

export interface WerewolfPlayerInput {
  id: string;
  name: string;
  avatarUrl: string;
  isBot?: boolean;
}

export interface WerewolfPlayerState {
  id: string;
  name: string;
  avatarUrl: string;
  role: WerewolfRole;
  faction: WerewolfFaction;
  isAlive: boolean;
  isBot: boolean;
  lastProtectedRound: number | null;
  votedTargetId: string | null;
  lastInspectedPlayerId: string | null;
  lastInspectedResult: WerewolfSeerResult | null;
  /** Witch potions, once per game each; false for non-Witches. */
  witchHealUsed: boolean;
  witchPoisonUsed: boolean;
  /** Blows the Guardian has absorbed for others; the second one kills. 0 for other roles. */
  guardianHits: number;
  /** The Executioner's target (a Village player); null for other roles. Private: never broadcast. */
  executionerTargetId: string | null;
  /** Wolf Seer scry memory (her own screen only). */
  lastScryPlayerId: string | null;
  lastScryFaction: WerewolfFaction | null;
}

export interface WerewolfRoundLog {
  round: number;
  phase: WerewolfPhase;
  messageKey: string;
  actorId: string | null;
  targetId: string | null;
}

/** A Hunter eliminated this round may shoot once before the game resumes. */
export interface WerewolfHunterShot {
  hunterId: string;
  resumePhase: WerewolfPhase;
  resumeRound: number;
}

export interface WerewolfMatchState {
  phase: WerewolfPhase;
  round: number;
  players: WerewolfPlayerState[];
  nightSavedPlayerId: string | null;
  /** Who the Guardian guards this night; a wolf attack on them lands on the Guardian instead. */
  nightGuardianTargetId: string | null;
  nightKillTargetId: string | null;
  /** Second pack kill on a Wolf Cub revenge night; null on normal nights. */
  nightSecondKillTargetId: string | null;
  /** A Wolf Cub has died: the next wolf night resolves two kills. Consumed by finalizeWolfVotes. */
  cubRevengeArmed: boolean;
  /** A Kitten Wolf has died: on the next wolf night, a plain-Villager victim is turned instead of killed. Spent at that dawn. */
  kittenConvertArmed: boolean;
  /** Players the pack has turned into Werewolves. Host truth only: never synced (their public role stays Villager for most clients). */
  convertedPlayerIds: string[];
  /** Witch poison target this night: dies at dawn, bypassing any Doctor save. */
  nightPoisonTargetId: string | null;
  /** Wolf consensus votes this night: wolf id -> target id (null = abstain). */
  nightWolfVotes: Record<string, string | null>;
  pendingHunterShot: WerewolfHunterShot | null;
  lastNightEliminatedId: string | null;
  lastDayEliminatedId: string | null;
  winnerFaction: WerewolfFaction | null;
  /** Solo winner (Fool / Executioner); winnerFaction stays null then. */
  winnerPlayerId: string | null;
  winReason: WerewolfWinReason | null;
  logs: WerewolfRoundLog[];
}

/** A player's state as broadcast to everyone: no role, no faction, no inspection results. Each client derives its own role locally from the shared deal seed. */
export interface WerewolfPublicPlayerState {
  id: string;
  name: string;
  avatarUrl: string;
  isAlive: boolean;
  votedTargetId: string | null;
}

/** The match state the host broadcasts. Night targets are deliberately omitted: they are only revealed at dawn via lastNightEliminatedId and the logs. The pending Hunter shot is public: every client needs it to show the HUNTER_SHOT phase. */
export interface WerewolfPublicState {
  phase: WerewolfPhase;
  round: number;
  players: WerewolfPublicPlayerState[];
  lastNightEliminatedId: string | null;
  lastDayEliminatedId: string | null;
  winnerFaction: WerewolfFaction | null;
  winnerPlayerId: string | null;
  winReason: WerewolfWinReason | null;
  logs: WerewolfRoundLog[];
  pendingHunterShot: WerewolfHunterShot | null;
}

export interface WerewolfActionPayload {
  actionType: WerewolfActionType;
  actorId: string;
  targetId?: string | null;
}

export interface WerewolfRuleResult<TData = undefined> {
  ok: boolean;
  state: WerewolfMatchState;
  errorCode?: string;
  data?: TData;
}

export enum WerewolfRealtimeEventType {
  WEREWOLF_GAME_START = "WEREWOLF_GAME_START",
  WEREWOLF_ACTION = "WEREWOLF_ACTION",
  WEREWOLF_STATE_SYNC = "WEREWOLF_STATE_SYNC",
  WEREWOLF_REQUEST_SYNC = "WEREWOLF_REQUEST_SYNC",
  WEREWOLF_PLAYER_LEFT = "WEREWOLF_PLAYER_LEFT",
  WEREWOLF_PRIVATE_REVEAL = "WEREWOLF_PRIVATE_REVEAL",
  WEREWOLF_CONVERTED = "WEREWOLF_CONVERTED",
  WEREWOLF_CHAT = "WEREWOLF_CHAT",
}

/** Slim wire form of the public werewolf state (P1-b): the roster (name/avatarUrl) is sent once in GAME_START, so STATE_SYNC carries only the per-player live fields. */
export interface WerewolfSyncState {
  phase: string;
  round: number;
  players: Array<{
    id: string;
    isAlive: boolean;
    votedTargetId: string | null;
  }>;
  lastNightEliminatedId: string | null;
  lastDayEliminatedId: string | null;
  winnerFaction: string | null;
  winnerPlayerId: string | null;
  winReason: string | null;
  logs: Array<{
    round: number;
    phase: string;
    messageKey: string;
    actorId: string | null;
    targetId: string | null;
  }>;
  pendingHunterShot: {
    hunterId: string;
    resumePhase: string;
    resumeRound: number;
  } | null;
}

export type WerewolfRealtimeEvent =
  | {
      type: WerewolfRealtimeEventType.WEREWOLF_GAME_START;
      payload: {
        seed: number;
        playerIds: string[];
        roster: Array<{
          id: string;
          name: string;
          avatarUrl: string;
        }>;
        startedBy: string;
        timestamp: number;
      };
    }
  | {
      type: WerewolfRealtimeEventType.WEREWOLF_ACTION;
      payload: {
        actorId: string;
        actionType: string;
        targetId?: string | null;
        timestamp: number;
      };
    }
  | {
      type: WerewolfRealtimeEventType.WEREWOLF_STATE_SYNC;
      payload: {
        state: WerewolfSyncState;
        phaseDeadline: number | null;
        timestamp: number;
        seq: number;
        serverTime: number;
      };
    }
  | {
      type: WerewolfRealtimeEventType.WEREWOLF_REQUEST_SYNC;
      payload: {
        from: string;
        timestamp: number;
        hasDeal: boolean;
      };
    }
  | {
      type: WerewolfRealtimeEventType.WEREWOLF_PLAYER_LEFT;
      payload: {
        playerId: string;
        timestamp: number;
      };
    }
  | {
      type: WerewolfRealtimeEventType.WEREWOLF_PRIVATE_REVEAL;
      payload: {
        // Trust model (plan D-1, option A): this is a broadcast, so every
        // client receives it — only the client whose id matches
        // forPlayerId acts on it. That is no weaker than today's design:
        // roles are derived locally from a shared seed, so a modified
        // client can already learn every role; the payload is visible to
        // anyone inspecting network traffic, exactly like the seed is.
        forPlayerId: string;
        victimId: string;
        timestamp: number;
      };
    }
  | {
      type: WerewolfRealtimeEventType.WEREWOLF_CONVERTED;
      payload: {
        // Broadcast like the Witch reveal (same trust model): every
        // client receives it, but only the converted player's client and
        // the pack's clients fold it into their local view.
        playerId: string;
        timestamp: number;
      };
    }
  | {
      type: WerewolfRealtimeEventType.WEREWOLF_CHAT;
      payload: {
        // Discussion only: no role or faction rides in a chat message.
        senderId: string;
        senderName: string;
        text: string;
        timestamp: number;
      };
    };
