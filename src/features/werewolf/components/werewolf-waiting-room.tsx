"use client";

import React from "react";
import { Avatar } from "@/shared/components/ui/avatar";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import type { WerewolfRoomPlayer } from "../hooks/use-werewolf-room";

export interface WerewolfWaitingRoomProps {
  players: WerewolfRoomPlayer[];
  isHost: boolean;
  minPlayers: number;
  maxPlayers: number;
  targetPlayerCount?: number;
  isSupabaseConfigured: boolean;
  isChannelReady: boolean;
  onStartGame: () => void;
}

export const WerewolfWaitingRoom: React.FC<WerewolfWaitingRoomProps> = ({
  players,
  isHost,
  minPlayers,
  maxPlayers,
  targetPlayerCount = minPlayers,
  isSupabaseConfigured,
  isChannelReady,
  onStartGame,
}) => {
  const t = useTranslations("werewolf");
  const tGames = useTranslations("games");
  const canStart = isHost && players.length >= minPlayers;

  return (
    <div className="w-full rounded-2xl bg-card p-4 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-foreground">
            {tGames("werewolf.title")}
          </h2>
          <span className="text-xs text-muted-foreground">
            {t("lobby.playersJoined", {
              count: players.length,
              min: targetPlayerCount,
            })}
          </span>
        </div>

        {!isSupabaseConfigured && (
          <p className="rounded-xl bg-muted/40 px-3 py-2 text-xs text-foreground">
            {t("lobby.offline")}
          </p>
        )}

        {isSupabaseConfigured && !isChannelReady && (
          <p className="text-xs text-muted-foreground">{t("lobby.joining")}</p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {players.map((player, index) => (
            <div
              key={player.id}
              className="flex items-center gap-2 rounded-xl bg-muted/40 p-3"
            >
              <Avatar
                size="default"
                src={player.avatarUrl}
                alt={player.name}
                fallback={player.name.slice(0, 1).toUpperCase()}
              />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-sm font-medium text-foreground">
                  {player.name}
                </span>
                {index === 0 && (
                  <span className="text-xs text-muted-foreground">
                    {t("lobby.host")}
                  </span>
                )}
              </div>
            </div>
          ))}
          {Array.from({
            length: Math.max(0, targetPlayerCount - players.length),
          }).map((_, index) => (
            <div
              key={`empty-${index}`}
              className="flex items-center justify-center rounded-xl border border-dashed border-muted p-3 text-xs text-muted-foreground"
            >
              {t("lobby.waiting")}
            </div>
          ))}
        </div>

        <div className="flex flex-col items-center gap-2">
          {isHost ? (
            <>
              <Button
                size="default"
                variant="default"
                disabled={!canStart}
                onClick={onStartGame}
              >
                {t("lobby.startGame")}
              </Button>
              {!canStart && (
                <span className="text-xs text-muted-foreground">
                  {t("lobby.needMorePlayers", { min: minPlayers })}
                </span>
              )}
            </>
          ) : (
            <span className="text-xs text-muted-foreground">
              {t("lobby.waiting")}
            </span>
          )}
          <span className="text-xs text-muted-foreground">
            {minPlayers}–{maxPlayers} {tGames("werewolf.players")}
          </span>
        </div>
      </div>
    </div>
  );
};
