"use client";

import { ReactNode } from "react";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";

export interface MultiplayerScoreboardStat {
  label: string;
  value: string;
}

export interface MultiplayerScoreboardProps {
  left: MultiplayerScoreboardStat;
  right: MultiplayerScoreboardStat;
  winnerText?: string | null;
  onRestart?: () => void;
  restartText?: string;
  children?: ReactNode;
  className?: string;
}

/**
 * Shared status bar for multiplayer (N-player) games, on the same
 * Card variant="solid" surface as GameScoreboard.Root. The two-player
 * GameScoreboard compound does not fit games with more than two players,
 * so this component carries the same surface (rounded-2xl, min-height,
 * padding) with a two-stat layout instead of player pods.
 */
export function MultiplayerScoreboard({
  left,
  right,
  winnerText,
  onRestart,
  restartText,
  children,
  className,
}: MultiplayerScoreboardProps) {
  return (
    <Card
      variant="solid"
      className={`w-full flex flex-col gap-3 px-2 sm:px-3 pt-1 pb-1.5 sm:py-2 rounded-2xl shadow-none border-none select-none overflow-hidden min-h-[46px] sm:min-h-[58px] ${
        className || ""
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-xs text-muted-foreground">{left.label}</span>
          <span className="text-sm font-semibold text-foreground">
            {left.value}
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-xs text-muted-foreground">{right.label}</span>
          <span className="text-sm font-semibold text-foreground">
            {right.value}
          </span>
        </div>
      </div>

      {children}

      {winnerText && (
        <div className="flex items-center justify-between rounded-xl bg-muted/40 px-3 py-2 text-sm font-semibold">
          <span>{winnerText}</span>
          {onRestart && restartText && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onRestart}
              className="text-xs underline"
            >
              {restartText}
            </Button>
          )}
        </div>
      )}
    </Card>
  );
}
