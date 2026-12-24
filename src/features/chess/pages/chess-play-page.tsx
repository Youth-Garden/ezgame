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
import { ChessRealtimeEventType, type ChessRealtimeEvent } from "../types";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";
import { DEFAULT_CHESS_CONFIG } from "../config/chess-config";
import { useChessGame } from "../hooks/use-chess-game";
import { ChessBoard } from "../components/chess-board";
import { ChessScoreboard } from "../components/chess-scoreboard";

export function ChessPlayPage() {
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
  } = useGameRoom({
    gameTitle: tGames("chess.title"),
    gameType: GameType.CHESS,
    defaultRoomCode: DEFAULT_CHESS_CONFIG.defaultRoomCode,
    onEventReceived: (event: ChessRealtimeEvent) => handleRealtimeEvent(event),
    onResetGame: () => {
      resetGame(PlayerRole.HOST);
      resetTimer();
    },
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
    winner,
    setGameWinner,
    myColor,
    isMyTurn,
    selectedSquare,
    validTargetSquares,
    lastMove,
    isInCheckColor,
    isCheckSquare,
    capturedWhite,
    capturedBlack,
    handleSquareClick,
    executeMove,
    resetGame,
    passTurnTimeout,
    chess,
  } = useChessGame({
    myRole,
    sendEvent: async (e) => sendEventRef.current(e),
    onShowResultDialog: (win) => showResultDialog(win),
    onDismissResultDialog: dismissResultDialog,
  });

  const latestStateRef = useRef({
    currentTurn,
    winner,
    fen: chess.fen(),
    lastMove,
  });
  latestStateRef.current = { currentTurn, winner, fen: chess.fen(), lastMove };

  // Turn timer hook (matches Caro pattern)
  const { timeLeft, timeFraction, isWarning, resetTimer } = useTurnTimer({
    currentTurn,
    isGameActive: isOpponentOnline && !winner,
    timeLimitSeconds: DEFAULT_CHESS_CONFIG.turnTimeLimitSeconds,
    onTimeOut: async () => {
      if (DEFAULT_CHESS_CONFIG.timeoutDefeat && currentTurn === myRole) {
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
        passTurnTimeout(currentTurn);
      }
    },
  });

  // Handle incoming realtime network events
  const handleRealtimeEvent = useCallback(
    (event: ChessRealtimeEvent) => {
      switch (event.type) {
        case ChessRealtimeEventType.CHESS_MOVE: {
          executeMove(
            {
              from: event.payload.from,
              to: event.payload.to,
              promotion: event.payload.promotion,
            },
            false,
          );
          resetTimer();
          break;
        }

        case RealtimeEventType.REQUEST_ROOM_SYNC: {
          if (event.payload.from !== myRole) {
            sendEvent({
              type: ChessRealtimeEventType.RESPONSE_CHESS_SYNC,
              payload: {
                fen: chess.fen(),
                currentTurn: latestStateRef.current.currentTurn,
                winner: latestStateRef.current.winner,
                lastMove: latestStateRef.current.lastMove,
                timestamp: Date.now(),
              },
            });
          }
          break;
        }

        case ChessRealtimeEventType.RESPONSE_CHESS_SYNC: {
          if (event.payload.fen) {
            chess.load(event.payload.fen);
            if (event.payload.winner) setGameWinner(event.payload.winner);
            resetTimer();
          }
          break;
        }

        case RealtimeEventType.PLAYER_SURRENDER: {
          const gameWinner =
            event.payload.player === PlayerRole.HOST
              ? GameWinner.GUEST
              : GameWinner.HOST;
          setGameWinner(gameWinner);
          showResultDialog(gameWinner);
          break;
        }

        case RealtimeEventType.GAME_TIMEOUT_PASS_TURN: {
          passTurnTimeout(event.payload.player);
          resetTimer();
          break;
        }

        case RealtimeEventType.GAME_TIMEOUT_DEFEAT: {
          const payload = event.payload as {
            loser: PlayerRole;
            winner: GameWinner;
          };
          setGameWinner(payload.winner);
          showResultDialog(payload.winner);
          break;
        }

        default:
          break;
      }
    },
    [
      executeMove,
      resetTimer,
      myRole,
      sendEvent,
      chess,
      setGameWinner,
      showResultDialog,
      passTurnTimeout,
    ],
  );

  return (
    <GameStage
      gameType={GameType.CHESS}
      gameTitle={tGames("chess.title")}
      roomCode={roomCode}
      isOpponentOnline={isOpponentOnline}
      isGameActive={!winner && isOpponentOnline}
      onSurrender={promptSurrender}
      hud={
        <>
          <GameActionBar
            canSurrender={Boolean(isOpponentOnline && !winner)}
            onSurrender={promptSurrender}
            maxWidthClass="w-full"
            className="hidden sm:flex mb-2"
          />

          <ChessScoreboard
            myRole={myRole}
            myProfile={myProfile}
            opponentProfile={opponentProfile}
            currentTurn={currentTurn}
            isOpponentOnline={isOpponentOnline}
            timeLeft={timeLeft}
            timeFraction={timeFraction}
            isTimerWarning={isWarning}
            winner={winner}
            isInCheckColor={isInCheckColor}
            capturedWhite={capturedWhite}
            capturedBlack={capturedBlack}
          />
        </>
      }
    >
      <ChessBoard
        board={board}
        myColor={myColor}
        selectedSquare={selectedSquare}
        validTargetSquares={validTargetSquares}
        lastMove={lastMove}
        isCheckSquare={isCheckSquare}
        onSquareClick={handleSquareClick}
        disabled={!isOpponentOnline || !isMyTurn || !!winner}
      />
    </GameStage>
  );
}
