import { GameWinner, PlayerRole, type RealtimeEvent } from "./room";

/**
 * Standard parameters accepted by all custom game engine hooks.
 */
export interface UseGameEngineParams<TWinner = GameWinner> {
  myRole: PlayerRole;
  sendEvent: (event: RealtimeEvent) => Promise<unknown>;
  onShowResultDialog: (winner: TWinner | null) => void;
  onDismissResultDialog?: () => void;
}
