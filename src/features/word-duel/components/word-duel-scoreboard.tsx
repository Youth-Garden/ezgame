"use client";

import { useTranslations } from "next-intl";
import { PlayerRole, GameWinner } from "@/shared/types/room";
import { GameScoreboard } from "@/shared/components/game-scoreboard";
import { Badge } from "@/shared/components/ui/badge";
import { Icons } from "@/shared/icons";
import {
  BaseGameScoreboardProps,
  OpponentProfile,
} from "@/shared/types/scoreboard";

interface WordDuelScoreboardProps extends BaseGameScoreboardProps<
  PlayerRole.HOST | PlayerRole.GUEST,
  GameWinner
> {
  lives: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
  scores: Record<PlayerRole.HOST | PlayerRole.GUEST, number>;
  opponentProfile?: OpponentProfile | null;
}

export function WordDuelScoreboard({
  currentTurn,
  myRole,
  winner,
  lives,
  scores,
  myProfile,
  opponentProfile,
  isOpponentOnline = false,
  timeLeft,
  timeFraction,
  isTimerWarning = false,
  isGameStarted = true,
}: WordDuelScoreboardProps) {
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

  const myLives = lives[myRoleKey] ?? 3;
  const opponentLives = lives[opponentRoleKey] ?? 3;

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
                totalTime: 15,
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
      >
        {/* Lives display */}
        <div className="flex items-center gap-1 mt-1">
          {Array.from({ length: 3 }).map((_, index) => (
            <Icons
              key={`my-life-${index}`}
              name="check"
              size={13}
              className={
                index < myLives
                  ? "text-emerald-500 fill-emerald-500"
                  : "text-muted-foreground/30"
              }
            />
          ))}
        </div>
      </GameScoreboard.Left>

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
                totalTime: 15,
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
      >
        {/* Lives display */}
        <div className="flex items-center gap-1 mt-1 justify-end">
          {Array.from({ length: 3 }).map((_, index) => (
            <Icons
              key={`opp-life-${index}`}
              name="check"
              size={13}
              className={
                index < opponentLives
                  ? "text-emerald-500 fill-emerald-500"
                  : "text-muted-foreground/30"
              }
            />
          ))}
        </div>
      </GameScoreboard.Right>
    </GameScoreboard.Root>
  );
}
