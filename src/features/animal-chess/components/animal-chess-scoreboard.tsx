"use client";

import { useTranslations } from "next-intl";
import Image from "next/image";
import { GameScoreboard } from "@/shared/components/game-scoreboard";
import { Badge } from "@/shared/components/ui/badge";
import { PlayerRole } from "@/shared/types/room";
import { type BaseGameScoreboardProps } from "@/shared/types/scoreboard";
import { AnimalColor, AnimalType } from "../types";
import {
  ANIMAL_NAME_KEYS,
  ANIMAL_SVG_PATHS,
} from "../utils/animal-chess-rules";

export interface AnimalChessScoreboardProps extends BaseGameScoreboardProps<
  PlayerRole.HOST | PlayerRole.GUEST
> {
  capturedByBlue: AnimalType[]; // Captured from Red
  capturedByRed: AnimalType[]; // Captured from Blue
}

function CapturedAnimalsList({
  pieces,
  color,
}: {
  pieces: AnimalType[];
  color: AnimalColor;
}) {
  const t = useTranslations("game");

  if (pieces.length === 0) return null;

  return (
    <div className="flex items-center gap-1 overflow-hidden max-w-[85px] xs:max-w-[100px] sm:max-w-[130px]">
      {pieces.slice(-5).map((type, idx) => {
        const localizedName = t(ANIMAL_NAME_KEYS[type]);
        return (
          <div
            key={idx}
            className={`relative w-4 h-4 sm:w-5 sm:h-5 rounded-full p-0.5 shrink-0 shadow-xs ${
              color === AnimalColor.BLUE
                ? "bg-sky-500/80 ring-1 ring-sky-300"
                : "bg-rose-500/80 ring-1 ring-rose-300"
            }`}
            title={localizedName}
          >
            <Image
              src={ANIMAL_SVG_PATHS[type]}
              alt={localizedName}
              width={16}
              height={16}
              className="w-full h-full object-contain pointer-events-none"
            />
          </div>
        );
      })}
      {pieces.length > 5 && (
        <span className="text-[10px] font-black text-muted-foreground ml-0.5">
          +{pieces.length - 5}
        </span>
      )}
    </div>
  );
}

export function AnimalChessScoreboard({
  myRole,
  myProfile,
  opponentProfile,
  currentTurn,
  isOpponentOnline,
  timeLeft,
  timeFraction,
  isTimerWarning,
  winner,
  capturedByBlue,
  capturedByRed,
}: AnimalChessScoreboardProps) {
  const t = useTranslations("game");

  const isBlue = myRole === PlayerRole.HOST;
  const myColor = isBlue ? AnimalColor.BLUE : AnimalColor.RED;
  const oppColor = isBlue ? AnimalColor.RED : AnimalColor.BLUE;

  const isGameFinished = Boolean(winner);
  const isMyTurn = !isGameFinished && currentTurn === myRole;
  const isOpponentTurn =
    !isGameFinished && currentTurn !== myRole && isOpponentOnline;

  const myCaptured = isBlue ? capturedByBlue : capturedByRed;
  const oppCaptured = isBlue ? capturedByRed : capturedByBlue;

  const myName = myProfile?.name || t("you");
  const opponentName = opponentProfile?.name || t("opponent");

  return (
    <GameScoreboard.Root>
      {/* Player (You) */}
      <GameScoreboard.Left
        name={myName}
        avatarUrl={myProfile?.avatarUrl}
        fallbackText={isBlue ? "🦁" : "🐯"}
        isActiveTurn={isMyTurn}
        activeColor={isBlue ? "sky" : "destructive"}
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
            className="shrink-0 font-bold px-1.5 py-0.5"
          >
            <span>{isBlue ? t("blue") : t("red")}</span>
          </Badge>
        }
      >
        <CapturedAnimalsList pieces={myCaptured} color={oppColor} />
      </GameScoreboard.Left>

      {/* Center: Turn Info */}
      <GameScoreboard.Center
        isWaiting={!isOpponentOnline && !isGameFinished}
        waitingText={t("waitingForOpponent")}
        turnText={
          isGameFinished ? (
            <span className="text-xs font-bold text-muted-foreground">
              {t("matchOver")}
            </span>
          ) : (
            <Badge
              variant={isMyTurn ? "success" : "secondary"}
              size="sm"
              className={`whitespace-nowrap text-[10px] sm:text-xs font-bold px-2 sm:px-2.5 ${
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
        fallbackText={!isBlue ? "🦁" : "🐯"}
        isActiveTurn={isOpponentTurn}
        activeColor={!isBlue ? "sky" : "destructive"}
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
            className="shrink-0 font-bold px-1.5 py-0.5"
          >
            <span>{!isBlue ? t("blue") : t("red")}</span>
          </Badge>
        }
      >
        <CapturedAnimalsList pieces={oppCaptured} color={myColor} />
      </GameScoreboard.Right>
    </GameScoreboard.Root>
  );
}
