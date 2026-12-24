"use client";

import { useCallback, useEffect, useRef } from "react";
import { GameWinner, PlayerRole, RealtimeEventType } from "@/shared/types/room";
import {
  BidaBallType,
  BidaRealtimeEventType,
  type BidaBall,
  type BidaRealtimeEvent,
} from "../types";

export interface UseBidaRealtimeSyncParams {
  myRole: PlayerRole;
  isBreakShot: boolean;
  balls: BidaBall[];
  currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
  assignedGroups: Record<
    PlayerRole.HOST | PlayerRole.GUEST,
    BidaBallType | null
  >;
  lastFoul: string | null;
  sendEventRef: React.MutableRefObject<
    (event: BidaRealtimeEvent) => Promise<void>
  >;
  showResultDialog: (
    winner: GameWinner | null,
    isRequestedByMe: boolean,
    isRequestedByOpponent: boolean,
    onRequestRematch: () => void,
    onAcceptRematch: () => void,
  ) => void;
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
    foulMessage?: string | null;
    isBallInHand?: boolean;
  }) => void;
  passTurnTimeout: (nextTurn: PlayerRole.HOST | PlayerRole.GUEST) => void;
}

export function useBidaRealtimeSync({
  myRole,
  isBreakShot,
  balls,
  currentTurn,
  assignedGroups,
  lastFoul,
  sendEventRef,
  showResultDialog,
  resetGame,
  applyShot,
  applyAuthoritativeSync,
  passTurnTimeout,
}: UseBidaRealtimeSyncParams) {
  const latestGameStateRef = useRef({
    isBreakShot,
    balls,
    currentTurn,
    assignedGroups,
    lastFoul,
  });
  latestGameStateRef.current = {
    isBreakShot,
    balls,
    currentTurn,
    assignedGroups,
    lastFoul,
  };

  const handleRequestRematchRef = useRef<() => void>(() => {});
  const handleAcceptRematchRef = useRef<() => void>(() => {});

  const handleRequestRematch = useCallback(async () => {
    showResultDialog(
      null,
      true,
      false,
      () => handleRequestRematchRef.current(),
      () => handleAcceptRematchRef.current(),
    );
    await sendEventRef.current({
      type: RealtimeEventType.REMATCH_REQUEST,
      payload: { from: myRole },
    });
  }, [myRole, showResultDialog, sendEventRef]);

  const handleAcceptRematch = useCallback(async () => {
    resetGame(PlayerRole.HOST);
    await sendEventRef.current({
      type: RealtimeEventType.REMATCH_ACCEPT,
      payload: { acceptedBy: myRole },
    });
  }, [resetGame, myRole, sendEventRef]);

  useEffect(() => {
    handleRequestRematchRef.current = handleRequestRematch;
    handleAcceptRematchRef.current = handleAcceptRematch;
  }, [handleRequestRematch, handleAcceptRematch]);

  const handleRealtimeEvent = useCallback(
    (event: BidaRealtimeEvent) => {
      const {
        isBreakShot: currentIsBreak,
        balls: currentBalls,
        currentTurn: activeTurn,
        assignedGroups: currentGroups,
        lastFoul: currentFoul,
      } = latestGameStateRef.current;

      if (event.type === RealtimeEventType.REQUEST_ROOM_SYNC) {
        if (
          !currentIsBreak ||
          currentBalls.some((ball: BidaBall) => ball.isPocketed)
        ) {
          sendEventRef
            .current({
              type: BidaRealtimeEventType.RESPONSE_BIDA_SYNC,
              payload: {
                balls: currentBalls.map((ball: BidaBall) => ({
                  id: ball.id,
                  x: ball.x,
                  y: ball.y,
                  number: ball.id,
                  type: ball.type,
                  color: ball.color,
                  isPocketed: ball.isPocketed,
                })),
                currentTurn: activeTurn,
                assignedGroups: currentGroups,
                winner: null,
                foulMessage: currentFoul,
                timestamp: Date.now(),
              },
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
          foulMessage: event.payload.foulMessage,
          isBallInHand: event.payload.isBallInHand,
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
      } else if (event.type === RealtimeEventType.REMATCH_REQUEST) {
        showResultDialog(
          null,
          false,
          true,
          () => handleRequestRematchRef.current(),
          () => handleAcceptRematchRef.current(),
        );
      } else if (event.type === RealtimeEventType.REMATCH_ACCEPT) {
        resetGame(
          event.payload.acceptedBy === PlayerRole.HOST
            ? PlayerRole.GUEST
            : PlayerRole.HOST,
        );
      } else if (event.type === RealtimeEventType.GAME_TIMEOUT_PASS_TURN) {
        passTurnTimeout(event.payload.nextTurn);
      } else if (event.type === RealtimeEventType.PLAYER_SURRENDER) {
        const winner =
          event.payload.player === PlayerRole.HOST
            ? GameWinner.GUEST
            : GameWinner.HOST;
        showResultDialog(
          winner,
          false,
          false,
          () => handleRequestRematchRef.current(),
          () => handleAcceptRematchRef.current(),
        );
      }
    },
    [
      myRole,
      applyShot,
      applyAuthoritativeSync,
      resetGame,
      showResultDialog,
      passTurnTimeout,
      sendEventRef,
    ],
  );

  return {
    handleRealtimeEvent,
    handleRequestRematchRef,
    handleAcceptRematchRef,
  };
}
