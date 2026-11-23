"use client";

import { useTranslations } from "next-intl";
import { RoomHeader } from "@/shared/components/room-header";
import { GameBoard } from "@/shared/components/game-board";
import { GameActionBar } from "@/shared/components/game-action-bar";
import { GameType, PlayerRole, RealtimeEventType, GameWinner, type RealtimeEvent } from "@/shared/types/room";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";
import { PageTransition } from "@/shared/components/page-transition";
import { DEFAULT_VOCAB_BLITZ_CONFIG } from "../config/vocab-blitz-config";
import { useVocabBlitzGame } from "../hooks/use-vocab-blitz-game";
import { VocabBlitzScoreboard } from "../components/vocab-blitz-scoreboard";

export function VocabBlitzPlayPage() {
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
    gameTitle: tGames("vocabBlitz.title"),
    gameType: GameType.VOCAB_BLITZ,
    defaultRoomCode: DEFAULT_VOCAB_BLITZ_CONFIG.defaultRoomCode,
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
    <PageTransition variant="scale" className="min-h-screen bg-background text-foreground flex flex-col font-game select-none">
      <RoomHeader
        roomCode={roomCode}
        gameTitle={tGames("vocabBlitz.title")}
        gameType={GameType.VOCAB_BLITZ}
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
              <VocabBlitzScoreboard
                currentTurn={PlayerRole.X}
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
            </div>

            <GameBoard gameType={GameType.VOCAB_BLITZ} className="gap-3.5">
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
                <p className="text-xs sm:text-sm text-foreground/90 font-medium mt-1 leading-relaxed max-w-sm">
                  {currentQuestion.prompt}
                </p>
              </div>

              {/* 4 Answer Options */}
              <div className="w-full grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {currentQuestion.options.map((option, index) => {
                  const isSelected = selectedOption === index;
                  const isCorrect = currentQuestion.correctIndex === index;

                  // Solid high-contrast colors without borders or opacity haziness
                  let optionClass = "bg-secondary text-foreground hover:bg-secondary/70";
                  if (isAnswerRevealed) {
                    if (isCorrect) {
                      optionClass = "bg-emerald-600 text-white font-bold shadow-xs";
                    } else if (isSelected && !isCorrect) {
                      optionClass = "bg-rose-600 text-white font-bold shadow-xs";
                    }
                  } else if (isSelected) {
                    optionClass = "bg-primary text-primary-foreground font-bold shadow-xs";
                  }

                  return (
                    <button
                      key={`opt-${index}`}
                      type="button"
                      disabled={selectedOption !== null || !isGameStarted || !isOpponentOnline}
                      onClick={() => handleSelectOption(index, timeLeft)}
                      className={`w-full p-3.5 rounded-xl border-none text-xs sm:text-sm text-left transition-all duration-150 flex items-center justify-between cursor-pointer ${optionClass}`}
                    >
                      <span className="font-semibold">{option}</span>
                      <span className="text-[10px] font-mono opacity-60">
                        #{index + 1}
                      </span>
                    </button>
                  );
                })}
              </div>
            </GameBoard>
          </div>
        </main>
      </PageTransition>
    );
  }
