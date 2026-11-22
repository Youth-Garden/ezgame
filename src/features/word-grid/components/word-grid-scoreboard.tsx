"use client";

import { useTranslations } from "next-intl";
import { PlayerRole, GameWinner } from "@/shared/types/room";
import { GameScoreboard } from "@/shared/components/game-scoreboard";
import { Badge } from "@/shared/components/ui/badge";
import { BaseGameScoreboardProps, OpponentProfile } from "@/shared/types/scoreboard";

interface WordGridScoreboardProps
  extends BaseGameScoreboardProps<PlayerRole.X | PlayerRole.O, GameWinner> {
  scores: Record<PlayerRole.X | PlayerRole.O, number>;
  claimedCount: Record<PlayerRole.X | PlayerRole.O, number>;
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
  const myRoleKey = myRole === PlayerRole.O ? PlayerRole.O : PlayerRole.X;
  const opponentRoleKey = myRole === PlayerRole.O ? PlayerRole.X : PlayerRole.O;

  const isMyActiveTurn = !isGameFinished && isGameStarted && currentTurn === myRoleKey;
  const isOpponentActiveTurn = !isGameFinished && isGameStarted && currentTurn === opponentRoleKey;

  const myName = myProfile?.name || t("you");
  const opponentName = opponentProfile?.name || t("opponent");

  return (
    <GameScoreboard.Root>
      {/* Player (Left) */}
      <GameScoreboard.Left
        name={myName}
        avatarUrl={myProfile?.avatarUrl}
        fallbackText={myName.slice(0, 1).toUpperCase()}
        isActiveTurn={isMyActiveTurn}
        activeColor="amber"
        timer={!isGameFinished && isGameStarted ? { timeLeft, timeFraction, isWarning: isTimerWarning, totalTime: 20 } : undefined}
        badge={
          <Badge variant="subtle" size="sm" className="font-mono text-xs font-bold px-2">
            {scores[myRoleKey] ?? 0} pts ({claimedCount[myRoleKey] ?? 0} tiles)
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
        isActiveTurn={isOpponentActiveTurn}
        activeColor="sky"
        timer={!isGameFinished && isGameStarted ? { timeLeft, timeFraction, isWarning: isTimerWarning, totalTime: 20 } : undefined}
        badge={
          <Badge variant="subtle" size="sm" className="font-mono text-xs font-bold px-2">
            {scores[opponentRoleKey] ?? 0} pts ({claimedCount[opponentRoleKey] ?? 0} tiles)
          </Badge>
        }
      />
    </GameScoreboard.Root>
  );
}
