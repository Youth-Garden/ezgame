"use client";

import { useTranslations } from "next-intl";
import { RoomHeader } from "@/shared/components/room-header";
import { GameBoard } from "@/shared/components/game-board";
import { GameActionBar } from "@/shared/components/game-action-bar";
import {
  GameType,
  PlayerRole,
  RealtimeEventType,
  GameWinner,
  type RealtimeEvent,
} from "@/shared/types/room";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";
import { PageTransition } from "@/shared/components/page-transition";
import { DEFAULT_WORD_DUEL_CONFIG } from "../config/word-duel-config";
import { useWordDuelGame } from "../hooks/use-word-duel-game";
import { WordDuelScoreboard } from "../components/word-duel-scoreboard";
import { WordChainTimeline } from "../components/word-chain-timeline";
import { WordInputBar } from "../components/word-input-bar";

export function WordDuelPlayPage() {
  const t = useTranslations("game");
  const tGames = useTranslations("games");

  const {
    roomCode,
    myRole,
    myProfile,
    randomizeAvatar,
    isOpponentOnline,
    opponentProfile,
    expectedOpponentRole,
    isSupabaseConfigured,
    sendEvent,
    showResultDialog,
    promptSurrender,
    isGameStarted,
    isHost,
    startGame,
  } = useGameRoom({
    gameTitle: tGames("wordDuel.title"),
    gameType: GameType.WORD_DUEL,
    defaultRoomCode: DEFAULT_WORD_DUEL_CONFIG.defaultRoomCode,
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
    currentWord,
    targetLetter,
    chainHistory,
    currentTurn,
    lives,
    scores,
    winner,
    errorMessage,
    submitWord,
    handleTurnTimeout,
    handleRealtimeEvent,
    initGameWithStarterWord,
  } = useWordDuelGame({
    myRole,
    sendEvent,
    onShowResultDialog: showResultDialog,
  });

  const handleStartGame = async () => {
    const starter = initGameWithStarterWord();
    await startGame();
    await sendEvent({
      type: RealtimeEventType.GAME_START,
      payload: {
        startedBy: myRole,
        timestamp: Date.now(),
        starterWord: starter,
      },
    });
  };

  const isMyTurn = currentTurn === myRole && !winner && isGameStarted;

  // Turn timer
  const { timeLeft, timeFraction, isWarning } = useTurnTimer({
    currentTurn,
    isGameActive: isGameStarted && !winner,
    timeLimitSeconds: DEFAULT_WORD_DUEL_CONFIG.turnTimeLimitSeconds,
    onTimeOut: handleTurnTimeout,
  });

  return (
    <PageTransition variant="scale" className="min-h-screen bg-background text-foreground flex flex-col font-game select-none">
      {/* Room Header */}
      <RoomHeader
        roomCode={roomCode}
        gameTitle={tGames("wordDuel.title")}
        gameType={GameType.WORD_DUEL}
        isOpponentOnline={isOpponentOnline}
        isGameActive={!winner && isOpponentOnline}
        onSurrender={promptSurrender}
      />

      {/* Main Game Stage */}
      <main className="flex-1 flex flex-col items-center justify-start p-2 sm:p-6 w-full">
        <div className="w-full max-w-[540px] flex flex-col items-center">
          {/* Action Bar inside max-w container matching Caro & Xiangqi */}
          <GameActionBar
            canSurrender={Boolean(isOpponentOnline && !winner)}
            onSurrender={promptSurrender}
            maxWidthClass="w-full"
            className="hidden sm:flex mb-3"
          />

          {/* Live Word Duel Scoreboard directly on stage */}
          <div className="mb-4 w-full">
            <WordDuelScoreboard
              currentTurn={currentTurn}
              myRole={myRole}
              winner={winner}
              lives={lives}
              scores={scores}
              myProfile={myProfile}
              opponentProfile={opponentProfile}
              isOpponentOnline={isOpponentOnline}
              timeLeft={timeLeft}
              timeFraction={timeFraction}
              isTimerWarning={isWarning}
              isGameStarted={isGameStarted}
              isHost={isHost}
              onStartGame={handleStartGame}
            />
          </div>

          {/* Word Arena Box */}
          <GameBoard gameType={GameType.WORD_DUEL} className="gap-3">
            <WordChainTimeline
              chainHistory={chainHistory}
              currentWord={currentWord}
              targetLetter={targetLetter}
              myRole={myRole}
            />

            <WordInputBar
              expectedLetter={targetLetter}
              isMyTurn={isMyTurn}
              disabled={!isGameStarted || !isOpponentOnline || Boolean(winner)}
              isOpponentOnline={isOpponentOnline}
              onSubmitWord={(word) => submitWord(word, timeLeft)}
              errorMessage={errorMessage}
            />
          </GameBoard>
        </div>
      </main>
    </PageTransition>
  );
}
