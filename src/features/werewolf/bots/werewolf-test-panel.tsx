"use client";

import React, { useState } from "react";
import { FlaskConical, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { useWerewolfBots } from "./use-werewolf-bots";

export interface WerewolfTestPanelProps {
  roomCode: string;
  isHost: boolean;
  /** Supabase channel ready (bots join the same channel). */
  isChannelReady: boolean;
  /** Current roster size (humans + bots already present). */
  playerCount: number;
  /** Slots to fill (fixed room size: always 16). */
  targetPlayerCount: number;
  /** Display names already in the room, for distinct bot names. */
  rosterNames: string[];
  /** Dev-only: reveal every player's role on the board (test rooms). */
  revealRoles: boolean;
  onToggleRevealRoles: () => void;
}

/**
 * Floating test panel for Werewolf bots (test-only — plan §8.5).
 *
 * Dev builds only: the play page dynamically imports this component behind
 * `process.env.NODE_ENV !== "production"`, so a production build never
 * loads it and has no bot entry point. The panel floats above the game
 * (works on mobile too); collapsing it leaves just a small round button,
 * and hiding it that way makes the screen look like the production view.
 * Bot control is host-only (G-2).
 */
export const WerewolfTestPanel: React.FC<WerewolfTestPanelProps> = ({
  roomCode,
  isHost,
  isChannelReady,
  playerCount,
  targetPlayerCount,
  rosterNames,
  revealRoles,
  onToggleRevealRoles,
}) => {
  const t = useTranslations("werewolf");
  const [expanded, setExpanded] = useState(true);
  const { bots, botLog, canAddBot, canRemoveBot, addBot, removeLastBot } =
    useWerewolfBots({
      roomCode,
      allowBots: true,
      isHost,
      playerCount,
      targetPlayerCount,
      rosterNames,
      isChannelReady,
    });

  // G-2: bot control exists for the host only.
  if (!isHost) return null;

  if (!expanded) {
    return (
      <Button
        size="icon"
        aria-label={t("lobby.testPanel")}
        title={t("lobby.testPanel")}
        onClick={() => setExpanded(true)}
        className="fixed bottom-4 right-4 z-40 h-12 w-12 rounded-full shadow-lg"
      >
        <FlaskConical className="h-5 w-5" />
      </Button>
    );
  }

  return (
    <div className="fixed bottom-4 right-4 z-40 w-[320px] max-w-[calc(100vw-2rem)] rounded-2xl border border-border bg-card p-3 shadow-lg">
      <div className="flex items-center gap-2">
        <FlaskConical className="h-4 w-4 shrink-0 text-muted-foreground" />
        <span className="flex-1 truncate text-sm font-medium text-foreground">
          {t("lobby.testPanel")}
        </span>
        <Button
          size="icon-sm"
          variant="ghost"
          aria-label={t("lobby.hideTestPanel")}
          title={t("lobby.hideTestPanel")}
          onClick={() => setExpanded(false)}
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <p className="mt-2 text-xs text-foreground">{t("lobby.testRoomNote")}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={!canAddBot}
          onClick={addBot}
        >
          {t("lobby.addBot")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!canRemoveBot}
          onClick={removeLastBot}
        >
          {t("lobby.removeBot")}
        </Button>
        <span className="text-xs text-muted-foreground">
          {t("lobby.botCount", { count: bots.length })}
        </span>
        <Button
          size="sm"
          variant={revealRoles ? "default" : "outline"}
          onClick={onToggleRevealRoles}
        >
          {t("lobby.revealRoles")}
        </Button>
      </div>
      {botLog.length > 0 && (
        <div className="mt-2 max-h-32 overflow-y-auto text-xs text-muted-foreground">
          {botLog.slice(-30).map((entry, index) => (
            <p key={`${entry.timestamp}-${index}`}>
              {new Date(entry.timestamp).toLocaleTimeString()} {entry.botName} —{" "}
              {entry.actionType}
              {entry.targetId ? ` → ${entry.targetName ?? entry.targetId}` : ""}
              {entry.note ? ` (${entry.note})` : ""}
            </p>
          ))}
        </div>
      )}
    </div>
  );
};
