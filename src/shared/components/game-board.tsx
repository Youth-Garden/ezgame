import { ReactNode } from "react";
import { GameType } from "@/shared/types/room";

export interface GameBoardAdapterProps {
  gameType: GameType;
  children: ReactNode;
  className?: string;
}

/** The only table of maximum game widths, in CSS px. */
export const GAME_BOARD_MAX_WIDTH: Record<GameType, number> = {
  [GameType.CARO]: 540,
  [GameType.XIANGQI]: 540,
  [GameType.CHESS]: 540,
  [GameType.ANIMAL_CHESS]: 560,
  [GameType.WEREWOLF]: 720,
  [GameType.BIDA]: 720,
  [GameType.TICTACTOE]: 420,
  [GameType.WORD_DUEL]: 540,
  [GameType.WORD_GRID]: 540,
  [GameType.VOCAB_BLITZ]: 540,
};

/** Centred, width-limited container for games that lay out their own page (Billiards, Werewolf). */
export function GameBoard({
  gameType,
  children,
  className = "",
}: GameBoardAdapterProps) {
  return (
    <section
      data-game-type={gameType}
      style={{ maxWidth: GAME_BOARD_MAX_WIDTH[gameType] }}
      className={`w-full flex flex-col items-center justify-center relative select-none ${className}`}
    >
      {children}
    </section>
  );
}
