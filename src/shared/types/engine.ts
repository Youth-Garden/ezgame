import {
  GameWinner,
  PlayerRole,
  type RealtimeEvent,
  type RealtimeEventLike,
} from "./room";

/**
 * Standard parameters accepted by all custom game engine hooks.
 */
export interface UseGameEngineParams<
  TWinner = GameWinner,
  TEvent extends RealtimeEventLike = RealtimeEvent,
> {
  myRole: PlayerRole;
  sendEvent: (event: TEvent) => Promise<unknown>;
  onShowResultDialog: (winner: TWinner | null) => void;
  onDismissResultDialog?: () => void;
}
