"use client";

import { useParams, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ConfirmDialog,
  type ConfirmDialogData,
} from "@/shared/components/confirm-dialog";
import { usePortal } from "@/shared/components/portal";
import {
  ResultDialog,
  type ResultDialogData,
} from "@/shared/components/result-dialog";
import { usePlayerProfile } from "@/shared/hooks/use-player-profile";
import { useRoomRealtime } from "@/shared/hooks/use-room-realtime";
import {
  resolveInitialRoomRole,
  persistRoomRole,
} from "@/shared/utils/room-role";
import { generateRoomCode } from "@/shared/lib/utils";
import { usePortalStore } from "@/shared/store/portal.store";
import { useMatchVsTrigger, useOpponentDisconnect } from "./game-room";
import {
  GameType,
  GameWinner,
  PlayerRole,
  RealtimeEventType,
  type RealtimeEvent,
} from "@/shared/types/room";

interface UseGameRoomParams {
  gameTitle: string;
  gameType?: GameType;
  defaultRoomCode?: string;
  onResetGame?: () => void;
  onEventReceived?: (event: RealtimeEvent) => void;
  onSurrenderConfirmed?: () => Promise<void> | void;
}

export function useGameRoom({
  gameTitle,
  gameType = GameType.CARO,
  defaultRoomCode,
  onResetGame,
  onEventReceived,
  onSurrenderConfirmed,
}: UseGameRoomParams) {
  const routeParams = useParams();
  const searchParams = useSearchParams();

  const { profile: myProfile, randomizeAvatar } = usePlayerProfile();

  // If no room code in URL, generate a fresh unique code (no static hardcoded demo fallback)
  const [generatedFallbackCode] = useState(
    () => defaultRoomCode || generateRoomCode(),
  );
  const rawCode = (routeParams?.code as string) || generatedFallbackCode;
  const roomCode = rawCode.toUpperCase();

  const [myRole, setMyRoleState] = useState<PlayerRole>(() =>
    resolveInitialRoomRole(searchParams?.get("role"), roomCode),
  );

  const setMyRole = useCallback(
    (newRole: PlayerRole) => {
      setMyRoleState(newRole);
      persistRoomRole(roomCode, newRole);
    },
    [roomCode],
  );

  useEffect(() => {
    persistRoomRole(roomCode, myRole);
  }, [myRole, roomCode]);

  // Dialog Portals
  const [presentResultDialog, dismissResultDialog] =
    usePortal<ResultDialogData>(ResultDialog);
  const [presentConfirmDialog] = usePortal<ConfirmDialogData>(ConfirmDialog);

  const [hasOpponentEverJoined, setHasOpponentEverJoined] = useState(false);
  const isGameOverRef = useRef(false);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const isHost = myRole === PlayerRole.HOST;
  const sendEventRef = useRef<(event: RealtimeEvent) => Promise<void>>(
    async () => {},
  );
  const latestWinnerRef = useRef<GameWinner | null>(null);

  // Rematch actions
  const requestRematch = useCallback(async () => {
    showResultDialog(
      latestWinnerRef.current,
      true,
      false,
      () => requestRematch(),
      () => acceptRematch(),
    );
    await sendEventRef.current({
      type: RealtimeEventType.REMATCH_REQUEST,
      payload: { from: myRole },
    });
  }, [myRole]);

  const acceptRematch = useCallback(async () => {
    onResetGame?.();
    setIsGameStarted(true);
    isGameOverRef.current = false;
    dismissResultDialog();
    await sendEventRef.current({
      type: RealtimeEventType.REMATCH_ACCEPT,
      payload: { acceptedBy: myRole },
    });
  }, [myRole, onResetGame, dismissResultDialog]);

  const showResultDialog = useCallback(
    (
      currentWinner: GameWinner | null,
      isRequestedByMe: boolean = false,
      isRequestedByOpponent: boolean = false,
      onRequestRematch?: () => void,
      onAcceptRematch?: () => void,
      reason?: "normal" | "opponent_left",
    ) => {
      latestWinnerRef.current = currentWinner;
      if (currentWinner) {
        isGameOverRef.current = true;
      }
      presentResultDialog({
        winner: currentWinner,
        myRole,
        reason: reason || "normal",
        isRematchRequestedByMe: isRequestedByMe,
        isRematchRequestedByOpponent: isRequestedByOpponent,
        onRequestRematch: onRequestRematch || (() => requestRematch()),
        onAcceptRematch: onAcceptRematch || (() => acceptRematch()),
      });
    },
    [presentResultDialog, myRole, requestRematch, acceptRematch],
  );

  // Realtime Events
  const handleInternalEventReceived = useCallback(
    (event: RealtimeEvent) => {
      if (
        event.type === RealtimeEventType.GAME_START ||
        event.type === RealtimeEventType.REMATCH_ACCEPT ||
        event.type === RealtimeEventType.GAME_RESET
      ) {
        setIsGameStarted(true);
        isGameOverRef.current = false;
        if (event.type === RealtimeEventType.REMATCH_ACCEPT) {
          onResetGame?.();
          dismissResultDialog();
        }
      } else if (event.type === RealtimeEventType.REMATCH_REQUEST) {
        showResultDialog(
          latestWinnerRef.current,
          false,
          true,
          () => requestRematch(),
          () => acceptRematch(),
        );
      }
      onEventReceived?.(event);
    },
    [
      onEventReceived,
      onResetGame,
      dismissResultDialog,
      showResultDialog,
      requestRematch,
      acceptRematch,
    ],
  );

  const {
    isOpponentOnline,
    opponentProfile,
    sendEvent,
    isSupabaseConfigured,
    expectedOpponentRole,
  } = useRoomRealtime({
    roomCode,
    myRole,
    profile: myProfile,
    onRoleAssigned: (newRole) => setMyRole(newRole),
    onEventReceived: handleInternalEventReceived,
  });

  const startGame = useCallback(async () => {
    setIsGameStarted(true);
    await sendEvent({
      type: RealtimeEventType.GAME_START,
      payload: { startedBy: myRole, timestamp: Date.now() },
    });
  }, [myRole, sendEvent]);

  useEffect(() => {
    sendEventRef.current = sendEvent;
  }, [sendEvent]);

  useEffect(() => {
    if (isOpponentOnline && opponentProfile) {
      setHasOpponentEverJoined(true);
      sendEvent({
        type: RealtimeEventType.REQUEST_ROOM_SYNC,
        payload: {
          from: myRole,
          clientId:
            typeof window !== "undefined"
              ? window.sessionStorage.getItem("client_id") || ""
              : "",
        },
      }).catch((err) =>
        console.error("[GameRoom] Failed to request room sync:", err),
      );
    }
  }, [isOpponentOnline, opponentProfile, myRole, sendEvent]);

  // Sub-hook 1: Match VS Dialog
  useMatchVsTrigger({
    isOpponentOnline,
    opponentProfile,
    myRole,
    myProfile,
    gameTitle,
    gameType,
    onFinishFanfare: () => {
      if (myRole === PlayerRole.X) {
        startGame().catch(() => {});
      } else {
        setIsGameStarted(true);
      }
    },
  });

  // Sub-hook 2: Opponent Disconnect Handler
  useOpponentDisconnect({
    isOpponentOnline,
    hasOpponentEverJoined,
    isGameStarted,
    isGameOverRef,
    myRole,
    onOpponentDisconnected: (winRole) => {
      showResultDialog(
        winRole,
        false,
        false,
        undefined,
        undefined,
        "opponent_left",
      );
    },
  });

  // Surrender confirmation
  const promptSurrender = useCallback(() => {
    if (myRole === PlayerRole.SPECTATOR) return;
    presentConfirmDialog({
      title: "Surrender Match?",
      description:
        "Are you sure you want to surrender this match? Your opponent will be awarded the win.",
      confirmText: "Surrender",
      variant: "destructive",
      icon3D: "defeat-3d",
      onConfirm: async () => {
        await onSurrenderConfirmed?.();
      },
    });
  }, [myRole, presentConfirmDialog, onSurrenderConfirmed]);

  // Clean up all active modal portals when unmounting game room page
  useEffect(() => {
    return () => {
      usePortalStore.getState().closeAllPortals();
    };
  }, []);

  return {
    roomCode,
    myRole,
    setMyRole,
    myProfile,
    randomizeAvatar,
    isOpponentOnline,
    opponentProfile,
    expectedOpponentRole,
    isSupabaseConfigured,
    sendEvent,
    sendEventRef,
    showResultDialog,
    dismissResultDialog,
    promptSurrender,
    isGameStarted,
    setIsGameStarted,
    isHost,
    startGame,
    requestRematch,
    acceptRematch,
  };
}
