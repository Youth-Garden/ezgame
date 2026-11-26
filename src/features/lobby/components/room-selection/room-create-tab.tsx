"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Icons } from "@/shared/icons";
import { GameType } from "@/shared/types/room";
import { GameOptionsPanel } from "./game-options-panel";

export interface RoomCreateTabProps {
  gameType?: GameType;
  turnTimeLimit: number;
  onTurnTimeLimitChange: (seconds: number) => void;
  caroBoardSize: number;
  onCaroBoardSizeChange: (size: number) => void;
  timeoutDefeat: boolean;
  onTimeoutDefeatChange: (enabled: boolean) => void;
  playerCount?: number;
  onPlayerCountChange?: (count: number) => void;
  nightActionTimeout?: number;
  onNightActionTimeoutChange?: (seconds: number) => void;
  dayVoteTimeout?: number;
  onDayVoteTimeoutChange?: (seconds: number) => void;
  isCreating: boolean;
  errorMsg: string;
  onCreateRoom: () => void;
}

export function RoomCreateTab({
  gameType,
  turnTimeLimit,
  onTurnTimeLimitChange,
  caroBoardSize,
  onCaroBoardSizeChange,
  timeoutDefeat,
  onTimeoutDefeatChange,
  playerCount,
  onPlayerCountChange,
  nightActionTimeout,
  onNightActionTimeoutChange,
  dayVoteTimeout,
  onDayVoteTimeoutChange,
  isCreating,
  errorMsg,
  onCreateRoom,
}: RoomCreateTabProps) {
  const t = useTranslations("modal");

  return (
    <div className="space-y-4">
      <Card variant="outline" className="p-3.5">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-xl bg-secondary text-foreground shrink-0 flex items-center justify-center">
            <Icons name="gamepad" size={16} />
          </div>
          <div>
            <h3 className="text-xs font-bold text-foreground">
              {t("hostTitle")}
            </h3>
            <p className="text-[11px] text-muted-foreground mt-0.5 leading-relaxed">
              {t("hostDesc")}
            </p>
          </div>
        </div>
      </Card>

      <GameOptionsPanel
        gameType={gameType}
        turnTimeLimit={turnTimeLimit}
        onTurnTimeLimitChange={onTurnTimeLimitChange}
        caroBoardSize={caroBoardSize}
        onCaroBoardSizeChange={onCaroBoardSizeChange}
        timeoutDefeat={timeoutDefeat}
        onTimeoutDefeatChange={onTimeoutDefeatChange}
        playerCount={playerCount}
        onPlayerCountChange={onPlayerCountChange}
        nightActionTimeout={nightActionTimeout}
        onNightActionTimeoutChange={onNightActionTimeoutChange}
        dayVoteTimeout={dayVoteTimeout}
        onDayVoteTimeoutChange={onDayVoteTimeoutChange}
      />

      {errorMsg && (
        <div className="p-2.5 rounded-xl bg-destructive/10 text-destructive text-xs flex items-center gap-2">
          <Icons name="alert-circle" size={14} className="shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <Button
        variant="default"
        size="lg"
        onClick={onCreateRoom}
        disabled={isCreating}
        className="w-full font-semibold gap-2"
      >
        {isCreating ? (
          <>
            <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
            <span>{t("creatingBtn")}</span>
          </>
        ) : (
          <>
            <Icons name="plus" size={16} />
            <span>{t("createBtn")}</span>
          </>
        )}
      </Button>
    </div>
  );
}
