"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { GameType } from "@/shared/types/room";
import { Button } from "@/shared/components/ui/button";
import { usePortal } from "@/shared/components/portal";
import { PageTransition } from "@/shared/components/page-transition";
import { RoomHeader } from "@/shared/components/room-header";
import { GameBoard } from "@/shared/components/game-board";
import { WerewolfBoard } from "@/features/werewolf/components/werewolf-board";
import {
  WerewolfRoleDialog,
  WerewolfRoleDialogData,
} from "@/features/werewolf/components/werewolf-role-dialog";
import { WerewolfScoreboard } from "@/features/werewolf/components/werewolf-scoreboard";
import { WerewolfWaitingRoom } from "@/features/werewolf/components/werewolf-waiting-room";
import { useWerewolfRoom } from "@/features/werewolf/hooks/use-werewolf-room";
import { DEFAULT_WEREWOLF_CONFIG } from "@/features/werewolf/config/werewolf-config";
import {
  WerewolfActionType,
  WerewolfPhase,
  WerewolfSeerResult,
} from "@/features/werewolf/types";

const ERROR_KEY: Record<string, string> = {
  MIN_PLAYERS_REQUIRED: "minPlayers",
  INVALID_ACTOR: "invalidActor",
  ROLE_MISMATCH: "roleMismatch",
  CONSECUTIVE_PROTECT_FORBIDDEN: "consecutiveProtect",
  INVALID_TARGET: "invalidTarget",
  INVALID_VOTE_ACTION: "invalidVote",
  INVALID_PHASE: "invalidPhase",
};

export const WerewolfPlayPage: React.FC = () => {
  const t = useTranslations("werewolf");
  const tGames = useTranslations("games");
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  const params = useParams();
  const roomCode = ((params?.code as string) || "").toUpperCase();
  const {
    players,
    isHost,
    isChannelReady,
    isSupabaseConfigured,
    isGameStarted,
    targetPlayerCount,
    matchState,
    localPlayer,
    lastSeerResult,
    lastErrorCode,
    roomErrorCode,
    timeLeft,
    startGame,
    submitAction,
    finalizeDayVote,
  } = useWerewolfRoom({ roomCode });

  useEffect(() => {
    setSelectedTargetId(null);
  }, [matchState?.phase]);

  const [presentRoleDialog] =
    usePortal<WerewolfRoleDialogData>(WerewolfRoleDialog);

  const handleConfirmAction = (
    actionType: WerewolfActionType,
    targetId?: string | null,
  ) => {
    const succeeded = submitAction(actionType, targetId);
    // A wolf's vote stays selected until every wolf has voted and the night advances.
    if (succeeded && actionType !== WerewolfActionType.KILL_VOTE) {
      setSelectedTargetId(null);
    }
  };

  const handleRestart = () => {
    setSelectedTargetId(null);
    startGame();
  };

  const handleOpenRole = () => {
    if (!localPlayer) {
      return;
    }
    presentRoleDialog({ role: localPlayer.role });
  };

  const seerResultName = lastSeerResult
    ? lastSeerResult === WerewolfSeerResult.WEREWOLF
      ? t("role.werewolf.name")
      : t("role.villager.name")
    : null;

  const isGameActive =
    isGameStarted &&
    !!matchState &&
    matchState.phase !== WerewolfPhase.LOBBY &&
    !matchState.winnerFaction;

  const errorKey = lastErrorCode ? ERROR_KEY[lastErrorCode] : null;

  const roomNotice = roomErrorCode
    ? t("play." + roomErrorCode, { code: roomCode })
    : null;

  return (
    <PageTransition
      variant="scale"
      className="min-h-screen bg-background text-foreground flex flex-col font-game"
    >
      <RoomHeader
        roomCode={roomCode}
        gameTitle={tGames("werewolf.title")}
        gameType={GameType.WEREWOLF}
        isOpponentOnline={players.length > 1}
        isGameActive={isGameActive}
      />
      <main className="flex-1 relative w-full overflow-hidden p-2 sm:p-4 flex items-center justify-center">
        <div className="relative w-full max-w-[640px] flex flex-col items-center justify-center">
          {!isGameStarted ? (
            <WerewolfWaitingRoom
              players={players}
              isHost={isHost}
              minPlayers={DEFAULT_WEREWOLF_CONFIG.minPlayers}
              maxPlayers={DEFAULT_WEREWOLF_CONFIG.maxPlayers}
              targetPlayerCount={targetPlayerCount}
              isSupabaseConfigured={isSupabaseConfigured}
              isChannelReady={isChannelReady}
              onStartGame={startGame}
            />
          ) : !matchState ? (
            <div className="w-full rounded-2xl bg-card p-4 text-sm text-foreground shadow-sm">
              {t("play.syncing")}
            </div>
          ) : (
            <>
              <div className="absolute bottom-full mb-2 sm:mb-3 w-full left-0 right-0">
                <WerewolfScoreboard
                  matchState={matchState}
                  localPlayer={localPlayer}
                  onRestart={handleRestart}
                />
              </div>
              <GameBoard gameType={GameType.WEREWOLF}>
                <WerewolfBoard
                  matchState={matchState}
                  localPlayer={localPlayer}
                  selectedTargetId={selectedTargetId}
                  onSelectTarget={setSelectedTargetId}
                  onConfirmAction={handleConfirmAction}
                  onFinalizeDayVote={finalizeDayVote}
                  isHost={isHost}
                  timeLeft={timeLeft}
                />
              </GameBoard>
              <div className="mt-3 flex items-center gap-2">
                {localPlayer && (
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={handleOpenRole}
                  >
                    {t("play.role")}
                  </Button>
                )}
                <Button size="sm" variant="outline" onClick={handleRestart}>
                  {t("play.newMatch")}
                </Button>
              </div>
              {!localPlayer && (
                <div className="mt-3 w-full rounded-xl bg-muted/40 px-3 py-2 text-xs text-foreground">
                  {t("play.spectator")}
                </div>
              )}
              {errorKey && (
                <div className="mt-3 w-full rounded-xl bg-muted/40 px-3 py-2 text-xs text-foreground">
                  {t("error." + errorKey)}
                </div>
              )}
              {roomNotice && (
                <div className="mt-3 w-full rounded-xl bg-muted/40 px-3 py-2 text-xs text-foreground">
                  {roomNotice}
                </div>
              )}
              {seerResultName && (
                <div className="mt-3 w-full rounded-xl bg-muted/40 px-3 py-2 text-xs text-foreground">
                  {t("play.seerCheck", { result: seerResultName })}
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </PageTransition>
  );
};
