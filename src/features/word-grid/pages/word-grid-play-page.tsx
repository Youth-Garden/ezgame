"use client";

import { useTranslations } from "next-intl";
import { RoomHeader } from "@/shared/components/room-header";
import { GameBoard } from "@/shared/components/game-board";
import { GameActionBar } from "@/shared/components/game-action-bar";
import { Button } from "@/shared/components/ui/button";
import { Icons } from "@/shared/icons";
import { GameType, PlayerRole, RealtimeEventType, GameWinner, type RealtimeEvent } from "@/shared/types/room";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";
import { useWordGridGame } from "../hooks/use-word-grid-game";
import { DEFAULT_WORD_GRID_CONFIG } from "../config/word-grid-config";
import { PageTransition } from "@/shared/components/page-transition";
import { WordGridScoreboard } from "../components/word-grid-scoreboard";
import { WordGridBoard } from "../components/word-grid-board";

export function WordGridPlayPage() {
  const t = useTranslations("game");
  const tGames = useTranslations("games");

  const {
    roomCode,
    myRole,
    myProfile,
    isOpponentOnline,
    opponentProfile,
    sendEvent,
    showResultDialog,
    promptSurrender,
    isGameStarted,
    isHost,
    startGame,
  } = useGameRoom({
    gameTitle: tGames("wordGrid.title"),
    gameType: GameType.WORD_GRID,
    defaultRoomCode: DEFAULT_WORD_GRID_CONFIG.defaultRoomCode,
    onEventReceived: (event: RealtimeEvent) => handleRealtimeEvent(event),
    onSurrenderConfirmed: async () => {
      const winner: GameWinner =
        myRole === PlayerRole.X ? GameWinner.O : GameWinner.X;
      showResultDialog(winner);
      await sendEvent({
        type: RealtimeEventType.PLAYER_SURRENDER,
        payload: { player: myRole },
      });
    },
  });

  const {
    grid,
    selectedPath,
    scores,
    claimedCount,
    currentTurn,
    winner,
    errorMsg,
    handleSelectCell,
    clearSelection,
    submitPath,
    passTurnOnTimeout,
    handleRealtimeEvent,
  } = useWordGridGame({
    myRole,
    sendEvent,
    onShowResultDialog: showResultDialog,
  });

  const isMyTurn = currentTurn === myRole && !winner && isGameStarted;

  const { timeLeft, timeFraction, isWarning } = useTurnTimer({
    currentTurn,
    isGameActive: isGameStarted && !winner && isOpponentOnline,
    timeLimitSeconds: 20,
    onTimeOut: () => {
      if (isMyTurn) {
        passTurnOnTimeout();
      }
    },
  });

  const currentWord = selectedPath
    .map((p) => grid[p.row][p.col].letter)
    .join("");

  return (
    <PageTransition variant="scale" className="min-h-screen bg-background text-foreground flex flex-col font-game select-none">
      <RoomHeader
        roomCode={roomCode}
        gameTitle={tGames("wordGrid.title")}
        gameType={GameType.WORD_GRID}
        isOpponentOnline={isOpponentOnline}
        isGameActive={!winner && isOpponentOnline}
        onSurrender={promptSurrender}
      />

      <main className="flex-1 flex flex-col items-center justify-start p-2 sm:p-6 w-full">
        <div className="w-full max-w-[540px] flex flex-col items-center">
          {/* Action Bar matching Caro & Xiangqi */}
          <GameActionBar
            canSurrender={Boolean(isOpponentOnline && !winner)}
            onSurrender={promptSurrender}
            maxWidthClass="w-full"
            className="hidden sm:flex mb-3"
          />

          <div className="mb-4 w-full">
            <WordGridScoreboard
              currentTurn={currentTurn}
              myRole={myRole}
              winner={winner}
              scores={scores}
              claimedCount={claimedCount}
              myProfile={myProfile}
              opponentProfile={opponentProfile}
              isOpponentOnline={isOpponentOnline}
              timeLeft={timeLeft}
              timeFraction={timeFraction}
              isTimerWarning={isWarning}
              isGameStarted={isGameStarted}
              isHost={isHost}
              onStartGame={startGame}
            />
          </div>

          <GameBoard gameType={GameType.WORD_GRID} className="gap-3">
            <WordGridBoard
              grid={grid}
              selectedPath={selectedPath}
              onSelectCell={handleSelectCell}
              disabled={!isMyTurn || !isGameStarted || !isOpponentOnline}
            />

            {/* Path Action Bar */}
            <div className="w-full flex items-center justify-between p-2.5 rounded-2xl bg-card border-none shadow-none">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-muted-foreground uppercase">
                  Word:
                </span>
                <span className="text-base font-bold font-mono tracking-wider text-foreground">
                  {currentWord || "..."}
                </span>
              </div>

              <div className="flex items-center gap-1.5">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearSelection}
                  disabled={selectedPath.length === 0}
                  className="text-xs"
                >
                  Clear
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={submitPath}
                  disabled={!isMyTurn || selectedPath.length < 3}
                  className="gap-1 font-bold text-xs"
                >
                  <span>Submit</span>
                  <Icons name="check" size={13} />
                </Button>
              </div>
            </div>

            {errorMsg && (
              <span className="text-xs font-semibold text-destructive animate-in fade-in">
                {errorMsg}
              </span>
            )}
          </GameBoard>
        </div>
      </main>
    </PageTransition>
  );
}
