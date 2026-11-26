import { GameWinner, PlayerRole } from "./room";
import { type PlayerProfile } from "./player";

/**
 * Standard opponent profile representation across all game rooms.
 */
export interface OpponentProfile {
  name: string;
  avatarUrl: string;
  role: PlayerRole;
}

/**
 * Base scoreboard properties shared across all multiplayer board & table games.
 * Generic parameters allow customization for turn and winner enums while maintaining
 * consistent room state, timer, player profile, and host lifecycle contracts.
 */
export interface BaseGameScoreboardProps<
  TTurn = PlayerRole,
  TWinner = GameWinner,
> {
  currentTurn: TTurn;
  myRole: PlayerRole;
  winner?: TWinner | null;
  myProfile?: PlayerProfile;
  opponentProfile?: OpponentProfile | null;
  isOpponentOnline?: boolean;
  timeLeft?: number;
  timeFraction?: number;
  isTimerWarning?: boolean;
  isGameStarted?: boolean;
  isHost?: boolean;
  onStartGame?: () => void;
}
