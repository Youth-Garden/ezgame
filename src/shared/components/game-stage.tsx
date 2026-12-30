"use client";

import { type CSSProperties, type ReactNode } from "react";
import { GameActionBar } from "@/shared/components/game-action-bar";
import { GAME_BOARD_MAX_WIDTH } from "@/shared/components/game-board";
import { PageTransition } from "@/shared/components/page-transition";
import { RoomHeader } from "@/shared/components/room-header";
import { type BoardGrid } from "@/shared/types/board";
import { GameType } from "@/shared/types/room";

export interface GameStageProps {
  gameType: GameType;
  gameTitle: string;
  roomCode: string;
  isOpponentOnline?: boolean;
  isGameActive?: boolean;
  onSurrender: () => void;
  scoreboard: ReactNode;
  /** Omit for games without a fixed board: the content then fills the space. */
  boardGrid?: BoardGrid;
  tray?: ReactNode;
  children: ReactNode;
}

/**
 * Shared play-page shell. One DOM tree with two CSS arrangements, Stack and
 * Side, defined in globals.css (`.game-shell`, the `side` variant). Never
 * branch on the layout in React: rotating the device would remount the board.
 * Billiards and Werewolf keep custom layouts and do not use this shell.
 */
export function GameStage({
  gameType,
  gameTitle,
  roomCode,
  isOpponentOnline = false,
  isGameActive = false,
  onSurrender,
  scoreboard,
  boardGrid,
  tray,
  children,
}: GameStageProps) {
  const maxWidth = `${GAME_BOARD_MAX_WIDTH[gameType]}px`;
  const stageStyle = {
    "--board-max": maxWidth,
    ...(boardGrid && {
      "--board-columns": boardGrid.columns,
      "--board-rows": boardGrid.rows,
      "--board-frame-narrow": `${boardGrid.frame.narrow}px`,
      "--board-frame-wide": `${boardGrid.frame.wide}px`,
    }),
  } as CSSProperties;

  return (
    <PageTransition
      variant="scale"
      className="game-shell bg-background text-foreground font-game select-none"
    >
      <div
        className="game-shell-stage"
        data-board-grid={boardGrid ? "" : undefined}
        style={stageStyle}
      >
        <RoomHeader
          roomCode={roomCode}
          gameTitle={gameTitle}
          gameType={gameType}
          isOpponentOnline={isOpponentOnline}
          isGameActive={isGameActive}
          onSurrender={onSurrender}
          isInShell
        />
        <main className="game-shell-body">
          <div className="hidden h-[44px] w-full max-w-(--board-max) shrink-0 items-center sm:flex side:hidden">
            <GameActionBar
              canSurrender={isGameActive}
              onSurrender={onSurrender}
              maxWidthClass="w-full"
            />
          </div>
          <div className="sticky top-[56px] z-20 h-[72px] w-full max-w-(--board-max) shrink-0 side:static side:col-start-2 side:row-start-2 side:mt-2 side:h-auto">
            {scoreboard}
          </div>
          <section
            data-game-type={gameType}
            className="game-shell-board flex flex-col items-center justify-center"
          >
            {boardGrid ? (
              <div className="game-board-box shrink-0">{children}</div>
            ) : (
              <div className="flex min-h-0 w-full max-w-(--board-max) flex-1 flex-col gap-2">
                {children}
              </div>
            )}
          </section>
          {tray && (
            <div className="w-full max-w-(--board-max) shrink-0 side:col-start-2 side:row-start-3 side:mt-2">
              {tray}
            </div>
          )}
        </main>
      </div>
    </PageTransition>
  );
}
