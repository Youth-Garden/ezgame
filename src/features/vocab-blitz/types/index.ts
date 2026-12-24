import { PlayerRole, type RealtimeEvent } from "@/shared/types/room";

export enum VocabBlitzRealtimeEventType {
  GAME_MOVE = "GAME_MOVE",
}

export type VocabBlitzRealtimeEvent =
  | RealtimeEvent
  | {
      type: VocabBlitzRealtimeEventType.GAME_MOVE;
      payload: {
        row: number;
        col: number;
        round: number;
        player: PlayerRole.HOST | PlayerRole.GUEST;
        points: number;
        timestamp: number;
      };
    };
