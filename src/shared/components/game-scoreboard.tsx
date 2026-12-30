"use client";

import { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Card } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { PlayerAvatar } from "@/shared/components/player-avatar";
import { SpreadPing } from "@/shared/components/spread-ping";

/* -------------------------------------------------------------------------- */
/* Root Component                                                             */
/* -------------------------------------------------------------------------- */

// Stack: one row that fills the 72px slot of the shell. Side: the two players
// and the turn stack up in the rail, so full names fit.

export interface ScoreboardRootProps {
  children: ReactNode;
  className?: string;
}

function ScoreboardRoot({ children, className }: ScoreboardRootProps) {
  return (
    <Card
      variant="solid"
      className={`w-full h-full max-h-[72px] grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center side:h-auto side:max-h-none side:grid-cols-1 side:gap-1 side:py-2 gap-1.5 sm:gap-3 px-2 sm:px-3 pt-1 pb-1.5 sm:py-2 rounded-2xl shadow-none border-none select-none overflow-hidden min-h-[46px] sm:min-h-[58px] ${
        className || ""
      }`}
    >
      {children}
    </Card>
  );
}

/* -------------------------------------------------------------------------- */
/* Player Slot (Left / Right)                                                 */
/* -------------------------------------------------------------------------- */

export interface ScoreboardPlayerProps {
  name?: string;
  avatarUrl?: string;
  roleText?: string;
  fallbackText?: string;
  isActiveTurn?: boolean;
  activeColor?: "amber" | "sky" | "primary" | "destructive";
  badge?: ReactNode;
  timer?: {
    timeLeft?: number;
    timeFraction?: number;
    totalTime?: number;
    isWarning?: boolean;
  };
  size?: "default" | "sm";
  children?: ReactNode; // Custom content below (e.g. captured pieces, balls)
}

function ScoreboardLeft({
  name,
  avatarUrl,
  roleText,
  fallbackText = "P",
  isActiveTurn = false,
  activeColor = "amber",
  badge,
  timer,
  size = "sm",
  children,
}: ScoreboardPlayerProps) {
  const t = useTranslations("game");
  const displayName = name || t("you");

  return (
    <div className="flex items-center justify-start min-w-0 flex-1 overflow-hidden">
      <PlayerAvatar
        name={displayName}
        avatarUrl={avatarUrl}
        roleText={roleText}
        fallbackText={fallbackText || displayName.slice(0, 1).toUpperCase()}
        isActiveTurn={isActiveTurn}
        activeColor={activeColor}
        align="left"
        badgePosition="below"
        size={size}
        subBadge={badge}
        contentBelow={children}
        timeLeft={isActiveTurn ? timer?.timeLeft : undefined}
        timeFraction={isActiveTurn ? timer?.timeFraction : undefined}
        totalTime={timer?.totalTime || 45}
        isTimerWarning={isActiveTurn && timer?.isWarning}
      />
    </div>
  );
}

function ScoreboardRight({
  name,
  avatarUrl,
  roleText,
  fallbackText = "O",
  isActiveTurn = false,
  activeColor = "sky",
  badge,
  timer,
  size = "sm",
  children,
}: ScoreboardPlayerProps) {
  const t = useTranslations("game");
  const displayName = name || t("opponent");

  return (
    <div className="flex items-center justify-end min-w-0 flex-1 overflow-hidden">
      <PlayerAvatar
        name={displayName}
        avatarUrl={avatarUrl}
        roleText={roleText}
        fallbackText={fallbackText || displayName.slice(0, 1).toUpperCase()}
        isActiveTurn={isActiveTurn}
        activeColor={activeColor}
        align="right"
        badgePosition="below"
        size={size}
        subBadge={badge}
        contentBelow={children}
        timeLeft={isActiveTurn ? timer?.timeLeft : undefined}
        timeFraction={isActiveTurn ? timer?.timeFraction : undefined}
        totalTime={timer?.totalTime || 45}
        isTimerWarning={isActiveTurn && timer?.isWarning}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Center Status Slot                                                         */
/* -------------------------------------------------------------------------- */

export interface ScoreboardCenterProps {
  isWaiting?: boolean;
  waitingText?: string;
  turnText?: ReactNode;
  notice?: ReactNode;
  children?: ReactNode;
}

function ScoreboardCenter({
  isWaiting = false,
  waitingText,
  turnText,
  notice,
  children,
}: ScoreboardCenterProps) {
  const t = useTranslations("game");

  return (
    <div className="flex flex-col items-center justify-center shrink-0 min-w-0 px-1 sm:px-2 text-center h-[42px] side:h-auto side:min-h-6">
      {children ? (
        children
      ) : isWaiting ? (
        <Badge
          variant="warning"
          size="sm"
          title={waitingText || t("waitingForOpponent")}
          className="shrink-0 truncate max-w-[110px] text-xs font-normal normal-case inline-flex items-center gap-1.5 py-0.5 px-2 sm:px-2.5"
        >
          <SpreadPing variant="amber" size="xs" />
          <span className="truncate">{t("waiting")}</span>
        </Badge>
      ) : (
        <div className="flex items-center justify-center text-[11px] font-semibold sm:text-sm animate-in fade-in duration-200">
          {turnText}
        </div>
      )}

      {notice && (
        <div className="animate-in fade-in zoom-in-95 duration-200 leading-none">
          {notice}
        </div>
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Compound Component Export                                                  */
/* -------------------------------------------------------------------------- */

export const GameScoreboard = {
  Root: ScoreboardRoot,
  Left: ScoreboardLeft,
  Right: ScoreboardRight,
  Center: ScoreboardCenter,
};
