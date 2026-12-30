"use client";

import React, { type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  MultiplayerWaitingRoom,
  type WaitingRoomPlayer,
} from "@/shared/components/multiplayer-waiting-room";
import { TransportKind } from "@/shared/lib/realtime/room-channel";
import type { WerewolfRoomPlayer } from "../hooks/use-werewolf-room";
import { isBotClientId, isBotDisplayName } from "../bots/bot-names";

export interface WerewolfWaitingRoomProps {
  players: WerewolfRoomPlayer[];
  isHost: boolean;
  minPlayers: number;
  maxPlayers: number;
  targetPlayerCount?: number;
  transportKind: TransportKind;
  isChannelReady: boolean;
  onStartGame: () => void;
  /** Game-specific extra under the footer (bot controls in test rooms). */
  footer?: ReactNode;
}

/**
 * Thin wrapper over the shared MultiplayerWaitingRoom: maps the Werewolf
 * presence shape to WaitingRoomPlayer and passes already-translated
 * labels. The play page keeps using this component unchanged, and the
 * lobby renders exactly as before.
 */
export const WerewolfWaitingRoom: React.FC<WerewolfWaitingRoomProps> = ({
  players,
  isHost,
  minPlayers,
  maxPlayers,
  targetPlayerCount = minPlayers,
  transportKind,
  isChannelReady,
  onStartGame,
  footer,
}) => {
  const t = useTranslations("werewolf");

  const waitingPlayers: WaitingRoomPlayer[] = players.map((player) => ({
    id: player.id,
    name: player.name,
    avatarUrl: player.avatarUrl,
    isBot:
      player.isBot || isBotDisplayName(player.name) || isBotClientId(player.id),
  }));

  // Players arrive sorted by joinedAt, earliest first; the host is the
  // earliest non-bot joiner (same rule useWerewolfRoom uses for isHost).
  const hostId = players.find((player) => !player.isBot)?.id ?? null;

  const connectionState =
    transportKind === TransportKind.NONE
      ? "offline"
      : !isChannelReady
        ? "joining"
        : "ready";

  return (
    <MultiplayerWaitingRoom
      players={waitingPlayers}
      hostId={hostId}
      targetPlayerCount={targetPlayerCount}
      minPlayers={minPlayers}
      maxPlayers={maxPlayers}
      isHost={isHost}
      onStartGame={onStartGame}
      connectionState={connectionState}
      footer={footer}
      labels={{
        waiting: t("lobby.waiting"),
        host: t("lobby.host"),
        startGame: t("lobby.startGame"),
        needMorePlayers: t("lobby.needMorePlayers", { min: minPlayers }),
        offline: t("lobby.offline"),
        joining: t("lobby.joining"),
      }}
    />
  );
};
