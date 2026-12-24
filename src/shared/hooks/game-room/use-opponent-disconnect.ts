"use client";

import { useEffect, useRef, type MutableRefObject } from "react";
import { GameWinner, PlayerRole } from "@/shared/types/room";

interface UseOpponentDisconnectParams {
  isOpponentOnline: boolean;
  hasOpponentEverJoined: boolean;
  isGameStarted: boolean;
  isGameOverRef: MutableRefObject<boolean>;
  myRole: PlayerRole;
  onOpponentDisconnected: (winner: GameWinner) => void;
}

/**
 * Presence in Supabase can flicker for several seconds (socket reconnect,
 * role re-track, background-tab throttling). The 4s debounce in
 * use-room-realtime is not enough on its own: a win by "opponent left" may
 * only be declared after the opponent has been CONTINUOUSLY offline for
 * this long (on top of that debounce), and the game must have been running
 * at least the minimum age below. If the opponent comes back before the
 * grace expires, the pending win is cancelled.
 */
export const OPPONENT_DISCONNECT_GRACE_MS = 15_000;
export const OPPONENT_DISCONNECT_MIN_GAME_AGE_MS = 10_000;

export interface OpponentDisconnectWinInput {
  isOpponentOnline: boolean;
  hasOpponentEverJoined: boolean;
  isGameStarted: boolean;
  isGameOver: boolean;
  myRole: PlayerRole;
  offlineDurationMs: number;
  gameAgeMs: number;
}

export function shouldDeclareOpponentDisconnectWin(
  input: OpponentDisconnectWinInput,
): boolean {
  return (
    !input.isOpponentOnline &&
    input.hasOpponentEverJoined &&
    input.isGameStarted &&
    !input.isGameOver &&
    input.myRole !== PlayerRole.SPECTATOR &&
    input.offlineDurationMs >= OPPONENT_DISCONNECT_GRACE_MS &&
    input.gameAgeMs >= OPPONENT_DISCONNECT_MIN_GAME_AGE_MS
  );
}

export function useOpponentDisconnect({
  isOpponentOnline,
  hasOpponentEverJoined,
  isGameStarted,
  isGameOverRef,
  myRole,
  onOpponentDisconnected,
}: UseOpponentDisconnectParams) {
  // Latest values mirrored into refs so the grace timer can re-validate at
  // fire time (and so a re-render never resets the offline clock).
  const isOpponentOnlineRef = useRef(isOpponentOnline);
  const gameStartedAtRef = useRef<number | null>(null);
  const offlineSinceRef = useRef<number | null>(null);
  const onOpponentDisconnectedRef = useRef(onOpponentDisconnected);

  useEffect(() => {
    isOpponentOnlineRef.current = isOpponentOnline;
    if (isOpponentOnline) {
      offlineSinceRef.current = null;
    } else if (offlineSinceRef.current === null) {
      offlineSinceRef.current = Date.now();
    }
  }, [isOpponentOnline]);

  useEffect(() => {
    onOpponentDisconnectedRef.current = onOpponentDisconnected;
  }, [onOpponentDisconnected]);

  useEffect(() => {
    if (isGameStarted && gameStartedAtRef.current === null) {
      gameStartedAtRef.current = Date.now();
    }
    if (!isGameStarted) {
      gameStartedAtRef.current = null;
    }
  }, [isGameStarted]);

  useEffect(() => {
    if (
      isOpponentOnline ||
      !hasOpponentEverJoined ||
      !isGameStarted ||
      isGameOverRef.current ||
      myRole === PlayerRole.SPECTATOR
    ) {
      return;
    }

    if (offlineSinceRef.current === null) {
      offlineSinceRef.current = Date.now();
    }
    const offlineSince = offlineSinceRef.current;
    const delayMs = Math.max(
      0,
      offlineSince + OPPONENT_DISCONNECT_GRACE_MS - Date.now(),
    );

    const timer = setTimeout(() => {
      const now = Date.now();
      const stillOfflineSince = offlineSinceRef.current;
      const gameStartedAt = gameStartedAtRef.current;
      const canDeclareWin = shouldDeclareOpponentDisconnectWin({
        isOpponentOnline: isOpponentOnlineRef.current,
        hasOpponentEverJoined,
        isGameStarted: gameStartedAt !== null,
        isGameOver: isGameOverRef.current,
        myRole,
        offlineDurationMs:
          stillOfflineSince === null ? 0 : now - stillOfflineSince,
        gameAgeMs: gameStartedAt === null ? 0 : now - gameStartedAt,
      });
      if (!canDeclareWin) return;

      const winRole: GameWinner =
        myRole === PlayerRole.HOST ? GameWinner.HOST : GameWinner.GUEST;
      isGameOverRef.current = true;
      onOpponentDisconnectedRef.current(winRole);
    }, delayMs);

    // Cleanup cancels the pending win whenever the opponent returns or any
    // condition changes before the grace period has fully elapsed.
    return () => clearTimeout(timer);
  }, [
    isOpponentOnline,
    hasOpponentEverJoined,
    isGameStarted,
    isGameOverRef,
    myRole,
  ]);
}
