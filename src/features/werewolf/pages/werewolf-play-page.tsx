"use client";

import dynamic from "next/dynamic";
import { WerewolfBoard } from "@/features/werewolf/components/werewolf-board";
import { WerewolfChat } from "@/features/werewolf/components/werewolf-chat";
import { WerewolfScoreboard } from "@/features/werewolf/components/werewolf-scoreboard";
import { WerewolfWaitingRoom } from "@/features/werewolf/components/werewolf-waiting-room";
import { DEFAULT_WEREWOLF_CONFIG } from "@/features/werewolf/config/werewolf-config";
import { useWerewolfRoom } from "@/features/werewolf/hooks/use-werewolf-room";
import {
  WerewolfActionType,
  WerewolfFaction,
  WerewolfPhase,
  WerewolfSeerResult,
} from "@/features/werewolf/types";
import { canSendChat } from "@/features/werewolf/utils/werewolf-chat";
import { GameBoard } from "@/shared/components/game-board";
import { PageTransition } from "@/shared/components/page-transition";
import { RoomHeader } from "@/shared/components/room-header";
import { sounds } from "@/shared/lib/sound-effects";
import { GameType } from "@/shared/types/room";
import { useTranslations } from "next-intl";
import { useParams } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

const ERROR_KEY: Record<string, string> = {
  MIN_PLAYERS_REQUIRED: "minPlayers",
  BOTS_NOT_ALLOWED: "botsNotAllowed",
  INVALID_ACTOR: "invalidActor",
  ROLE_MISMATCH: "roleMismatch",
  CONSECUTIVE_PROTECT_FORBIDDEN: "consecutiveProtect",
  INVALID_TARGET: "invalidTarget",
  INVALID_VOTE_ACTION: "invalidVote",
  INVALID_PHASE: "invalidPhase",
  WITCH_POTION_USED: "witchPotionUsed",
};

// Dev-only test entry (§8.5): no URL param — in a development build the
// floating test panel is available to the host; a production build has no
// panel and no bot code path (the dynamic import below is never loaded
// because `IS_DEV` is false). `process.env.NODE_ENV` is inlined at build time.
const IS_DEV = process.env.NODE_ENV !== "production";

// Dynamically imported so bot code stays out of the production bundle.
const WerewolfTestPanel = dynamic(
  () =>
    import("@/features/werewolf/bots/werewolf-test-panel").then(
      (m) => m.WerewolfTestPanel,
    ),
  { ssr: false },
);

export const WerewolfPlayPage: React.FC = () => {
  const t = useTranslations("werewolf");
  const tGames = useTranslations("games");
  const [selectedTargetId, setSelectedTargetId] = useState<string | null>(null);
  // Dev test rooms only: the test panel can reveal every role on the board.
  const [revealRoles, setRevealRoles] = useState(false);
  const params = useParams();
  const roomCode = ((params?.code as string) || "").toUpperCase();
  const {
    clientId,
    players,
    isHost,
    isChannelReady,
    isSupabaseConfigured,
    isGameStarted,
    targetPlayerCount,
    matchState,
    localPlayer,
    chatMessages,
    sendChatMessage,
    lastSeerResult,
    lastWolfSeerResult,
    witchVictimId,
    lastErrorCode,
    roomErrorCode,
    timeLeft,
    startGame,
    submitAction,
    finalizeDayVote,
  } = useWerewolfRoom({ roomCode, allowBots: IS_DEV });

  useEffect(() => {
    setSelectedTargetId(null);
  }, [matchState?.phase]);

  // Phase sounds: Werewolf was the only game with no audio. Sounds fire
  // only on a real phase transition, never on mount or on state updates
  // within the same phase.
  const previousPhaseRef = useRef<WerewolfPhase | null>(null);
  useEffect(() => {
    const phase = matchState?.phase;
    if (!phase) {
      return;
    }
    const previousPhase = previousPhaseRef.current;
    previousPhaseRef.current = phase;
    if (!previousPhase || previousPhase === phase) {
      return;
    }
    if (phase === WerewolfPhase.NIGHT_DOCTOR) {
      sounds.playWolfHowlSound();
    } else if (phase === WerewolfPhase.DAY_DAWN) {
      if (matchState.lastNightEliminatedId) {
        sounds.playPieceCaptureSound();
      } else {
        sounds.playDawnSound();
      }
    } else if (phase === WerewolfPhase.HUNTER_SHOT) {
      sounds.playCheckAlertSound();
    } else if (phase === WerewolfPhase.GAME_OVER) {
      if (!localPlayer) {
        sounds.playDrawTone();
      } else if (matchState.winnerPlayerId) {
        // Solo win (Fool / Executioner): only the winner celebrates.
        if (matchState.winnerPlayerId === localPlayer.id) {
          sounds.playWinFanfare();
        } else {
          sounds.playLoseTone();
        }
      } else if (!matchState.winnerFaction) {
        sounds.playDrawTone();
      } else if (matchState.winnerFaction === localPlayer.faction) {
        sounds.playWinFanfare();
      } else {
        sounds.playLoseTone();
      }
    }
  }, [matchState, localPlayer]);

  const handleSelectTarget = (playerId: string) => {
    setSelectedTargetId(playerId);
    sounds.playClick();
  };

  const [lastScryTargetName, setLastScryTargetName] = useState<string | null>(
    null,
  );

  const handleConfirmAction = (
    actionType: WerewolfActionType,
    targetId?: string | null,
  ) => {
    const succeeded = submitAction(actionType, targetId);
    if (succeeded && actionType === WerewolfActionType.WOLF_SCRY && targetId) {
      setLastScryTargetName(
        matchState?.players.find((player) => player.id === targetId)?.name ??
          null,
      );
    }
    if (succeeded) {
      sounds.playPieceDropSound();
    }
    // A wolf's vote stays selected until every wolf has voted and the night advances.
    if (succeeded && actionType !== WerewolfActionType.KILL_VOTE) {
      setSelectedTargetId(null);
    }
  };

  const handleRestart = () => {
    setSelectedTargetId(null);
    startGame();
  };

  const seerResultName = lastSeerResult
    ? lastSeerResult === WerewolfSeerResult.WEREWOLF
      ? t("role.werewolf.name")
      : t("role.villager.name")
    : null;

  const wolfSeerFactionName = lastWolfSeerResult
    ? lastWolfSeerResult === WerewolfFaction.WEREWOLF
      ? t("role.werewolf.name")
      : lastWolfSeerResult === WerewolfFaction.NEUTRAL
        ? t("faction.neutral")
        : t("role.villager.name")
    : null;

  // Night phases flip the whole screen to the dark token set so day and
  // night read differently at a glance; dawn/day/game-over stay light.
  const isNightPhase =
    !!matchState &&
    (matchState.phase === WerewolfPhase.NIGHT_DOCTOR ||
      matchState.phase === WerewolfPhase.NIGHT_GUARDIAN ||
      matchState.phase === WerewolfPhase.NIGHT_WEREWOLF ||
      matchState.phase === WerewolfPhase.NIGHT_WOLF_SEER ||
      matchState.phase === WerewolfPhase.NIGHT_SEER ||
      matchState.phase === WerewolfPhase.NIGHT_WITCH);

  const isGameActive =
    isGameStarted &&
    !!matchState &&
    matchState.phase !== WerewolfPhase.LOBBY &&
    !matchState.winnerFaction &&
    !matchState.winnerPlayerId;

  const errorKey = lastErrorCode ? ERROR_KEY[lastErrorCode] : null;

  // Discussion chat: same gate as the hook's sendChatMessage (day + alive).
  const chatCanSend = canSendChat({
    isGameStarted,
    phase: matchState?.phase ?? null,
    isAlive: localPlayer?.isAlive ?? false,
    isBot: false,
  });

  const roomNotice = roomErrorCode
    ? t("play." + roomErrorCode, { code: roomCode })
    : null;

  return (
    <PageTransition
      variant="scale"
      className={`min-h-screen bg-background text-foreground flex flex-col font-game transition-colors duration-700 ${isNightPhase ? "dark" : ""}`}
    >
      <RoomHeader
        roomCode={roomCode}
        gameTitle={tGames("werewolf.title")}
        gameType={GameType.WEREWOLF}
        isOpponentOnline={players.length > 1}
        isGameActive={isGameActive}
      />
      <main className="flex-1 relative w-full p-2 sm:p-4 flex flex-col items-center">
        <div className="relative my-auto w-full max-w-[720px] flex flex-col items-center justify-center">
          {!isGameStarted ? (
            <>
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
              {errorKey && (
                <div className="mt-3 w-full rounded-xl bg-muted/40 px-3 py-2 text-xs text-foreground">
                  {t("error." + errorKey)}
                </div>
              )}
            </>
          ) : !matchState ? (
            <div className="w-full rounded-2xl bg-card p-4 text-sm text-foreground">
              {t("play.syncing")}
            </div>
          ) : (
            <>
              {matchState.phase === WerewolfPhase.GAME_OVER && (
                <div className="w-full mb-2 sm:mb-3">
                  <WerewolfScoreboard
                    matchState={matchState}
                    localPlayer={localPlayer}
                    onRestart={handleRestart}
                  />
                </div>
              )}
              <GameBoard gameType={GameType.WEREWOLF}>
                <WerewolfBoard
                  matchState={matchState}
                  localPlayer={localPlayer}
                  selectedTargetId={selectedTargetId}
                  onSelectTarget={handleSelectTarget}
                  onConfirmAction={handleConfirmAction}
                  onFinalizeDayVote={finalizeDayVote}
                  isHost={isHost}
                  timeLeft={timeLeft}
                  witchVictimId={witchVictimId}
                  revealAllRoles={revealRoles}
                />
                <WerewolfChat
                  messages={chatMessages}
                  clientId={clientId}
                  players={players}
                  phase={matchState.phase}
                  isAlive={localPlayer?.isAlive ?? false}
                  isSpectator={!localPlayer}
                  canSend={chatCanSend}
                  onSend={sendChatMessage}
                />
              </GameBoard>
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
              {wolfSeerFactionName && lastScryTargetName && (
                <div className="mt-3 w-full rounded-xl bg-muted/40 px-3 py-2 text-xs text-foreground">
                  {t("play.wolfSeerCheck", {
                    target: lastScryTargetName,
                    faction: wolfSeerFactionName,
                  })}
                </div>
              )}
            </>
          )}
        </div>
      </main>
      {IS_DEV && (
        <WerewolfTestPanel
          roomCode={roomCode}
          isHost={isHost}
          isChannelReady={isChannelReady}
          playerCount={players.length}
          targetPlayerCount={targetPlayerCount}
          rosterNames={players.map((player) => player.name)}
          revealRoles={revealRoles}
          onToggleRevealRoles={() => setRevealRoles((value) => !value)}
        />
      )}
    </PageTransition>
  );
};
