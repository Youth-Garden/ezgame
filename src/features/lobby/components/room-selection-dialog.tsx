"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import {
  formatUrl,
  getGamePlayRoute,
  ApiRouteEnum,
} from "@/shared/constants/routes";
import { httpClient } from "@/shared/lib/http-client";
import { GameType } from "@/shared/types/room";
import { dialogRouteDispatcher } from "@/shared/lib/dialog-route-dispatcher";
import { DialogRouteType } from "@/shared/types/dialog-route.types";
import { DEFAULT_CARO_CONFIG } from "@/features/caro/config/caro-config";
import { DEFAULT_BIDA_CONFIG } from "@/features/bida/config/bida-config";
import { DEFAULT_XIANGQI_CONFIG } from "@/features/xiangqi/config/xiangqi-config";
import { DEFAULT_CHESS_CONFIG } from "@/features/chess/config/chess-config";
import { DEFAULT_ANIMAL_CHESS_CONFIG } from "@/features/animal-chess/config/animal-chess-config";
import { DEFAULT_WORD_DUEL_CONFIG } from "@/features/word-duel/config/word-duel-config";
import { DEFAULT_WORD_GRID_CONFIG } from "@/features/word-grid/config/word-grid-config";
import { DEFAULT_VOCAB_BLITZ_CONFIG } from "@/features/vocab-blitz/config/vocab-blitz-config";
import { DEFAULT_WEREWOLF_CONFIG } from "@/features/werewolf/config/werewolf-config";
import type { PortalProps } from "@/shared/types/portal.types";
import type { GameRoomModalData } from "../types";
import { OpenEffect } from "@/shared/components/open-effect";
import { Tabs, TabsList, TabsTrigger } from "@/shared/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { useAutoFocus } from "@/shared/hooks/use-auto-focus";
import { RoomCreateTab } from "./room-selection/room-create-tab";
import { RoomJoinTab } from "./room-selection/room-join-tab";

function getInitialTimeoutDefeat(gameType?: GameType): boolean {
  switch (gameType) {
    case GameType.XIANGQI:
    case GameType.CHESS:
    case GameType.ANIMAL_CHESS:
      return true;
    case GameType.CARO:
      return Boolean(DEFAULT_CARO_CONFIG.timeoutDefeat);
    case GameType.BIDA:
      return Boolean(DEFAULT_BIDA_CONFIG.timeoutDefeat);
    case GameType.WORD_DUEL:
      return Boolean(DEFAULT_WORD_DUEL_CONFIG.timeoutDefeat);
    case GameType.WORD_GRID:
      return Boolean(DEFAULT_WORD_GRID_CONFIG.timeoutDefeat);
    case GameType.VOCAB_BLITZ:
      return Boolean(DEFAULT_VOCAB_BLITZ_CONFIG.timeoutDefeat);
    default:
      return false;
  }
}

function getInitialTurnTimeLimit(gameType?: GameType): number {
  switch (gameType) {
    case GameType.CARO:
      return DEFAULT_CARO_CONFIG.turnTimeLimitSeconds;
    case GameType.XIANGQI:
      return DEFAULT_XIANGQI_CONFIG.turnTimeLimitSeconds;
    case GameType.CHESS:
      return DEFAULT_CHESS_CONFIG.turnTimeLimitSeconds;
    case GameType.ANIMAL_CHESS:
      return DEFAULT_ANIMAL_CHESS_CONFIG.turnTimeLimitSeconds;
    default:
      return DEFAULT_BIDA_CONFIG.turnTimeLimitSeconds;
  }
}

export function RoomSelectionDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<GameRoomModalData>) {
  const router = useRouter();
  const t = useTranslations("modal");
  const [activeTab, setActiveTab] = useState<"create" | "join">(
    data?.initialTab || "create",
  );

  useEffect(() => {
    if (data?.initialTab) {
      setActiveTab(data.initialTab);
    }
  }, [data?.initialTab]);

  const [roomCodeInput, setRoomCodeInput] = useState("");
  const inputRef = useAutoFocus<HTMLInputElement>(
    Boolean(isOpen && activeTab === "join"),
    { delayMs: 60 },
  );
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const gameType = data?.gameType;
  const gameTitle = data?.gameTitle || "Game";
  const isCaro = gameType === GameType.CARO;
  const isLockedTimeoutDefeat =
    gameType === GameType.XIANGQI ||
    gameType === GameType.CHESS ||
    gameType === GameType.ANIMAL_CHESS;

  const [turnTimeLimit, setTurnTimeLimit] = useState<number>(() =>
    getInitialTurnTimeLimit(gameType),
  );
  const [caroBoardSize, setCaroBoardSize] = useState<number>(
    DEFAULT_CARO_CONFIG.boardSize,
  );
  const [timeoutDefeat, setTimeoutDefeat] = useState<boolean>(() =>
    getInitialTimeoutDefeat(gameType),
  );
  const [playerCount, setPlayerCount] = useState<number>(8);
  const [nightActionTimeout, setNightActionTimeout] = useState<number>(
    DEFAULT_WEREWOLF_CONFIG.nightActionTimeoutSeconds,
  );
  const [dayVoteTimeout, setDayVoteTimeout] = useState<number>(
    DEFAULT_WEREWOLF_CONFIG.dayVoteTimeoutSeconds,
  );
  const isWerewolf = gameType === GameType.WEREWOLF;

  const handleCreateRoom = async () => {
    if (!gameType) return;
    try {
      setIsCreating(true);
      setErrorMsg("");

      const result = await httpClient.post<{
        success: boolean;
        room?: { code: string; gameType: string };
        error?: string;
      }>(ApiRouteEnum.ROOMS, {
        gameType,
        config: {
          turnTimeLimitSeconds: turnTimeLimit,
          boardSize: isCaro ? caroBoardSize : undefined,
          timeoutDefeat: isLockedTimeoutDefeat ? true : timeoutDefeat,
          playerCount: isWerewolf ? playerCount : undefined,
          nightActionTimeoutSeconds: isWerewolf
            ? nightActionTimeout
            : undefined,
          dayVoteTimeoutSeconds: isWerewolf ? dayVoteTimeout : undefined,
        },
      });

      if (result.success && result.room?.code) {
        onDismiss?.();
        const playUrl = getGamePlayRoute(gameType, result.room.code);
        router.push(playUrl);
      } else {
        setErrorMsg(result.error || t("createErr"));
      }
    } catch {
      setErrorMsg(t("connectErr"));
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinRoom = async (event: React.FormEvent) => {
    event.preventDefault();
    const cleanCode = roomCodeInput.trim().toUpperCase();

    if (!cleanCode) {
      setErrorMsg(t("emptyCodeErr"));
      return;
    }

    try {
      setIsJoining(true);
      setErrorMsg("");

      const apiUrl = `${ApiRouteEnum.ROOMS}?code=${cleanCode}&gameType=${gameType || ""}`;
      const result = await httpClient.get<{
        success: boolean;
        room?: { code: string; gameType: string };
        error?: string;
      }>(apiUrl);

      if (result.success && result.room) {
        onDismiss?.();
        const routeTarget = getGamePlayRoute(
          result.room.gameType || gameType || GameType.CARO,
          cleanCode,
        );
        router.push(routeTarget);
      } else {
        setErrorMsg(t("notFoundErr"));
      }
    } catch {
      setErrorMsg(t("connectErr"));
    } finally {
      setIsJoining(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <DialogContent showCloseButton={true}>
        <DialogHeader className="items-center text-center pb-2">
          <DialogTitle className="text-xl font-bold tracking-tight">
            {gameTitle}
          </DialogTitle>
        </DialogHeader>

        <div className="w-full pt-1">
          <Tabs
            value={activeTab}
            onValueChange={(value) => {
              const nextTab = value as "create" | "join";
              setActiveTab(nextTab);
              setErrorMsg("");
              if (gameType) {
                dialogRouteDispatcher.pushUrl({
                  dialogType: DialogRouteType.ROOM,
                  gameId: gameType,
                  tab: nextTab,
                });
              }
            }}
            className="mb-5"
          >
            <TabsList>
              <TabsTrigger value="create">{t("createTab")}</TabsTrigger>
              <TabsTrigger value="join">{t("joinTab")}</TabsTrigger>
            </TabsList>
          </Tabs>

          <OpenEffect activeKey={activeTab} duration={280}>
            {activeTab === "create" ? (
              <RoomCreateTab
                gameType={gameType}
                turnTimeLimit={turnTimeLimit}
                onTurnTimeLimitChange={setTurnTimeLimit}
                caroBoardSize={caroBoardSize}
                onCaroBoardSizeChange={setCaroBoardSize}
                timeoutDefeat={timeoutDefeat}
                onTimeoutDefeatChange={setTimeoutDefeat}
                playerCount={playerCount}
                onPlayerCountChange={setPlayerCount}
                nightActionTimeout={nightActionTimeout}
                onNightActionTimeoutChange={setNightActionTimeout}
                dayVoteTimeout={dayVoteTimeout}
                onDayVoteTimeoutChange={setDayVoteTimeout}
                isCreating={isCreating}
                errorMsg={errorMsg}
                onCreateRoom={handleCreateRoom}
              />
            ) : (
              <RoomJoinTab
                inputRef={inputRef}
                roomCodeInput={roomCodeInput}
                onRoomCodeChange={setRoomCodeInput}
                isJoining={isJoining}
                errorMsg={errorMsg}
                onSubmit={handleJoinRoom}
              />
            )}
          </OpenEffect>
        </div>
      </DialogContent>
    </Dialog>
  );
}
