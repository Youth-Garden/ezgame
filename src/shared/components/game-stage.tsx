"use client";

import { ReactNode } from "react";
import { GameType } from "@/shared/types/room";
import { PageTransition } from "@/shared/components/page-transition";
import { RoomHeader } from "@/shared/components/room-header";
import {
  GameBoard,
  GAME_BOARD_MAX_WIDTH,
} from "@/shared/components/game-board";

export interface GameStageProps {
  gameType: GameType;
  gameTitle: string;
  roomCode: string;
  isOpponentOnline?: boolean;
  isGameActive?: boolean;
  onSurrender?: () => void;
  hud?: ReactNode;
  boardClassName?: string;
  transitionClassName?: string;
  mainClassName?: string;
  children: ReactNode;
}

/**
 * Shared play-page shell: PageTransition + RoomHeader + centered stage with
 * the scoreboard HUD anchored directly above the GameBoard, so the board
 * stays mathematically centered in <main>. The stage width comes from
 * GAME_BOARD_MAX_WIDTH, the single source of truth shared with GameBoard.
 * Bida and Werewolf keep custom layouts and do not use this shell.
 */
export function GameStage({
  gameType,
  gameTitle,
  roomCode,
  isOpponentOnline = false,
  isGameActive = false,
  onSurrender,
  hud,
  boardClassName = "",
  transitionClassName = "",
  mainClassName = "",
  children,
}: GameStageProps) {
  return (
    <PageTransition
      variant="scale"
      className={`min-h-screen bg-background text-foreground flex flex-col font-game ${transitionClassName}`}
    >
      <RoomHeader
        roomCode={roomCode}
        gameTitle={gameTitle}
        gameType={gameType}
        isOpponentOnline={isOpponentOnline}
        isGameActive={isGameActive}
        onSurrender={onSurrender}
      />
      <main
        className={`flex-1 relative w-full overflow-hidden p-2 sm:p-4 flex items-center justify-center ${mainClassName}`}
      >
        <div
          className={`relative w-full ${GAME_BOARD_MAX_WIDTH[gameType] || "max-w-[540px]"} flex flex-col items-center justify-center`}
        >
          {hud ? (
            <div className="absolute bottom-full mb-2 sm:mb-3 w-full left-0 right-0">
              {hud}
            </div>
          ) : null}
          <GameBoard gameType={gameType} className={boardClassName}>
            {children}
          </GameBoard>
        </div>
      </main>
    </PageTransition>
  );
}
