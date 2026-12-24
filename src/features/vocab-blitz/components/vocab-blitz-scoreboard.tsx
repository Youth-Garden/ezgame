"use client";

import { useTranslations } from "next-intl";
import { PlayerRole, GameWinner } from "@/shared/types/room";
import { GameScoreboard } from "@/shared/components/game-scoreboard";
import { Badge } from "@/shared/components/ui/badge";
import {
  BaseGameScoreboardProps,
  OpponentProfile,
} from "@/shared/types/scoreboard";

interface VocabBlitzScoreboardProps extends BaseGameScoreboardProps<
  PlayerRole.HOST | PlayerRole.GUEST,
  GameWinner
> {
  scores: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
  roundIndex: number;
  totalRounds: number;
  opponentProfile?: OpponentProfile | null;
}

export function VocabBlitzScoreboard({
  currentTurn,
  myRole,
  winner,
  scores,
  roundIndex,
  totalRounds,
  myProfile,
  opponentProfile,
  isOpponentOnline = false,
  timeLeft,
  timeFraction,
  isTimerWarning = false,
  isGameStarted = true,
}: VocabBlitzScoreboardProps) {
  const t = useTranslations("game");
  const isGameFinished = Boolean(winner);
  const myRoleKey =
    myRole === PlayerRole.GUEST ? PlayerRole.GUEST : PlayerRole.HOST;
  const opponentRoleKey =
    myRole === PlayerRole.GUEST ? PlayerRole.HOST : PlayerRole.GUEST;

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
        isActiveTurn={!isGameFinished && isGameStarted}
        activeColor="amber"
        timer={
          !isGameFinished && isGameStarted
            ? {
                timeLeft,
                timeFraction,
                isWarning: isTimerWarning,
                totalTime: 10,
              }
            : undefined
        }
        badge={
          <Badge
            variant="subtle"
            size="sm"
            className="font-mono text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5"
          >
            {scores[myRoleKey] ?? 0} pts
          </Badge>
        }
      />

      {/* Center: Round Tracker */}
      <GameScoreboard.Center
        isWaiting={!isOpponentOnline && !isGameFinished}
        waitingText={t("waitingForOpponent")}
        turnText={
          isGameFinished
            ? t("matchOver")
            : `Round ${roundIndex + 1} / ${totalRounds}`
        }
      />

      {/* Opponent (Right) */}
      <GameScoreboard.Right
        name={opponentName}
        avatarUrl={opponentProfile?.avatarUrl}
        fallbackText={opponentName.slice(0, 1).toUpperCase()}
        size="sm"
        isActiveTurn={!isGameFinished && isGameStarted}
        activeColor="sky"
        timer={
          !isGameFinished && isGameStarted
            ? {
                timeLeft,
                timeFraction,
                isWarning: isTimerWarning,
                totalTime: 10,
              }
            : undefined
        }
        badge={
          <Badge
            variant="subtle"
            size="sm"
            className="font-mono text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5"
          >
            {scores[opponentRoleKey] ?? 0} pts
          </Badge>
        }
      />
    </GameScoreboard.Root>
  );
}
