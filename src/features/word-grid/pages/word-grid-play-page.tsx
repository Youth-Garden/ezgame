"use client";

import { useTranslations } from "next-intl";
import { GameStage } from "@/shared/components/game-stage";

import { GameActionBar } from "@/shared/components/game-action-bar";
import { Button } from "@/shared/components/ui/button";
import { Icons } from "@/shared/icons";
import {
  GameType,
  PlayerRole,
  RealtimeEventType,
  GameWinner,
} from "@/shared/types/room";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { type WordGridRealtimeEvent } from "../types";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";
import { useWordGridGame } from "../hooks/use-word-grid-game";
import { DEFAULT_WORD_GRID_CONFIG } from "../config/word-grid-config";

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
    onEventReceived: (event: WordGridRealtimeEvent) =>
      handleRealtimeEvent(event),
    onSurrenderConfirmed: async () => {
      const winner: GameWinner =
        myRole === PlayerRole.HOST ? GameWinner.GUEST : GameWinner.HOST;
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
    <GameStage
      gameType={GameType.WORD_GRID}
      gameTitle={tGames("wordGrid.title")}
      roomCode={roomCode}
      isOpponentOnline={isOpponentOnline}
      isGameActive={!winner && isOpponentOnline}
      onSurrender={promptSurrender}
      boardClassName="gap-3"
      transitionClassName="select-none"
      hud={
        <>
          <GameActionBar
            canSurrender={Boolean(isOpponentOnline && !winner)}
            onSurrender={promptSurrender}
            maxWidthClass="w-full"
            className="hidden sm:flex mb-2"
          />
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
        </>
      }
    >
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
    </GameStage>
  );
}
