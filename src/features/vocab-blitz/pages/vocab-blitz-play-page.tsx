"use client";

import { useTranslations } from "next-intl";
import { GameStage } from "@/shared/components/game-stage";
import { LoadingDots } from "@/shared/components/loading-dots";

import { Button } from "@/shared/components/ui/button";
import { GameActionBar } from "@/shared/components/game-action-bar";
import {
  GameType,
  PlayerRole,
  RealtimeEventType,
  GameWinner,
} from "@/shared/types/room";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { type VocabBlitzRealtimeEvent } from "../types";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";

import { DEFAULT_VOCAB_BLITZ_CONFIG } from "../config/vocab-blitz-config";
import { useVocabBlitzGame } from "../hooks/use-vocab-blitz-game";
import { VocabBlitzScoreboard } from "../components/vocab-blitz-scoreboard";

export function VocabBlitzPlayPage() {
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
    gameTitle: tGames("vocabBlitz.title"),
    gameType: GameType.VOCAB_BLITZ,
    defaultRoomCode: DEFAULT_VOCAB_BLITZ_CONFIG.defaultRoomCode,
    onEventReceived: (event: VocabBlitzRealtimeEvent) =>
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
    roundIndex,
    totalRounds,
    currentQuestion,
    selectedOption,
    isAnswerRevealed,
    scores,
    winner,
    initNewQuestions,
    handleSelectOption,
    handleRealtimeEvent,
  } = useVocabBlitzGame({
    myRole,
    sendEvent,
    onShowResultDialog: showResultDialog,
  });

  const handleStartGame = async () => {
    const newQuestions = initNewQuestions();
    await startGame();
    await sendEvent({
      type: RealtimeEventType.GAME_START,
      payload: {
        startedBy: myRole,
        timestamp: Date.now(),
        questions: newQuestions,
      },
    });
  };

  const { timeLeft, timeFraction, isWarning } = useTurnTimer({
    currentTurn: "X",
    isGameActive: isGameStarted && !winner,
    timeLimitSeconds: 10,
    onTimeOut: () => {},
  });

  return (
    <GameStage
      gameType={GameType.VOCAB_BLITZ}
      gameTitle={tGames("vocabBlitz.title")}
      roomCode={roomCode}
      isOpponentOnline={isOpponentOnline}
      isGameActive={!winner && isOpponentOnline}
      onSurrender={promptSurrender}
      boardClassName="gap-3.5"
      transitionClassName="select-none"
      hud={
        <>
          <GameActionBar
            canSurrender={Boolean(isOpponentOnline && !winner)}
            onSurrender={promptSurrender}
            maxWidthClass="w-full"
            className="hidden sm:flex mb-2"
          />
          <VocabBlitzScoreboard
            currentTurn={PlayerRole.HOST}
            myRole={myRole}
            winner={winner}
            scores={scores}
            roundIndex={roundIndex}
            totalRounds={totalRounds}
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
      {/* Pending status while waiting for the opponent to join */}
      {!isGameStarted ? (
        <div className="w-full p-8 rounded-2xl bg-card border-none shadow-none flex items-center justify-center">
          <LoadingDots />
        </div>
      ) : (
        <>
          {/* Question Card */}
          <div className="w-full p-5 rounded-2xl bg-card border-none shadow-none flex flex-col items-center text-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Vocabulary Challenge
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-foreground tracking-tight">
              {currentQuestion.word}
            </h2>
            <span className="text-xs font-mono text-muted-foreground italic">
              ({currentQuestion.partOfSpeech})
            </span>
          </div>

          {/* 4 Answer Options */}
          <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {currentQuestion.options.map((option, index) => {
              const isSelected = selectedOption === index;
              const isCorrect = currentQuestion.correctIndex === index;

              // Solid high-contrast colors without borders or opacity haziness
              let optionClass =
                "bg-control-bg text-foreground hover:bg-control-bg-hover";
              if (isAnswerRevealed) {
                if (isCorrect) {
                  optionClass = "bg-emerald-600 text-white font-bold shadow-xs";
                } else if (isSelected && !isCorrect) {
                  optionClass = "bg-rose-600 text-white font-bold shadow-xs";
                }
              } else if (isSelected) {
                optionClass =
                  "bg-primary text-primary-foreground font-bold shadow-xs";
              }

              return (
                <Button
                  key={`opt-${index}`}
                  type="button"
                  variant="ghost"
                  enableRipple={false}
                  disabled={
                    selectedOption !== null ||
                    !isGameStarted ||
                    !isOpponentOnline
                  }
                  onClick={() => handleSelectOption(index, timeLeft)}
                  className={`w-full h-auto justify-between p-3.5 rounded-xl text-xs sm:text-sm text-left transition-all duration-150 disabled:opacity-100 focus-visible:ring-0 ${optionClass}`}
                >
                  <span className="font-semibold">{option}</span>
                  <span className="text-[10px] font-mono opacity-60">
                    #{index + 1}
                  </span>
                </Button>
              );
            })}
          </div>
        </>
      )}
    </GameStage>
  );
}
