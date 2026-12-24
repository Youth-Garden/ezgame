"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { MultiplayerScoreboard } from "@/shared/components/multiplayer-scoreboard";
import {
  WerewolfFaction,
  WerewolfMatchState,
  WerewolfPlayerState,
} from "@/features/werewolf/types";

export interface WerewolfScoreboardProps {
  onRestart?: () => void;
  matchState: WerewolfMatchState;
  localPlayer: WerewolfPlayerState | undefined;
}

export const WerewolfScoreboard: React.FC<WerewolfScoreboardProps> = ({
  matchState,
  localPlayer,
  onRestart,
}) => {
  const t = useTranslations("werewolf");
  const roleKey: Record<string, string> = {
    WEREWOLF: "werewolf",
    SEER: "seer",
    DOCTOR: "doctor",
    GUARDIAN: "guardian",
    HUNTER: "hunter",
    VILLAGER: "villager",
    WITCH: "witch",
    LYCAN: "lycan",
    MINION: "minion",
    FOOL: "fool",
    EXECUTIONER: "executioner",
    MAYOR: "mayor",
    WOLF_SEER: "wolfSeer",
    WOLF_CUB: "wolfCub",
    DREAM_WOLF: "dreamWolf",
    KITTEN_WOLF: "kittenWolf",
  };
  const roleName = localPlayer
    ? t("role." + roleKey[localPlayer.role] + ".name")
    : t("role.spectator");
  const aliveCount = matchState.players.filter(
    (player) => player.isAlive,
  ).length;
  const totalCount = matchState.players.length;
  const soloWinnerName = matchState.winnerPlayerId
    ? (matchState.players.find(
        (player) => player.id === matchState.winnerPlayerId,
      )?.name ?? "")
    : null;
  const winnerText = soloWinnerName
    ? t("win.solo", { name: soloWinnerName })
    : matchState.winnerFaction
      ? matchState.winnerFaction === WerewolfFaction.VILLAGE
        ? t("win.village")
        : t("win.werewolf")
      : null;

  return (
    <MultiplayerScoreboard
      left={{ label: t("scoreboard.role"), value: roleName }}
      right={{
        label: t("scoreboard.alive"),
        value: `${aliveCount}/${totalCount}`,
      }}
      winnerText={winnerText}
      onRestart={onRestart}
      restartText={t("scoreboard.restart")}
    />
  );
};
