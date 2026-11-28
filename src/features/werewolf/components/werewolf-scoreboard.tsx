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
    HUNTER: "hunter",
    VILLAGER: "villager",
    WITCH: "witch",
    LYCAN: "lycan",
    MINION: "minion",
  };
  const roleName = localPlayer
    ? t("role." + roleKey[localPlayer.role] + ".name")
    : t("role.spectator");
  const aliveCount = matchState.players.filter(
    (player) => player.isAlive,
  ).length;
  const totalCount = matchState.players.length;
  const winnerText = matchState.winnerFaction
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
