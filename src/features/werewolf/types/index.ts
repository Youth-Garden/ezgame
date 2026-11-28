export enum WerewolfRole {
  WEREWOLF = "WEREWOLF",
  VILLAGER = "VILLAGER",
  SEER = "SEER",
  DOCTOR = "DOCTOR",
  HUNTER = "HUNTER",
}

export enum WerewolfFaction {
  VILLAGE = "VILLAGE",
  WEREWOLF = "WEREWOLF",
}

export enum WerewolfPhase {
  LOBBY = "LOBBY",
  NIGHT_DOCTOR = "NIGHT_DOCTOR",
  NIGHT_WEREWOLF = "NIGHT_WEREWOLF",
  NIGHT_SEER = "NIGHT_SEER",
  DAY_DAWN = "DAY_DAWN",
  DAY_VOTE = "DAY_VOTE",
  HUNTER_SHOT = "HUNTER_SHOT",
  GAME_OVER = "GAME_OVER",
}

export enum WerewolfWinReason {
  ALL_WEREWOLVES_ELIMINATED = "ALL_WEREWOLVES_ELIMINATED",
  WEREWOLVES_DOMINATE = "WEREWOLVES_DOMINATE",
}

export enum WerewolfActionType {
  PROTECT = "PROTECT",
  KILL_VOTE = "KILL_VOTE",
  INSPECT = "INSPECT",
  ELIMINATE_VOTE = "ELIMINATE_VOTE",
  SKIP = "SKIP",
  HUNTER_SHOT = "HUNTER_SHOT",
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
  nightKillTargetId: string | null;
  /** Wolf consensus votes this night: wolf id -> target id (null = abstain). */
  nightWolfVotes: Record<string, string | null>;
  pendingHunterShot: WerewolfHunterShot | null;
  lastNightEliminatedId: string | null;
  lastDayEliminatedId: string | null;
  winnerFaction: WerewolfFaction | null;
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
