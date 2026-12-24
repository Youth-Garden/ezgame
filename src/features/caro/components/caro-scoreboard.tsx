"use client";

import { useTranslations } from "next-intl";
import { PlayerRole } from "@/shared/types/room";
import { type BaseGameScoreboardProps } from "@/shared/types/scoreboard";
import { CaroPlayer } from "../types";
import { Badge } from "@/shared/components/ui/badge";
import { GameScoreboard } from "@/shared/components/game-scoreboard";
import { CaroPieceMark } from "./caro-piece-mark";

export type CaroScoreboardProps = BaseGameScoreboardProps<
  CaroPlayer,
  CaroPlayer
>;

export function CaroScoreboard({
  currentTurn,
  myRole,
  winner,
  myProfile,
  opponentProfile,
  isOpponentOnline = false,
  timeLeft,
  timeFraction,
  isTimerWarning = false,
}: CaroScoreboardProps) {
  const t = useTranslations("game");
  const isGameFinished = Boolean(winner);

  const isMeX = myRole !== PlayerRole.GUEST;
  const myTurnRole = isMeX ? CaroPlayer.X : CaroPlayer.O;
  const opponentTurnRole = isMeX ? CaroPlayer.O : CaroPlayer.X;

  const isMyTurn = !isGameFinished && currentTurn === myTurnRole;
  const isMeActiveTurn = !isGameFinished && currentTurn === myTurnRole;
  const isOpponentActiveTurn =
    !isGameFinished && currentTurn === opponentTurnRole;

  const myName = myProfile?.name || t("you");
  const opponentName = opponentProfile?.name || t("opponent");

  return (
    <GameScoreboard.Root>
      {/* Player (You) */}
      <GameScoreboard.Left
        name={myName}
        avatarUrl={myProfile?.avatarUrl}
        fallbackText={isMeX ? "X" : "O"}
        isActiveTurn={isMeActiveTurn}
        activeColor={isMeX ? "primary" : "destructive"}
        size="sm"
        timer={
          !isGameFinished
            ? {
                timeLeft,
                timeFraction,
                isWarning: isTimerWarning,
                totalTime: 30,
              }
            : undefined
        }
        badge={
          <Badge
            variant="subtle"
            size="sm"
            className="shrink-0 font-black px-2 py-0.5"
          >
            <span>{isMeX ? "X" : "O"}</span>
          </Badge>
        }
      />

      {/* Turn indicator in the middle */}
      <GameScoreboard.Center
        isWaiting={!isOpponentOnline && !isGameFinished}
        waitingText={t("waitingForOpponent")}
        turnText={
          isGameFinished ? (
            <span className="text-xs font-bold text-muted-foreground">
              {t("matchOver", { defaultMessage: "Kết thúc" })}
            </span>
          ) : (
            <Badge
              variant={isMyTurn ? "success" : "secondary"}
              size="sm"
              className={`whitespace-nowrap text-[9px] sm:text-[11px] px-2 sm:px-3 ${
                isMyTurn ? "animate-pulse" : ""
              }`}
            >
              {isMyTurn ? t("yourTurn") : t("opponentTurn")}
            </Badge>
          )
        }
      />

      {/* Opponent */}
      <GameScoreboard.Right
        name={opponentName}
        avatarUrl={opponentProfile?.avatarUrl}
        fallbackText={isMeX ? "O" : "X"}
        isActiveTurn={isOpponentActiveTurn}
        activeColor={isMeX ? "destructive" : "primary"}
        size="sm"
        timer={
          !isGameFinished
            ? {
                timeLeft,
                timeFraction,
                isWarning: isTimerWarning,
                totalTime: 30,
              }
            : undefined
        }
        badge={
          <Badge
            variant="subtle"
            size="sm"
            className="shrink-0 font-black px-2 py-0.5"
          >
            <span>{isMeX ? "O" : "X"}</span>
          </Badge>
        }
      />
    </GameScoreboard.Root>
  );
}
