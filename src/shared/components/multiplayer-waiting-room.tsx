"use client";

import { Avatar } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import type { ReactNode } from "react";

export interface WaitingRoomPlayer {
  id: string;
  name: string;
  avatarUrl: string;
  /** Test bot: renders a BOT badge on the tile (G-3, test rooms only). */
  isBot?: boolean;
}

export interface WaitingRoomLabels {
  /** Empty slot + non-host status text. */
  waiting: string;
  /** Host badge. */
  host: string;
  startGame: string;
  /** Shown when the host cannot start yet; the caller interpolates { min }. */
  needMorePlayers: string;
  offline: string;
  joining: string;
}

export interface MultiplayerWaitingRoomProps {
  players: WaitingRoomPlayer[];
  hostId: string | null;
  /** Slots to render (filled + empty). */
  targetPlayerCount: number;
  minPlayers: number;
  maxPlayers: number;
  isHost: boolean;
  /** Default: players.length >= minPlayers. */
  canStart?: boolean;
  /** Omitted = no Start button (games without a host start). */
  onStartGame?: () => void;
  connectionState: "offline" | "joining" | "ready";
  labels: WaitingRoomLabels;
  /** Optional game-specific extra under the footer. */
  footer?: ReactNode;
}

function PlayerTile({
  player,
  isHost,
  hostLabel,
}: {
  player: WaitingRoomPlayer;
  isHost: boolean;
  hostLabel: string;
}) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-muted/40 p-4">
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
        {player.isBot && (
          <span className="w-fit rounded bg-muted px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            BOT
          </span>
        )}
        {isHost && (
          <span className="text-xs text-muted-foreground">{hostLabel}</span>
        )}
      </div>
    </div>
  );
}

function EmptySlot({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-dashed border-muted p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-dashed border-muted" />
      <span className="truncate text-sm text-muted-foreground">{label}</span>
    </div>
  );
}

/**
 * Shared roster lobby for multiplayer (N-player) games, moved verbatim
 * from the Werewolf waiting room. Takes plain strings (same pattern as
 * MultiplayerScoreboard): each game passes its own translated labels, no
 * useTranslations inside. The page owns the width / centring; this
 * component only renders the card.
 */
export function MultiplayerWaitingRoom({
  players,
  hostId,
  targetPlayerCount,
  minPlayers,
  maxPlayers,
  isHost,
  canStart = players.length >= minPlayers,
  onStartGame,
  connectionState,
  labels,
  footer,
}: MultiplayerWaitingRoomProps) {
  return (
    // Shifted up by half the RoomHeader height on desktop: the card is
    // centered in the area below the header, so without this its middle
    // sits half a header below the viewport middle.
    // TODO: this offset is a property of the page layout, not of the
    // waiting room — if a second game adopts this component, move it
    // into the shared stage layout (game-stage.tsx) instead.
    <div className="w-full rounded-2xl bg-card p-5 sm:p-8 sm:-translate-y-7">
      <div className="flex flex-col gap-4">
        {connectionState === "offline" && (
          <p className="rounded-xl bg-muted/40 px-3 py-2 text-xs text-foreground">
            {labels.offline}
          </p>
        )}

        {connectionState === "joining" && (
          <p className="text-xs text-muted-foreground">{labels.joining}</p>
        )}

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {players.map((player) => (
            <PlayerTile
              key={player.id}
              player={player}
              isHost={player.id === hostId}
              hostLabel={labels.host}
            />
          ))}
          {Array.from({
            length: Math.max(0, targetPlayerCount - players.length),
          }).map((_, index) => (
            <EmptySlot key={`empty-${index}`} label={labels.waiting} />
          ))}
        </div>

        <div className="flex flex-col items-center gap-2">
          {isHost ? (
            onStartGame && (
              <>
                <Button
                  size="default"
                  variant="default"
                  disabled={!canStart}
                  onClick={onStartGame}
                >
                  {labels.startGame}
                </Button>
                {!canStart && (
                  <span className="text-xs text-muted-foreground">
                    {labels.needMorePlayers}
                  </span>
                )}
              </>
            )
          ) : (
            <span className="text-xs text-muted-foreground">
              {labels.waiting}
            </span>
          )}
        </div>

        {footer}
      </div>
    </div>
  );
}
