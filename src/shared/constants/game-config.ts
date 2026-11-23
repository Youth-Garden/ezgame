import { GameType } from "@/shared/types/room";

/**
 * Common configuration shared by all realtime turn-based PvP games.
 */
export interface BaseGameConfig {
  gameType: GameType;
  title: string;
  defaultRoomCode: string;
  /**
   * Turn timer countdown in seconds (0 = unlimited / no timer).
   */
  turnTimeLimitSeconds: number;
  /**
   * Warning threshold in seconds to trigger pulsing timer animation or urgent sound.
   */
  warningThresholdSeconds: number;
  /**
   * Minimum players required to start the match (default 2 for PvP 1v1).
   */
  minPlayers: number;
  /**
   * Maximum players accommodated in the match (default 2 for PvP 1v1).
   */
  maxPlayers: number;
  /**
   * Available time limit presets (seconds) selectable for the game room.
   */
  timeOptions?: readonly number[];
  /**
   * When true, running out of turn time causes immediate defeat (sudden death loss)
   * instead of merely passing the turn to the opponent.
   */
  timeoutDefeat?: boolean;
}

