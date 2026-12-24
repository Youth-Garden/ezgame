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
import { DEFAULT_ANIMAL_CHESS_CONFIG } from "../config/animal-chess-config";
import { useAnimalChessGame } from "../hooks/use-animal-chess-game";
import { AnimalChessBoard } from "../components/animal-chess-board";
import { AnimalChessScoreboard } from "../components/animal-chess-scoreboard";
import {
  AnimalChessRealtimeEventType,
  type AnimalBoardState,
  type AnimalChessRealtimeEvent,
} from "../types";

export function AnimalChessPlayPage() {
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
    gameTitle: tGames("animalChess.title"),
    gameType: GameType.ANIMAL_CHESS,
    defaultRoomCode: DEFAULT_ANIMAL_CHESS_CONFIG.defaultRoomCode,
    onEventReceived: (event: AnimalChessRealtimeEvent) =>
      handleRealtimeEvent(event),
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
    setBoard,
    currentTurn,
    winner,
    setGameWinner,
    myColor,
    isMyTurn,
    selectedPos,
    validMoves,
    lastMove,
    capturedByBlue,
    capturedByRed,
    handleCellClick,
    executeMove,
    resetGame,
    passTurnTimeout,
  } = useAnimalChessGame({
    myRole,
    sendEvent: async (e) => sendEventRef.current(e),
    onShowResultDialog: (win) => showResultDialog(win),
    onDismissResultDialog: dismissResultDialog,
  });

  const latestStateRef = useRef({ board, currentTurn, winner, lastMove });
  latestStateRef.current = { board, currentTurn, winner, lastMove };

  // Turn timer hook (matches Caro and Chess pattern)
  const { timeLeft, timeFraction, isWarning, resetTimer } = useTurnTimer({
    currentTurn,
    isGameActive: isOpponentOnline && !winner,
    timeLimitSeconds: DEFAULT_ANIMAL_CHESS_CONFIG.turnTimeLimitSeconds,
    onTimeOut: async () => {
      if (DEFAULT_ANIMAL_CHESS_CONFIG.timeoutDefeat && currentTurn === myRole) {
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
    (event: AnimalChessRealtimeEvent) => {
      switch (event.type) {
        case AnimalChessRealtimeEventType.ANIMAL_CHESS_MOVE: {
          executeMove(
            { row: event.payload.fromRow, col: event.payload.fromCol },
            { row: event.payload.toRow, col: event.payload.toCol },
            false,
          );
          resetTimer();
          break;
        }

        case RealtimeEventType.REQUEST_ROOM_SYNC: {
          if (event.payload.from !== myRole) {
            const current = latestStateRef.current;
            sendEvent({
              type: AnimalChessRealtimeEventType.RESPONSE_ANIMAL_CHESS_SYNC,
              payload: {
                board: current.board.map((row) =>
                  row.map((cell) =>
                    cell ? { type: cell.type, color: cell.color } : null,
                  ),
                ),
                currentTurn: current.currentTurn,
                winner: current.winner,
                lastMove: current.lastMove
                  ? {
                      from: [
                        current.lastMove.from.row,
                        current.lastMove.from.col,
                      ],
                      to: [current.lastMove.to.row, current.lastMove.to.col],
                    }
                  : null,
                timestamp: Date.now(),
              },
            });
          }
          break;
        }

        case AnimalChessRealtimeEventType.RESPONSE_ANIMAL_CHESS_SYNC: {
          if (event.payload.board) {
            setBoard(event.payload.board as unknown as AnimalBoardState);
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
      setBoard,
      setGameWinner,
      showResultDialog,
      passTurnTimeout,
    ],
  );

  return (
    <GameStage
      gameType={GameType.ANIMAL_CHESS}
      gameTitle={tGames("animalChess.title")}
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

          <AnimalChessScoreboard
            myRole={myRole}
            myProfile={myProfile}
            opponentProfile={opponentProfile}
            currentTurn={currentTurn}
            isOpponentOnline={isOpponentOnline}
            timeLeft={timeLeft}
            timeFraction={timeFraction}
            isTimerWarning={isWarning}
            winner={winner}
            capturedByBlue={capturedByBlue}
            capturedByRed={capturedByRed}
          />
        </>
      }
    >
      <AnimalChessBoard
        board={board}
        myColor={myColor}
        selectedPos={selectedPos}
        validMoves={validMoves}
        lastMove={lastMove}
        onCellClick={handleCellClick}
        disabled={!isOpponentOnline || !isMyTurn || !!winner}
      />
    </GameStage>
  );
}
