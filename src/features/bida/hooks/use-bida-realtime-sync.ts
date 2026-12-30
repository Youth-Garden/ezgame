"use client";

import { useCallback, useEffect, useRef } from "react";
import { GameWinner, PlayerRole, RealtimeEventType } from "@/shared/types/room";
import {
  BidaRealtimeEventType,
  type BidaBall,
  type BidaFoulCode,
  type BidaRealtimeEvent,
} from "../types";
import {
  buildSyncPayload,
  hasMatchProgressed,
  type BidaMatchSnapshot,
  type SeatRole,
} from "../utils/bida-match";

export interface UseBidaRealtimeSyncParams {
  myRole: PlayerRole;
  snapshot: BidaMatchSnapshot;
  sendEventRef: React.MutableRefObject<
    (event: BidaRealtimeEvent) => Promise<void>
  >;
  onSurrender: (winner: GameWinner) => void;
  resetGame: (startingPlayer: PlayerRole.HOST | PlayerRole.GUEST) => void;
  applyShot: (
    player: PlayerRole.HOST | PlayerRole.GUEST,
    cueAngle: number,
    power: number,
    cueBallX: number,
    cueBallY: number,
    englishX?: number,
    englishY?: number,
  ) => void;
  applyAuthoritativeSync: (payload: {
    balls: BidaBall[];
    currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
    assignedGroups?: {
      [PlayerRole.HOST]: string | null;
      [PlayerRole.GUEST]: string | null;
    };
    winner?: PlayerRole | null;
    foulCode?: BidaFoulCode | null;
    isBallInHand?: boolean;
    isBreakShot?: boolean;
    breaker?: SeatRole;
  }) => void;
  passTurnTimeout: (nextTurn: PlayerRole.HOST | PlayerRole.GUEST) => void;
}

export function useBidaRealtimeSync({
  myRole,
  snapshot,
  sendEventRef,
  onSurrender,
  resetGame,
  applyShot,
  applyAuthoritativeSync,
  passTurnTimeout,
}: UseBidaRealtimeSyncParams) {
  const snapshotRef = useRef(snapshot);
  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  const handleRealtimeEvent = useCallback(
    (event: BidaRealtimeEvent) => {
      if (event.type === RealtimeEventType.REQUEST_ROOM_SYNC) {
        if (hasMatchProgressed(snapshotRef.current)) {
          sendEventRef
            .current({
              type: BidaRealtimeEventType.RESPONSE_BIDA_SYNC,
              payload: buildSyncPayload(snapshotRef.current, Date.now()),
            })
            .catch((error) =>
              console.error("Failed to respond to bida sync request:", error),
            );
        }
      } else if (
        event.type === BidaRealtimeEventType.BIDA_STATE_SYNC ||
        event.type === BidaRealtimeEventType.RESPONSE_BIDA_SYNC
      ) {
        applyAuthoritativeSync({
          balls: event.payload.balls as BidaBall[],
          currentTurn: event.payload.currentTurn,
          assignedGroups: event.payload.assignedGroups,
          winner: event.payload.winner,
          foulCode: event.payload.foulCode,
          isBallInHand: event.payload.isBallInHand,
          isBreakShot: event.payload.isBreakShot,
          breaker: event.payload.breaker,
        });
      } else if (event.type === BidaRealtimeEventType.BIDA_SHOT) {
        if (event.payload.player !== myRole) {
          applyShot(
            event.payload.player,
            event.payload.cueAngle,
            event.payload.power,
            event.payload.cueBallX,
            event.payload.cueBallY,
            event.payload.englishX ?? 0,
            event.payload.englishY ?? 0,
          );
        }
      } else if (event.type === RealtimeEventType.GAME_RESET) {
        resetGame(event.payload.startingPlayer);
      } else if (event.type === RealtimeEventType.GAME_TIMEOUT_PASS_TURN) {
        passTurnTimeout(event.payload.nextTurn);
      } else if (event.type === RealtimeEventType.PLAYER_SURRENDER) {
        const winner =
          event.payload.player === PlayerRole.HOST
            ? GameWinner.GUEST
            : GameWinner.HOST;
        onSurrender(winner);
      }
    },
    [
      myRole,
      applyShot,
      applyAuthoritativeSync,
      resetGame,
      onSurrender,
      passTurnTimeout,
      sendEventRef,
    ],
  );

  return { handleRealtimeEvent };
}
