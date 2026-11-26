import { BaseGameConfig } from "@/shared/constants/game-config";
import { GameType } from "@/shared/types/room";

/**
 * Werewolf (Ma Sói) configuration: a social deduction game for 6-12 players.
 * Night actions and day votes run on timers instead of a per-turn clock,
 * so `timeoutDefeat` stays false — running out of time skips the action.
 */
export interface WerewolfGameConfig extends BaseGameConfig {
  /** Seconds allowed for a night action (Doctor / Werewolf / Seer). */
  nightActionTimeoutSeconds: number;
  /** Seconds allowed for the day vote. */
  dayVoteTimeoutSeconds: number;
}

export const DEFAULT_WEREWOLF_CONFIG: WerewolfGameConfig = {
  gameType: GameType.WEREWOLF,
  title: "Werewolf",
  defaultRoomCode: "",
  turnTimeLimitSeconds: 30,
  warningThresholdSeconds: 10,
  timeoutDefeat: false,
  minPlayers: 6,
  maxPlayers: 12,
  timeOptions: [30, 60, 90] as const,
  nightActionTimeoutSeconds: 30,
  dayVoteTimeoutSeconds: 60,
};
