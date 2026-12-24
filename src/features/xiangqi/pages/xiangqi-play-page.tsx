"use client";

import { useCallback, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { GameStage } from "@/shared/components/game-stage";
import { GameActionBar } from "@/shared/components/game-action-bar";
import {
  GameType,
  GameWinner,
  PlayerRole,
  RealtimeEventType,
} from "@/shared/types/room";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";
import { DEFAULT_XIANGQI_CONFIG } from "../config/xiangqi-config";
import { useXiangqiGame } from "../hooks/use-xiangqi-game";
import { XiangqiBoard } from "../components/xiangqi-board";
import { XiangqiScoreboard } from "../components/xiangqi-scoreboard";
import {
  XiangqiColor,
  XiangqiMove,
  XiangqiRealtimeEventType,
  type XiangqiRealtimeEvent,
} from "../types";

export function XiangqiPlayPage() {
  const t = useTranslations("game");
  const tGames = useTranslations("games");

  // Shared room realtime, presence, profiles, and portal dialogs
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
    sendEventRef,
    showResultDialog,
    dismissResultDialog,
    promptSurrender,
    isGameStarted,
    isHost,
    startGame,
  } = useGameRoom({
    gameTitle: tGames("xiangqi.title"),
    gameType: GameType.XIANGQI,
    defaultRoomCode: DEFAULT_XIANGQI_CONFIG.defaultRoomCode,
    onResetGame: () => resetGame(),
    onEventReceived: (event: XiangqiRealtimeEvent) =>
      handleRealtimeEvent(event),
    onSurrenderConfirmed: async () => {
      const gameWinner: GameWinner =
        myRole === PlayerRole.HOST ? GameWinner.GUEST : GameWinner.HOST;
      setGameWinner(gameWinner);
      showResultDialog(gameWinner);
      await sendEvent({
        type: RealtimeEventType.PLAYER_SURRENDER,
        payload: { player: myRole },
      });
    },
  });

  const {
    board,
    currentTurn,
    selectedPos,
    validMoves,
    lastMove,
    capturedByRed,
    capturedByBlack,
    winner,
    setGameWinner,
    myColor,
    isInCheckColor,
    handleSelectPosition,
    executeMove,
    resetGame,
    passTurnTimeout,
  } = useXiangqiGame({
    myRole,
    sendEvent: async (e) => sendEventRef.current(e),
    onShowResultDialog: (win) => showResultDialog(win),
    onDismissResultDialog: dismissResultDialog,
  });

  const handleRealtimeEvent = useCallback(
    (event: XiangqiRealtimeEvent) => {
      if (event.type === XiangqiRealtimeEventType.GAME_MOVE) {
        const payload = event.payload;
        if (
          payload &&
          typeof payload.fromRow === "number" &&
          typeof payload.fromCol === "number"
        ) {
          const fromPos = { row: payload.fromRow, col: payload.fromCol };
          const toPos = { row: payload.row, col: payload.col };
          const movingPiece = board[fromPos.row][fromPos.col];
          const capturedPiece = board[toPos.row][toPos.col];

          if (movingPiece) {
            executeMove({
              from: fromPos,
              to: toPos,
              piece: movingPiece,
              captured: capturedPiece,
            });
          }
        }
      } else if (event.type === RealtimeEventType.GAME_RESET) {
        resetGame();
      } else if (event.type === RealtimeEventType.PLAYER_SURRENDER) {
        const surrenderingPlayer = (event.payload as { player: PlayerRole })
          ?.player;
        const gameWinner: GameWinner =
          surrenderingPlayer === PlayerRole.HOST
            ? GameWinner.GUEST
            : GameWinner.HOST;
        setGameWinner(gameWinner);
        showResultDialog(gameWinner);
      } else if (event.type === RealtimeEventType.GAME_TIMEOUT_PASS_TURN) {
        passTurnTimeout();
      } else if (event.type === RealtimeEventType.GAME_TIMEOUT_DEFEAT) {
        const payload = event.payload as {
          loser: PlayerRole;
          winner: GameWinner;
        };
        setGameWinner(payload.winner);
        showResultDialog(payload.winner);
      }
    },
    [
      board,
      executeMove,
      passTurnTimeout,
      resetGame,
      setGameWinner,
      showResultDialog,
    ],
  );

  const isMyTurn = myColor !== null && currentTurn === myColor;
  const canInteract = isMyTurn && isOpponentOnline && isGameStarted && !winner;

  // Turn Timer
  const { timeLeft, timeFraction, isWarning } = useTurnTimer({
    currentTurn,
    isGameActive: isOpponentOnline && isGameStarted && !winner,
    timeLimitSeconds: DEFAULT_XIANGQI_CONFIG.turnTimeLimitSeconds,
    onTimeOut: async () => {
      if (isMyTurn) {
        if (DEFAULT_XIANGQI_CONFIG.timeoutDefeat) {
          const gameWinner: GameWinner =
            myRole === PlayerRole.HOST ? GameWinner.GUEST : GameWinner.HOST;
          setGameWinner(gameWinner);
          showResultDialog(gameWinner);
          await sendEvent({
            type: RealtimeEventType.GAME_TIMEOUT_DEFEAT,
            payload: {
              loser: myRole,
              winner: gameWinner,
              timestamp: Date.now(),
            },
          });
        } else {
          passTurnTimeout();
          const nextRole =
            myRole === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;
          await sendEvent({
            type: RealtimeEventType.GAME_TIMEOUT_PASS_TURN,
            payload: {
              player: myRole,
              nextTurn: nextRole,
              timestamp: Date.now(),
            },
          });
        }
      }
    },
  });

  return (
    <GameStage
      gameType={GameType.XIANGQI}
      gameTitle={tGames("xiangqi.title")}
      roomCode={roomCode}
      isOpponentOnline={isOpponentOnline}
      isGameActive={isOpponentOnline && !winner}
      onSurrender={promptSurrender}
      mainClassName="max-w-[1440px] mx-auto"
      hud={
        <>
          <GameActionBar
            canSurrender={Boolean(isOpponentOnline && !winner)}
            onSurrender={promptSurrender}
            maxWidthClass="w-full"
            className="hidden sm:flex mb-2"
          />
          <XiangqiScoreboard
            currentTurn={currentTurn}
            myRole={myRole}
            myColor={myColor}
            winner={winner}
            myProfile={myProfile}
            opponentProfile={opponentProfile}
            isOpponentOnline={isOpponentOnline}
            timeLeft={timeLeft}
            timeFraction={timeFraction}
            isTimerWarning={isWarning}
            isInCheckColor={isInCheckColor}
            capturedByRed={capturedByRed}
            capturedByBlack={capturedByBlack}
            isGameStarted={isGameStarted}
            isHost={isHost}
            onStartGame={startGame}
          />
        </>
      }
    >
      <XiangqiBoard
        board={board}
        selectedPos={selectedPos}
        validMoves={validMoves}
        lastMove={lastMove}
        myColor={myColor}
        isInCheckColor={isInCheckColor}
        canInteract={canInteract}
        onSelectPosition={handleSelectPosition}
      />
    </GameStage>
  );
}
