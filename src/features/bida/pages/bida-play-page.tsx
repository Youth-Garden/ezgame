"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import { RoomHeader } from "@/shared/components/room-header";
import { Button } from "@/shared/components/ui/button";
import { Icons } from "@/shared/icons";
import { GameBoard } from "@/shared/components/game-board";
import { GameActionBar } from "@/shared/components/game-action-bar";
import { GameType, PlayerRole, RealtimeEventType, GameWinner, type RealtimeEvent } from "@/shared/types/room";
import { BidaTable } from "../components/bida-table";
import { BidaScoreboard } from "../components/bida-scoreboard";
import { useBidaGame } from "../hooks/use-bida-game";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { DEFAULT_BIDA_CONFIG } from "../config/bida-config";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";
import { PageTransition } from "@/shared/components/page-transition";
import { BidaTurnState, type BidaBall } from "../types";

export function BidaPlayPage() {
  const t = useTranslations("game");
  const tGames = useTranslations("games");
  const [isVertical, setIsVertical] = useState(false);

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
    isGameStarted,
    isHost,
    startGame,
  } = useGameRoom({
    gameTitle: tGames("bida.title"),
    gameType: GameType.BIDA,
    defaultRoomCode: DEFAULT_BIDA_CONFIG.defaultRoomCode,
    onEventReceived: (event: RealtimeEvent) => handleRealtimeEvent(event),
    onSurrenderConfirmed: async () => {
      const winner: GameWinner =
        myRole === PlayerRole.X ? GameWinner.O : GameWinner.X;
      showResultDialog(
        winner,
        false,
        false,
        () => handleRequestRematchRef.current(),
        () => handleAcceptRematchRef.current()
      );
      await sendEvent({
        type: RealtimeEventType.PLAYER_SURRENDER,
        payload: { player: myRole },
      });
    },
  });

  // Custom Game Hook encapsulating Matter.js physics, turns, and authoritative sync
  const {
    balls,
    currentTurn,
    turnState,
    lastFoul,
    assignedGroups,
    isBreakShot,
    resetGame,
    applyShot,
    applyAuthoritativeSync,
    fireShot,
    passTurnTimeout,
    placeCueBall,
  } = useBidaGame({
    myRole,
    sendEvent: async (e) => sendEventRef.current(e),
    onShowResultDialog: (winner) =>
      showResultDialog(
        winner,
        false,
        false,
        () => handleRequestRematchRef.current(),
        () => handleAcceptRematchRef.current()
      ),
    onDismissResultDialog: dismissResultDialog,
  });

  const latestGameStateRef = useRef({
    isBreakShot,
    balls,
    currentTurn,
    assignedGroups,
    lastFoul,
  });
  latestGameStateRef.current = {
    isBreakShot,
    balls,
    currentTurn,
    assignedGroups,
    lastFoul,
  };

  const handleRequestRematchRef = useRef<() => void>(() => {});
  const handleAcceptRematchRef = useRef<() => void>(() => {});

  const handleRequestRematch = useCallback(async () => {
    showResultDialog(
      null,
      true, // isRequestedByMe
      false, // isRequestedByOpponent
      () => handleRequestRematchRef.current(),
      () => handleAcceptRematchRef.current()
    );
    await sendEventRef.current({
      type: RealtimeEventType.REMATCH_REQUEST,
      payload: { from: myRole },
    });
  }, [myRole, showResultDialog]);

  const handleAcceptRematch = useCallback(async () => {
    resetGame(PlayerRole.X);
    await sendEventRef.current({
      type: RealtimeEventType.REMATCH_ACCEPT,
      payload: { acceptedBy: myRole },
    });
  }, [resetGame, myRole]);

  useEffect(() => {
    handleRequestRematchRef.current = handleRequestRematch;
    handleAcceptRematchRef.current = handleAcceptRematch;
  }, [handleRequestRematch, handleAcceptRematch]);

  // Handle incoming Supabase realtime events
  const handleRealtimeEvent = useCallback(
    (event: RealtimeEvent) => {
      const {
        isBreakShot: currentIsBreak,
        balls: currentBalls,
        currentTurn: activeTurn,
        assignedGroups: currentGroups,
        lastFoul: currentFoul,
      } = latestGameStateRef.current;

      if (event.type === RealtimeEventType.REQUEST_ROOM_SYNC) {
        // Opponent joined or refreshed (F5): broadcast current authoritative bida state back to them
        if (!currentIsBreak || currentBalls.some((b: BidaBall) => b.isPocketed)) {
          sendEventRef.current({
            type: RealtimeEventType.RESPONSE_BIDA_SYNC,
            payload: {
              balls: currentBalls.map((b: BidaBall) => ({
                id: b.id,
                x: b.x,
                y: b.y,
                number: b.id,
                type: b.type,
                color: b.color,
                isPocketed: b.isPocketed,
              })),
              currentTurn: activeTurn,
              assignedGroups: currentGroups,
              winner: null,
              foulMessage: currentFoul,
              timestamp: Date.now(),
            },
          }).catch((err) => console.error("Failed to respond to bida sync request:", err));
        }
      } else if (
        event.type === RealtimeEventType.BIDA_STATE_SYNC ||
        event.type === RealtimeEventType.RESPONSE_BIDA_SYNC
      ) {
        applyAuthoritativeSync({
          balls: event.payload.balls as BidaBall[],
          currentTurn: event.payload.currentTurn,
          assignedGroups: event.payload.assignedGroups,
          winner: event.payload.winner,
          foulMessage: event.payload.foulMessage,
          isBallInHand: event.payload.isBallInHand,
        });
      } else if (event.type === RealtimeEventType.BIDA_SHOT) {
        if (event.payload.player !== myRole) {
          applyShot(
            event.payload.player,
            event.payload.cueAngle,
            event.payload.power,
            event.payload.cueBallX,
            event.payload.cueBallY,
            event.payload.englishX ?? 0,
            event.payload.englishY ?? 0
          );
        }
      } else if (event.type === RealtimeEventType.GAME_RESET) {
        resetGame(event.payload.startingPlayer);
      } else if (event.type === RealtimeEventType.REMATCH_REQUEST) {
        showResultDialog(
          null,
          false, // isRequestedByMe
          true,  // isRequestedByOpponent
          () => handleRequestRematchRef.current(),
          () => handleAcceptRematchRef.current()
        );
      } else if (event.type === RealtimeEventType.REMATCH_ACCEPT) {
        resetGame(event.payload.acceptedBy === PlayerRole.X ? PlayerRole.O : PlayerRole.X);
      } else if (event.type === RealtimeEventType.GAME_TIMEOUT_PASS_TURN) {
        passTurnTimeout(event.payload.nextTurn);
      } else if (event.type === RealtimeEventType.PLAYER_SURRENDER) {
        const winner =
          event.payload.player === PlayerRole.X ? GameWinner.O : GameWinner.X;
        showResultDialog(
          winner,
          false,
          false,
          () => handleRequestRematchRef.current(),
          () => handleAcceptRematchRef.current()
        );
      }
    },
    [
      myRole,
      applyShot,
      applyAuthoritativeSync,
      resetGame,
      showResultDialog,
      sendEventRef,
    ]
  );

  // Turn Countdown Timer
  const isMyTurn = currentTurn === myRole;
  const isGameActive =
    isOpponentOnline &&
    isGameStarted &&
    (turnState === BidaTurnState.AIMING || turnState === BidaTurnState.BALL_IN_HAND);

  const { timeLeft, timeFraction, isWarning: isTimerWarning } = useTurnTimer({
    currentTurn,
    isGameActive,
    timeLimitSeconds: DEFAULT_BIDA_CONFIG.turnTimeLimitSeconds,
    warningThresholdSeconds: DEFAULT_BIDA_CONFIG.warningThresholdSeconds,
    onTimeOut: () => {
      // Turn timeout: switch turn to opponent without losing
      if (isMyTurn && isGameActive) {
        const nextTurn = myRole === PlayerRole.X ? PlayerRole.O : PlayerRole.X;
        passTurnTimeout(nextTurn);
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
    <PageTransition variant="scale" className="min-h-screen bg-background text-foreground flex flex-col font-game">
      {/* Header with players and room code */}
      <RoomHeader
        roomCode={roomCode}
        gameTitle={tGames("bida.title")}
        gameType={GameType.BIDA}
        isOpponentOnline={isOpponentOnline}
        isGameActive={isOpponentOnline}
        onSurrender={promptSurrender}
      />

      {/* Main Play Area */}
      <main className="flex-1 flex flex-col items-center justify-start p-2 sm:p-3 max-w-[1440px] mx-auto w-full gap-2.5 sm:gap-3">
        {/* Game Tools & Quick Actions - Reserved height container (h-8) */}
        <GameActionBar
          canSurrender={Boolean(isOpponentOnline)}
          onSurrender={promptSurrender}
          maxWidthClass="max-w-[1360px]"
          leftContent={
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsVertical((prev) => !prev)}
              className="text-xs gap-1.5"
              title="Toggle table orientation (horizontal / vertical)"
            >
              <Icons name="arrow-up-right" size={14} />
              <span>{isVertical ? t("horizontalView") : t("verticalView")}</span>
            </Button>
          }
        />

        {/* Live Scoreboard */}
        <div className="w-full max-w-[1360px]">
          <BidaScoreboard
            currentTurn={currentTurn}
            myRole={myRole}
            balls={balls}
            lastFoul={lastFoul}
            assignedGroups={assignedGroups}
            myProfile={myProfile}
            opponentProfile={opponentProfile}
            isOpponentOnline={isOpponentOnline}
            timeLeft={timeLeft}
            timeFraction={timeFraction}
            isTimerWarning={isTimerWarning}
            isGameStarted={isGameStarted}
            isHost={isHost}
            onStartGame={startGame}
          />
        </div>

        {/* Polymorphic Strategy Board Container */}
        <GameBoard gameType={GameType.BIDA}>
          <BidaTable
            balls={balls}
            isMyTurn={currentTurn === myRole}
            turnState={turnState}
            currentRole={myRole}
            myGroup={(myRole === PlayerRole.X || myRole === PlayerRole.O) ? assignedGroups[myRole] : null}
            isVertical={isVertical}
            isOpponentOnline={isOpponentOnline}
            onFireShot={fireShot}
            onPlaceCueBall={(x, y) => {
              placeCueBall(x, y);
              sendEvent({
                type: RealtimeEventType.BIDA_STATE_SYNC,
                payload: {
                  balls: balls.map((b) => (b.id === 0 ? { ...b, x, y, isPocketed: false } : b)),
                  currentTurn,
                  assignedGroups,
                  winner: null,
                  foulMessage: null,
                  timestamp: Date.now(),
                },
              }).catch(() => {});
            }}
          />
        </GameBoard>
      </main>
    </PageTransition>
  );
}
