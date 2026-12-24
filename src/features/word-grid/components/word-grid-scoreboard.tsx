"use client";

import { useTranslations } from "next-intl";
import { PlayerRole, GameWinner } from "@/shared/types/room";
import { GameScoreboard } from "@/shared/components/game-scoreboard";
import { Badge } from "@/shared/components/ui/badge";
import {
  BaseGameScoreboardProps,
  OpponentProfile,
} from "@/shared/types/scoreboard";

interface WordGridScoreboardProps extends BaseGameScoreboardProps<
  PlayerRole.HOST | PlayerRole.GUEST,
  GameWinner
> {
  scores: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
  claimedCount: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
  opponentProfile?: OpponentProfile | null;
}

export function WordGridScoreboard({
  currentTurn,
  myRole,
  winner,
  scores,
  claimedCount,
  myProfile,
  opponentProfile,
  isOpponentOnline = false,
  timeLeft,
  timeFraction,
  isTimerWarning = false,
  isGameStarted = true,
}: WordGridScoreboardProps) {
  const t = useTranslations("game");
  const isGameFinished = Boolean(winner);
  const myRoleKey =
    myRole === PlayerRole.GUEST ? PlayerRole.GUEST : PlayerRole.HOST;
  const opponentRoleKey =
    myRole === PlayerRole.GUEST ? PlayerRole.HOST : PlayerRole.GUEST;

  const isMyActiveTurn =
    !isGameFinished && isGameStarted && currentTurn === myRoleKey;
  const isOpponentActiveTurn =
    !isGameFinished && isGameStarted && currentTurn === opponentRoleKey;

  const myName = myProfile?.name || t("you");
  const opponentName = opponentProfile?.name || t("opponent");

  return (
    <GameScoreboard.Root>
      {/* Player (Left) */}
      <GameScoreboard.Left
        name={myName}
        avatarUrl={myProfile?.avatarUrl}
        fallbackText={myName.slice(0, 1).toUpperCase()}
        size="sm"
        isActiveTurn={isMyActiveTurn}
        activeColor="amber"
        timer={
          !isGameFinished && isGameStarted
            ? {
                timeLeft,
                timeFraction,
                isWarning: isTimerWarning,
                totalTime: 20,
              }
            : undefined
        }
        badge={
          <Badge
            variant="subtle"
            size="sm"
            className="font-mono text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5"
          >
            {scores[myRoleKey] ?? 0} pts{" "}
            <span className="hidden sm:inline">
              ({claimedCount[myRoleKey] ?? 0} tiles)
            </span>
          </Badge>
        }
      />

      {/* Center: Turn Info */}
      <GameScoreboard.Center
        isWaiting={!isOpponentOnline && !isGameFinished}
        waitingText={t("waitingForOpponent")}
        turnText={
          isGameFinished
            ? t("matchOver")
            : isMyActiveTurn
              ? t("yourTurn")
              : t("opponentTurn")
        }
      />

      {/* Opponent (Right) */}
      <GameScoreboard.Right
        name={opponentName}
        avatarUrl={opponentProfile?.avatarUrl}
        fallbackText={opponentName.slice(0, 1).toUpperCase()}
        size="sm"
        isActiveTurn={isOpponentActiveTurn}
        activeColor="sky"
        timer={
          !isGameFinished && isGameStarted
            ? {
                timeLeft,
                timeFraction,
                isWarning: isTimerWarning,
                totalTime: 20,
              }
            : undefined
        }
        badge={
          <Badge
            variant="subtle"
            size="sm"
            className="font-mono text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5"
          >
            {scores[opponentRoleKey] ?? 0} pts{" "}
            <span className="hidden sm:inline">
              ({claimedCount[opponentRoleKey] ?? 0} tiles)
            </span>
          </Badge>
        }
      />
    </GameScoreboard.Root>
  );
}
