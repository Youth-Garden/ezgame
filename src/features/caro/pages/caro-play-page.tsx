"use client";

import { useCallback, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { CaroBoard } from "../components/caro-board";
import { CaroScoreboard } from "../components/caro-scoreboard";
import {
  CaroPlayer,
  CaroRealtimeEventType,
  type CaroRealtimeEvent,
} from "../types";
import { GameStage } from "@/shared/components/game-stage";

import { GameActionBar } from "@/shared/components/game-action-bar";

import {
  GameWinner,
  GameType,
  PlayerRole,
  RealtimeEventType,
} from "@/shared/types";
import { useCaroGame } from "../hooks/use-caro-game";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { DEFAULT_CARO_CONFIG } from "../config/caro-config";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";

export function CaroPlayPage() {
  const t = useTranslations("game");
  const tGames = useTranslations("games");

  // Encapsulated shared room realtime, presence, profiles, and portal dialogs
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
    gameTitle: tGames("caro.title"),
    gameType: GameType.CARO,
    defaultRoomCode: DEFAULT_CARO_CONFIG.defaultRoomCode,
    onResetGame: () => resetGame(CaroPlayer.X),
    onEventReceived: (event: CaroRealtimeEvent) => handleRealtimeEvent(event),
    onSurrenderConfirmed: async () => {
      const winner: GameWinner =
        myRole === PlayerRole.HOST ? GameWinner.GUEST : GameWinner.HOST;
      setGameState((prev) => ({ ...prev, winner }));
      showResultDialog(winner);
      await sendEvent({
        type: RealtimeEventType.PLAYER_SURRENDER,
        payload: { player: myRole },
      });
    },
  });

  // Custom Caro game hook encapsulating move state, win calculation, and sounds
  const { gameState, setGameState, resetGame, applyMove, handleCellClick } =
    useCaroGame({
      myRole,
      sendEvent: async (e) => sendEventRef.current(e),
      onShowResultDialog: (winner) => showResultDialog(winner),
      onDismissResultDialog: dismissResultDialog,
    });

  const latestGameStateRef = useRef(gameState);
  latestGameStateRef.current = gameState;

  // Handle incoming broadcast events from peer
  const handleRealtimeEvent = useCallback(
    (event: CaroRealtimeEvent) => {
      switch (event.type) {
        case RealtimeEventType.REQUEST_ROOM_SYNC: {
          const current = latestGameStateRef.current;
          if (current.moveCount > 0) {
            sendEventRef.current({
              type: CaroRealtimeEventType.RESPONSE_CARO_SYNC,
              payload: {
                board: current.board,
                currentTurn: current.currentTurn,
                lastMove: current.lastMove,
                winner: current.winner,
                winningLine: current.winningLine,
                moveCount: current.moveCount,
                timestamp: Date.now(),
              },
            });
          }
          break;
        }

        case CaroRealtimeEventType.RESPONSE_CARO_SYNC: {
          const {
            board,
            currentTurn,
            lastMove,
            winner,
            winningLine,
            moveCount,
          } = event.payload;
          setGameState({
            board: board as CaroPlayer[][],
            currentTurn: currentTurn as CaroPlayer,
            lastMove,
            winner: winner as GameWinner | null,
            winningLine,
            moveCount,
          });
          break;
        }

        case CaroRealtimeEventType.GAME_MOVE: {
          const { row, col, player } = event.payload;
          const caroPlayer =
            player === PlayerRole.HOST ? CaroPlayer.X : CaroPlayer.O;
          applyMove(row, col, caroPlayer);
          break;
        }

        case RealtimeEventType.GAME_TIMEOUT_PASS_TURN: {
          const nextCaroTurn =
            event.payload.nextTurn === PlayerRole.HOST
              ? CaroPlayer.X
              : CaroPlayer.O;
          setGameState((prev) => ({
            ...prev,
            currentTurn: nextCaroTurn,
          }));
          break;
        }

        case RealtimeEventType.GAME_TIMEOUT_DEFEAT: {
          const winner = event.payload.winner;
          setGameState((prev) => ({ ...prev, winner }));
          showResultDialog(winner);
          break;
        }

        case RealtimeEventType.PLAYER_SURRENDER: {
          const winner =
            event.payload.player === PlayerRole.HOST
              ? GameWinner.GUEST
              : GameWinner.HOST;
          setGameState((prev) => ({ ...prev, winner }));
          showResultDialog(winner);
          break;
        }

        default:
          break;
      }
    },
    [applyMove, setGameState, showResultDialog],
  );

  // Turn permission calculation
  const isMeX = myRole !== PlayerRole.GUEST;
  const myTurnRole = isMeX ? CaroPlayer.X : CaroPlayer.O;
  const isMyTurn = gameState.currentTurn === myTurnRole;

  const canClick =
    isMyTurn &&
    isOpponentOnline &&
    !gameState.winner &&
    (myRole as PlayerRole) !== PlayerRole.SPECTATOR;

  // Turn Countdown Timer
  const {
    timeLeft,
    timeFraction,
    isWarning: isTimerWarning,
  } = useTurnTimer({
    currentTurn: gameState.currentTurn,
    isGameActive: isOpponentOnline && !gameState.winner,
    timeLimitSeconds: DEFAULT_CARO_CONFIG.turnTimeLimitSeconds,
    warningThresholdSeconds: DEFAULT_CARO_CONFIG.warningThresholdSeconds,
    onTimeOut: () => {
      // Turn timeout: switch turn to opponent without losing
      if (isMyTurn && !gameState.winner && isOpponentOnline) {
        const nextTurn =
          myRole === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;
        const nextCaroTurn =
          nextTurn === PlayerRole.HOST ? CaroPlayer.X : CaroPlayer.O;
        setGameState((prev) => ({
          ...prev,
          currentTurn: nextCaroTurn,
        }));
        sendEvent({
          type: RealtimeEventType.GAME_TIMEOUT_PASS_TURN,
          payload: {
            player: myRole,
            nextTurn,
            timestamp: Date.now(),
          },
        }).catch(() => {});
      }
    },
  });

  return (
    <GameStage
      gameType={GameType.CARO}
      gameTitle={tGames("caro.title")}
      roomCode={roomCode}
      isOpponentOnline={isOpponentOnline}
      isGameActive={!gameState.winner && isOpponentOnline}
      onSurrender={promptSurrender}
      hud={
        <>
          <GameActionBar
            canSurrender={Boolean(isOpponentOnline && !gameState.winner)}
            onSurrender={promptSurrender}
            maxWidthClass="w-full"
            className="hidden sm:flex mb-2"
          />
          <CaroScoreboard
            currentTurn={gameState.currentTurn}
            myRole={myRole}
            winner={
              gameState.winner
                ? gameState.winner === GameWinner.HOST
                  ? CaroPlayer.X
                  : CaroPlayer.O
                : null
            }
            myProfile={myProfile}
            opponentProfile={opponentProfile}
            isOpponentOnline={isOpponentOnline}
            timeLeft={timeLeft}
            timeFraction={timeFraction}
            isTimerWarning={isTimerWarning}
          />
        </>
      }
    >
      <CaroBoard
        board={gameState.board}
        lastMove={gameState.lastMove}
        winningLine={gameState.winningLine}
        canClick={canClick}
        myRole={myRole}
        currentTurn={gameState.currentTurn}
        onCellClick={handleCellClick}
      />
    </GameStage>
  );
}
