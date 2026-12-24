"use client";

import { useRef } from "react";
import { useTranslations } from "next-intl";
import { RoomHeader } from "@/shared/components/room-header";
import { Button } from "@/shared/components/ui/button";
import { Icons } from "@/shared/icons";
import { GameBoard } from "@/shared/components/game-board";
import { GameActionBar } from "@/shared/components/game-action-bar";
import {
  GameType,
  PlayerRole,
  RealtimeEventType,
  GameWinner,
} from "@/shared/types/room";
import { BidaTable2D } from "../components/bida-table-2d";
import { BidaScoreboard } from "../components/bida-scoreboard";
import { useBidaGame } from "../hooks/use-bida-game";
import { useBidaTableOrientation } from "../hooks/use-bida-table-orientation";
import { useBidaRealtimeSync } from "../hooks/use-bida-realtime-sync";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { DEFAULT_BIDA_CONFIG } from "../config/bida-config";
import { useTurnTimer } from "@/shared/hooks/use-turn-timer";
import { PageTransition } from "@/shared/components/page-transition";
import {
  BidaTurnState,
  BidaRealtimeEventType,
  type BidaRealtimeEvent,
} from "../types";

export function BidaPlayPage() {
  const t = useTranslations("game");
  const tGames = useTranslations("games");
  const { isVertical, isPortraitPhone, toggleOrientation } =
    useBidaTableOrientation();

  const realtimeHandlerRef = useRef<(event: BidaRealtimeEvent) => void>(
    () => {},
  );
  const rematchHandlersRef = useRef<{
    onRequest: () => void;
    onAccept: () => void;
  }>({ onRequest: () => {}, onAccept: () => {} });

  const {
    roomCode,
    myRole,
    myProfile,
    isOpponentOnline,
    opponentProfile,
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
    onEventReceived: (event: BidaRealtimeEvent) =>
      realtimeHandlerRef.current(event),
    onSurrenderConfirmed: async () => {
      const winner: GameWinner =
        myRole === PlayerRole.HOST ? GameWinner.GUEST : GameWinner.HOST;
      showResultDialog(
        winner,
        false,
        false,
        () => rematchHandlersRef.current.onRequest(),
        () => rematchHandlersRef.current.onAccept(),
      );
      await sendEvent({
        type: RealtimeEventType.PLAYER_SURRENDER,
        payload: { player: myRole },
      });
    },
  });

  const {
    balls,
    liveBallsRef,
    prevBallsRef,
    lastStepAtRef,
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
    sendEvent: async (event) => sendEventRef.current(event),
    onShowResultDialog: (winner) =>
      showResultDialog(
        winner,
        false,
        false,
        () => rematchHandlersRef.current.onRequest(),
        () => rematchHandlersRef.current.onAccept(),
      ),
    onDismissResultDialog: dismissResultDialog,
  });

  const {
    handleRealtimeEvent,
    handleRequestRematchRef,
    handleAcceptRematchRef,
  } = useBidaRealtimeSync({
    myRole,
    isBreakShot,
    balls,
    currentTurn,
    assignedGroups,
    lastFoul,
    sendEventRef,
    showResultDialog,
    resetGame,
    applyShot,
    applyAuthoritativeSync,
    passTurnTimeout,
  });

  realtimeHandlerRef.current = handleRealtimeEvent;
  rematchHandlersRef.current = {
    onRequest: () => handleRequestRematchRef.current(),
    onAccept: () => handleAcceptRematchRef.current(),
  };

  const isMyTurn = currentTurn === myRole;
  const isGameActive =
    isOpponentOnline &&
    isGameStarted &&
    (turnState === BidaTurnState.AIMING ||
      turnState === BidaTurnState.BALL_IN_HAND);

  const {
    timeLeft,
    timeFraction,
    isWarning: isTimerWarning,
  } = useTurnTimer({
    currentTurn,
    isGameActive,
    timeLimitSeconds: DEFAULT_BIDA_CONFIG.turnTimeLimitSeconds,
    warningThresholdSeconds: DEFAULT_BIDA_CONFIG.warningThresholdSeconds,
    onTimeOut: () => {
      if (isMyTurn && isGameActive) {
        const nextTurn =
          myRole === PlayerRole.HOST ? PlayerRole.GUEST : PlayerRole.HOST;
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
    <PageTransition
      variant="scale"
      className="min-h-screen bg-background text-foreground flex flex-col font-game"
    >
      <RoomHeader
        roomCode={roomCode}
        gameTitle={tGames("bida.title")}
        gameType={GameType.BIDA}
        isOpponentOnline={isOpponentOnline}
        isGameActive={isOpponentOnline}
        onSurrender={promptSurrender}
      />

      <main className="flex-1 flex flex-col items-center justify-start p-2 sm:p-3 max-w-[1440px] mx-auto w-full gap-2.5 sm:gap-3">
        <GameActionBar
          canSurrender={Boolean(isOpponentOnline)}
          onSurrender={promptSurrender}
          maxWidthClass="max-w-[720px]"
          leftContent={
            <Button
              variant="secondary"
              size="sm"
              onClick={toggleOrientation}
              className="text-xs gap-1.5"
            >
              <Icons name="arrow-up-right" size={14} />
              <span>
                {isVertical ? t("horizontalView") : t("verticalView")}
              </span>
            </Button>
          }
        />

        <div className="w-full max-w-[720px]">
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

        <GameBoard
          gameType={GameType.BIDA}
          className="[@media(orientation:landscape)_and_(max-height:500px)]:max-w-none!"
        >
          <BidaTable2D
            balls={balls}
            liveBallsRef={liveBallsRef}
            prevBallsRef={prevBallsRef}
            lastStepAtRef={lastStepAtRef}
            isMyTurn={currentTurn === myRole}
            turnState={turnState}
            currentRole={myRole}
            myGroup={
              myRole === PlayerRole.HOST || myRole === PlayerRole.GUEST
                ? assignedGroups[myRole]
                : null
            }
            isVertical={isVertical}
            isOpponentOnline={isOpponentOnline}
            onFireShot={fireShot}
            onPlaceCueBall={(posX, posY) => {
              placeCueBall(posX, posY);
              sendEvent({
                type: BidaRealtimeEventType.BIDA_STATE_SYNC,
                payload: {
                  balls: balls.map((ball) =>
                    ball.id === 0
                      ? { ...ball, x: posX, y: posY, isPocketed: false }
                      : ball,
                  ),
                  currentTurn,
                  assignedGroups,
                  winner: null,
                  foulMessage: null,
                  timestamp: Date.now(),
                },
              }).catch(() => {});
            }}
          />
          {isPortraitPhone && (
            <p className="mt-2 text-center text-[11px] text-muted-foreground">
              {t("rotateForLargerTable")}
            </p>
          )}
        </GameBoard>
      </main>
    </PageTransition>
  );
}
