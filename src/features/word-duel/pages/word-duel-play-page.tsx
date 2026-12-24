"use client";

import { useTranslations } from "next-intl";
import { GameStage } from "@/shared/components/game-stage";

import { GameActionBar } from "@/shared/components/game-action-bar";
import {
  GameType,
  PlayerRole,
  RealtimeEventType,
  GameWinner,
} from "@/shared/types/room";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { type WordDuelRealtimeEvent } from "../types";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";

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
    onEventReceived: (event: WordDuelRealtimeEvent) =>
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
    <GameStage
      gameType={GameType.WORD_DUEL}
      gameTitle={tGames("wordDuel.title")}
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
        </>
      }
    >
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
    </GameStage>
  );
}
