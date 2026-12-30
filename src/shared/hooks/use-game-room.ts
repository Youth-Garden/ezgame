'use client';

import {
  ConfirmDialog,
  type ConfirmDialogData,
} from '@/shared/components/confirm-dialog';
import { usePortal } from '@/shared/components/portal';
import {
  ResultDialog,
  type ResultDialogData,
} from '@/shared/components/result-dialog';
import { usePlayerProfile } from '@/shared/hooks/use-player-profile';
import { useRoomRealtime } from '@/shared/hooks/use-room-realtime';
import { generateRoomCode } from '@/shared/lib/utils';
import { usePortalStore } from '@/shared/store/portal.store';
import {
  GameType,
  GameWinner,
  PlayerRole,
  RealtimeEventType,
  type RealtimeEvent,
  type RealtimeEventLike,
} from '@/shared/types/room';
import {
  persistRoomRole,
  resolveInitialRoomRole,
} from '@/shared/utils/room-role';
import { useParams, useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useMatchVsTrigger, useOpponentDisconnect } from './game-room';

interface UseGameRoomParams<TEvent extends RealtimeEventLike = RealtimeEvent> {
  gameTitle: string;
  gameType?: GameType;
  defaultRoomCode?: string;
  onResetGame?: () => void;
  onEventReceived?: (event: TEvent) => void;
  onSurrenderConfirmed?: () => Promise<void> | void;
  /** Called when the match is awarded because the opponent stayed offline. */
  onOpponentLeft?: (winner: GameWinner) => void;
}

export function useGameRoom<TEvent extends RealtimeEventLike = RealtimeEvent>({
  gameTitle,
  gameType = GameType.CARO,
  defaultRoomCode,
  onResetGame,
  onEventReceived,
  onSurrenderConfirmed,
  onOpponentLeft,
}: UseGameRoomParams<TEvent>) {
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
    resolveInitialRoomRole(searchParams?.get('role'), roomCode),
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
  const [isGameOver, setIsGameOver] = useState(false);
  const [isGameStarted, setIsGameStarted] = useState(false);
  const isHost = myRole === PlayerRole.HOST;
  const sendEventRef = useRef<(event: TEvent) => Promise<void>>(async () => {});

  // Shared lifecycle events are part of every caller's TEvent union by
  // construction (feature unions extend the shared RealtimeEvent), so this
  // is the one place they are widened to TEvent.
  const sendSharedEvent = useCallback(async (event: RealtimeEvent) => {
    await sendEventRef.current(event as unknown as TEvent);
  }, []);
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
    await sendSharedEvent({
      type: RealtimeEventType.REMATCH_REQUEST,
      payload: { from: myRole },
    });
  }, [myRole, sendSharedEvent]);

  const acceptRematch = useCallback(async () => {
    onResetGame?.();
    setIsGameStarted(true);
    isGameOverRef.current = false;
    setIsGameOver(false);
    dismissResultDialog();
    await sendSharedEvent({
      type: RealtimeEventType.REMATCH_ACCEPT,
      payload: { acceptedBy: myRole },
    });
  }, [myRole, onResetGame, dismissResultDialog, sendSharedEvent]);

  const showResultDialog = useCallback(
    (
      currentWinner: GameWinner | null,
      isRequestedByMe: boolean = false,
      isRequestedByOpponent: boolean = false,
      onRequestRematch?: () => void,
      onAcceptRematch?: () => void,
      reason?: 'normal' | 'opponent_left',
    ) => {
      latestWinnerRef.current = currentWinner;
      if (currentWinner) {
        isGameOverRef.current = true;
        setIsGameOver(true);
      }
      presentResultDialog({
        winner: currentWinner,
        myRole,
        reason: reason || 'normal',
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
    (event: TEvent) => {
      if (
        event.type === RealtimeEventType.GAME_START ||
        event.type === RealtimeEventType.REMATCH_ACCEPT ||
        event.type === RealtimeEventType.GAME_RESET
      ) {
        setIsGameStarted(true);
        isGameOverRef.current = false;
        setIsGameOver(false);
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
    sendEvent: sendRealtimeEvent,
    isSupabaseConfigured,
    expectedOpponentRole,
    transportKind,
    channelStatus,
  } = useRoomRealtime<TEvent>({
    roomCode,
    myRole,
    profile: myProfile,
    isInMatch: isGameStarted && !isGameOver,
    onRoleAssigned: (newRole) => setMyRole(newRole),
    onEventReceived: handleInternalEventReceived,
  });

  const sendEvent = useCallback(
    async (event: TEvent): Promise<void> => {
      await sendRealtimeEvent(event);
    },
    [sendRealtimeEvent],
  );

  const startGame = useCallback(async () => {
    setIsGameStarted(true);
    await sendSharedEvent({
      type: RealtimeEventType.GAME_START,
      payload: { startedBy: myRole, timestamp: Date.now() },
    });
  }, [myRole, sendSharedEvent]);

  useEffect(() => {
    sendEventRef.current = sendEvent;
  }, [sendEvent]);

  useEffect(() => {
    if (isOpponentOnline && opponentProfile) {
      setHasOpponentEverJoined(true);
      sendSharedEvent({
        type: RealtimeEventType.REQUEST_ROOM_SYNC,
        payload: {
          from: myRole,
          clientId:
            typeof window !== 'undefined'
              ? window.sessionStorage.getItem('client_id') || ''
              : '',
        },
      }).catch((err) =>
        console.error('[GameRoom] Failed to request room sync:', err),
      );
    }
  }, [isOpponentOnline, opponentProfile, myRole, sendSharedEvent]);

  // Sub-hook 1: Match VS Dialog
  useMatchVsTrigger({
    isOpponentOnline,
    opponentProfile,
    myRole,
    myProfile,
    gameTitle,
    gameType,
    onFinishFanfare: () => {
      if (myRole === PlayerRole.HOST) {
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
      onOpponentLeft?.(winRole);
      showResultDialog(
        winRole,
        false,
        false,
        undefined,
        undefined,
        'opponent_left',
      );
    },
  });

  // Surrender confirmation
  const promptSurrender = useCallback(() => {
    if (myRole === PlayerRole.SPECTATOR) return;
    presentConfirmDialog({
      title: 'Surrender Match?',
      description:
        'Are you sure you want to surrender this match? Your opponent will be awarded the win.',
      confirmText: 'Surrender',
      variant: 'destructive',
      icon3D: 'defeat-3d',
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
    transportKind,
    channelStatus,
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
