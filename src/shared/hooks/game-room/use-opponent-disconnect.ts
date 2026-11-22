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

export function useOpponentDisconnect({
  isOpponentOnline,
  hasOpponentEverJoined,
  isGameStarted,
  isGameOverRef,
  myRole,
  onOpponentDisconnected,
}: UseOpponentDisconnectParams) {
  useEffect(() => {
    if (
      !isOpponentOnline &&
      hasOpponentEverJoined &&
      isGameStarted &&
      !isGameOverRef.current &&
      myRole !== PlayerRole.SPECTATOR
    ) {
      const winRole: GameWinner =
        myRole === PlayerRole.X ? GameWinner.X : GameWinner.O;
      isGameOverRef.current = true;
      onOpponentDisconnected(winRole);
    }
  }, [
    isOpponentOnline,
    hasOpponentEverJoined,
    isGameStarted,
    isGameOverRef,
    myRole,
    onOpponentDisconnected,
  ]);
}
