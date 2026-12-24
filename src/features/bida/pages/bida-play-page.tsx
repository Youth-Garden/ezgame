"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { RoomHeader } from "@/shared/components/room-header";
import { Button } from "@/shared/components/ui/button";
import { Icons } from "@/shared/icons";
import { GameBoard } from "@/shared/components/game-board";
import { GameActionBar } from "@/shared/components/game-action-bar";
import {
  GameType,
  GameWinner,
  PlayerRole,
  RealtimeEventType,
} from "@/shared/types/room";
import { useGameRoom } from "@/shared/hooks/use-game-room";
import { PageTransition } from "@/shared/components/page-transition";
import { BidaMatchStatus } from "../components/bida-match-status";
import { BidaScoreboard } from "../components/bida-scoreboard";
import { BidaTable2D } from "../components/bida-table-2d";
import { DEFAULT_BIDA_CONFIG } from "../config/bida-config";
import { useBidaOnlineMatch } from "../hooks/use-bida-online-match";
import { useBidaTableOrientation } from "../hooks/use-bida-table-orientation";
import { type BidaRealtimeEvent } from "../types";
import {
  MatchActionType,
  MatchEndReason,
  MatchPhase,
  type PocketId,
} from "../types/match";
import { requiresPocketCall } from "../utils/match/group-rules";
import { getTableTurnState, toGameWinner } from "../utils/match/match-view";

/** A choice that lasts for one decision of the player at the table. */
interface TurnChoice<Value> {
  clockId: number;
  value: Value;
}

export function BidaPlayPage() {
  const t = useTranslations("game");
  const tGames = useTranslations("games");
  const { isVertical, isPortraitPhone, toggleOrientation } =
    useBidaTableOrientation();

  const realtimeHandlerRef = useRef<(event: BidaRealtimeEvent) => void>(
    () => {},
  );
  const startRematchRef = useRef<() => void>(() => {});
  const surrenderRef = useRef<() => void>(() => {});
  const opponentLeftRef = useRef<(winner: GameWinner) => void>(() => {});

  const {
    roomCode,
    myRole,
    myProfile,
    isOpponentOnline,
    opponentProfile,
    sendEvent,
    sendEventRef,
    showResultDialog,
    promptSurrender,
    isGameStarted,
    isHost,
    startGame,
  } = useGameRoom({
    gameTitle: tGames("bida.title"),
    gameType: GameType.BIDA,
    defaultRoomCode: DEFAULT_BIDA_CONFIG.defaultRoomCode,
    onResetGame: () => startRematchRef.current(),
    onEventReceived: (event: BidaRealtimeEvent) =>
      realtimeHandlerRef.current(event),
    onOpponentLeft: (winner) => opponentLeftRef.current(winner),
    onSurrenderConfirmed: async () => {
      surrenderRef.current();
      await sendEvent({
        type: RealtimeEventType.PLAYER_SURRENDER,
        payload: { player: myRole },
      });
    },
  });

  const isMatchRunning = isOpponentOnline && isGameStarted;
  const {
    state,
    balls,
    liveBallsRef,
    prevBallsRef,
    lastStepAtRef,
    clock,
    notice,
    mySeat,
    dispatch,
    applyExternalAction,
    startRematch,
    handleRealtimeEvent,
  } = useBidaOnlineMatch({ myRole, isMatchRunning, sendEventRef });

  // The room hook is created first and calls back through these refs.
  useEffect(() => {
    realtimeHandlerRef.current = handleRealtimeEvent;
    startRematchRef.current = startRematch;
    surrenderRef.current = () => {
      if (mySeat) dispatch({ type: MatchActionType.SURRENDER, seat: mySeat });
    };
    // The room awards the match after its own grace period and shows the
    // result itself; the match only has to end with it.
    opponentLeftRef.current = (winner) => {
      if (winner === GameWinner.DRAW) return;
      applyExternalAction({
        type: MatchActionType.CLAIM_ABANDONED,
        seat: winner === GameWinner.HOST ? PlayerRole.HOST : PlayerRole.GUEST,
      });
    };
  });

  const showResultDialogRef = useRef(showResultDialog);
  useEffect(() => {
    showResultDialogRef.current = showResultDialog;
  });
  const { result } = state;
  useEffect(() => {
    if (!result || result.reason === MatchEndReason.ABANDONED) return;
    showResultDialogRef.current(toGameWinner(result));
  }, [result]);

  const [placing, setPlacing] = useState<TurnChoice<boolean> | null>(null);
  const [pocketCall, setPocketCall] = useState<TurnChoice<PocketId> | null>(
    null,
  );
  // After a foul the player usually wants to move the cue ball first; on the
  // break it already sits on the head spot.
  const isPlacingCueBall =
    placing?.clockId === state.clockId
      ? placing.value
      : state.phase === MatchPhase.BALL_IN_HAND;
  const myCalledPocket =
    pocketCall?.clockId === state.clockId ? pocketCall.value : null;

  const isMyTurn = mySeat !== null && state.turn === mySeat;
  const canAct = isMyTurn && isMatchRunning;
  const isCallingPocket = canAct && requiresPocketCall(state);
  const winner = toGameWinner(result);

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
            currentTurn={state.turn}
            myRole={myRole}
            winner={winner}
            balls={balls}
            lastFoul={state.lastFoul}
            assignedGroups={state.groups}
            myProfile={myProfile}
            opponentProfile={opponentProfile}
            isOpponentOnline={isOpponentOnline}
            timeLeft={clock.timeLeft}
            timeFraction={clock.timeFraction}
            isTimerWarning={clock.isWarning}
            shotClockSeconds={clock.totalSeconds}
            activityText={
              state.phase === MatchPhase.ROLLING
                ? t("bidaMatch.ballsRolling")
                : null
            }
            isGameStarted={isGameStarted}
            isHost={isHost}
            onStartGame={startGame}
          />
        </div>

        <BidaMatchStatus
          state={state}
          canAct={canAct}
          notice={notice}
          isPlacingCueBall={isPlacingCueBall}
          calledPocket={myCalledPocket}
          onTogglePlacing={() =>
            setPlacing({ clockId: state.clockId, value: !isPlacingCueBall })
          }
          onChooseGroup={(group) => {
            if (mySeat) {
              dispatch({
                type: MatchActionType.CHOOSE_GROUP,
                seat: mySeat,
                group,
              });
            }
          }}
          onBreakDecision={(choice) => {
            if (mySeat) {
              dispatch({
                type: MatchActionType.BREAK_DECISION,
                seat: mySeat,
                choice,
              });
            }
          }}
        />

        <GameBoard
          gameType={GameType.BIDA}
          className="[@media(orientation:landscape)_and_(max-height:500px)]:max-w-none!"
        >
          <BidaTable2D
            balls={balls}
            liveBallsRef={liveBallsRef}
            prevBallsRef={prevBallsRef}
            lastStepAtRef={lastStepAtRef}
            isMyTurn={isMyTurn}
            turnState={getTableTurnState(state, isPlacingCueBall)}
            currentRole={myRole}
            myGroup={mySeat ? state.groups[mySeat] : null}
            isVertical={isVertical}
            isOpponentOnline={isOpponentOnline}
            isGameStarted={isGameStarted}
            isCallingPocket={isCallingPocket}
            calledPocket={state.calledPocket ?? myCalledPocket}
            onCallPocket={(pocket) =>
              setPocketCall({ clockId: state.clockId, value: pocket })
            }
            onFireShot={(angle, power, spinX = 0, spinY = 0) => {
              if (!mySeat) return;
              dispatch({
                type: MatchActionType.SHOOT,
                seat: mySeat,
                angle,
                power,
                spinX,
                spinY,
                calledPocket: myCalledPocket,
              });
            }}
            onPlaceCueBall={(positionX, positionY) => {
              if (!mySeat) return;
              const update = dispatch({
                type: MatchActionType.PLACE_CUE_BALL,
                seat: mySeat,
                position: { x: positionX, y: positionY },
              });
              if (update.isAccepted) {
                setPlacing({ clockId: state.clockId, value: false });
              }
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
