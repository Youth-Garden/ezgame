"use client";

import { useEffect, useRef } from "react";
import { usePortal } from "@/shared/components/portal";
import {
  MatchStartVsDialog,
  type MatchStartVsDialogData,
} from "@/shared/components/match-start-vs-dialog";
import { GameType, PlayerRole } from "@/shared/types/room";

interface UseMatchVsTriggerParams {
  isOpponentOnline: boolean;
  opponentProfile: { name: string; avatarUrl: string } | null;
  myRole: PlayerRole;
  myProfile: { name: string; avatarUrl: string };
  gameTitle: string;
  gameType: GameType;
  onFinishFanfare: () => void;
}

export function useMatchVsTrigger({
  isOpponentOnline,
  opponentProfile,
  myRole,
  myProfile,
  gameTitle,
  gameType,
  onFinishFanfare,
}: UseMatchVsTriggerParams) {
  const [presentVsDialog] =
    usePortal<MatchStartVsDialogData>(MatchStartVsDialog);
  const hasShownVsModalRef = useRef(false);

  useEffect(() => {
    if (isOpponentOnline && opponentProfile && !hasShownVsModalRef.current) {
      hasShownVsModalRef.current = true;

      const playerXProfile =
        myRole === PlayerRole.HOST ? myProfile : opponentProfile;
      const playerOProfile =
        myRole === PlayerRole.GUEST ? myProfile : opponentProfile;

      presentVsDialog({
        playerXName: playerXProfile?.name || "Player 1",
        playerXAvatar: playerXProfile?.avatarUrl || "",
        playerOName: playerOProfile?.name || "Player 2",
        playerOAvatar: playerOProfile?.avatarUrl || "",
        gameTitle,
        gameType,
        onFinish: onFinishFanfare,
      });
    }
  }, [
    isOpponentOnline,
    opponentProfile,
    myRole,
    myProfile,
    presentVsDialog,
    gameTitle,
    gameType,
    onFinishFanfare,
  ]);
}
