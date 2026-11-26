"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Switch } from "@/shared/components/ui/switch";
import { Separator } from "@/shared/components/ui/separator";
import { Icons } from "@/shared/icons";
import { GameOptionRow } from "@/shared/components/game-option-row";
import { GameType } from "@/shared/types/room";
import { DEFAULT_WEREWOLF_CONFIG } from "@/features/werewolf/config/werewolf-config";

const CARO_TIME_OPTIONS = [15, 30, 45, 60] as const;
const CARO_BOARD_OPTIONS = [12, 15] as const;
const BIDA_TIME_OPTIONS = [30, 45, 60, 90] as const;
const XIANGQI_TIME_OPTIONS = [30, 45, 60, 90] as const;
const CHESS_TIME_OPTIONS = [30, 45, 60, 90] as const;
const ANIMAL_CHESS_TIME_OPTIONS = [20, 30, 45, 60] as const;
const WEREWOLF_PLAYER_OPTIONS = [6, 7, 8, 9, 10, 11, 12] as const;
const WEREWOLF_NIGHT_OPTIONS = [15, 30, 45] as const;
const WEREWOLF_DAY_OPTIONS = [30, 60, 90] as const;

export interface GameOptionsPanelProps {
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
}

export function GameOptionsPanel({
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
}: GameOptionsPanelProps) {
  const t = useTranslations("modal");

  const isCaro = gameType === GameType.CARO;
  const isXiangqi = gameType === GameType.XIANGQI;
  const isChess = gameType === GameType.CHESS;
  const isAnimalChess = gameType === GameType.ANIMAL_CHESS;
  const isWerewolf = gameType === GameType.WEREWOLF;

  const timeOptions = isCaro
    ? CARO_TIME_OPTIONS
    : isXiangqi
      ? XIANGQI_TIME_OPTIONS
      : isChess
        ? CHESS_TIME_OPTIONS
        : isAnimalChess
          ? ANIMAL_CHESS_TIME_OPTIONS
          : BIDA_TIME_OPTIONS;

  const ruleBadgeLabel = isCaro
    ? t("ruleStandard")
    : isXiangqi
      ? t("ruleXiangqi")
      : isChess
        ? t("ruleChess")
        : isAnimalChess
          ? t("ruleAnimalChess")
          : isWerewolf
            ? t("ruleWerewolf")
            : t("rule8Ball");

  const boardSummaryText = isXiangqi
    ? "9 × 10 Grid (32 Wooden Pieces)"
    : isChess
      ? "8 × 8 Grid (32 Standard Pieces)"
      : isAnimalChess
        ? "7 × 9 Grid (16 Animals, Rivers & Traps)"
        : isWerewolf
          ? DEFAULT_WEREWOLF_CONFIG.minPlayers +
            "–" +
            DEFAULT_WEREWOLF_CONFIG.maxPlayers +
            " " +
            t("playerCount")
          : "16 Balls (8-Ball Solids & Stripes)";

  return (
    <Card variant="outline" className="p-3.5 space-y-3">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-foreground uppercase tracking-wider flex items-center gap-1.5">
          <Icons name="settings" size={13} className="text-muted-foreground" />
          {t("matchSettings")}
        </span>
        <Badge variant="subtle" size="sm">
          {ruleBadgeLabel}
        </Badge>
      </div>

      {/* Turn Time Limit */}
      {!isWerewolf && (
        <GameOptionRow
          icon="timer"
          label={t("turnTimeLimit")}
          value={<>{turnTimeLimit}s / turn</>}
        >
          <div className="grid grid-cols-4 gap-1.5">
            {timeOptions.map((seconds) => (
              <Button
                key={seconds}
                variant={turnTimeLimit === seconds ? "default" : "subtle"}
                size="sm"
                onClick={() => onTurnTimeLimitChange(seconds)}
                className="w-full font-mono font-semibold"
              >
                {seconds}s
              </Button>
            ))}
          </div>
        </GameOptionRow>
      )}

      {/* Board Size (Caro) or Format Info */}
      {isCaro ? (
        <GameOptionRow
          icon="grid"
          label={t("boardSize")}
          value={
            <>
              {caroBoardSize} × {caroBoardSize}
            </>
          }
          className="pt-1"
        >
          <div className="grid grid-cols-2 gap-2">
            {CARO_BOARD_OPTIONS.map((size) => (
              <Button
                key={size}
                variant={caroBoardSize === size ? "default" : "subtle"}
                size="sm"
                onClick={() => onCaroBoardSizeChange(size)}
                className="w-full font-mono font-semibold"
              >
                {size} × {size} Grid
              </Button>
            ))}
          </div>
        </GameOptionRow>
      ) : (
        <div className="pt-1">
          <Card
            variant="subtle"
            className="flex items-center justify-center p-2.5 rounded-xl text-center"
          >
            <span className="text-xs font-semibold text-foreground font-mono">
              {boardSummaryText}
            </span>
          </Card>
        </div>
      )}

      {isWerewolf && (
        <>
          <GameOptionRow
            icon="users"
            label={t("playerCount")}
            value={
              <>
                {playerCount ?? DEFAULT_WEREWOLF_CONFIG.minPlayers}{" "}
                {t("playerCount")}
              </>
            }
          >
            <div className="grid grid-cols-7 gap-1.5">
              {WEREWOLF_PLAYER_OPTIONS.map((count) => (
                <Button
                  key={count}
                  variant={playerCount === count ? "default" : "subtle"}
                  size="sm"
                  onClick={() => onPlayerCountChange?.(count)}
                  className="w-full font-mono font-semibold"
                >
                  {count}
                </Button>
              ))}
            </div>
          </GameOptionRow>

          <GameOptionRow
            icon="timer"
            label={t("nightTimeout")}
            value={
              <>
                {nightActionTimeout ??
                  DEFAULT_WEREWOLF_CONFIG.nightActionTimeoutSeconds}
                s
              </>
            }
          >
            <div className="grid grid-cols-3 gap-1.5">
              {WEREWOLF_NIGHT_OPTIONS.map((seconds) => (
                <Button
                  key={seconds}
                  variant={
                    nightActionTimeout === seconds ? "default" : "subtle"
                  }
                  size="sm"
                  onClick={() => onNightActionTimeoutChange?.(seconds)}
                  className="w-full font-mono font-semibold"
                >
                  {seconds}s
                </Button>
              ))}
            </div>
          </GameOptionRow>

          <GameOptionRow
            icon="timer"
            label={t("dayVoteTimeout")}
            value={
              <>
                {dayVoteTimeout ??
                  DEFAULT_WEREWOLF_CONFIG.dayVoteTimeoutSeconds}
                s
              </>
            }
          >
            <div className="grid grid-cols-3 gap-1.5">
              {WEREWOLF_DAY_OPTIONS.map((seconds) => (
                <Button
                  key={seconds}
                  variant={dayVoteTimeout === seconds ? "default" : "subtle"}
                  size="sm"
                  onClick={() => onDayVoteTimeoutChange?.(seconds)}
                  className="w-full font-mono font-semibold"
                >
                  {seconds}s
                </Button>
              ))}
            </div>
          </GameOptionRow>
        </>
      )}

      {!isWerewolf && (
        <>
          {/* Timeout Rule */}
          <div>
            <Separator />
            {isXiangqi || isChess || isAnimalChess ? (
              <div className="flex items-center justify-between gap-2 py-1">
                <div className="space-y-0.5 min-w-0">
                  <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                    <Icons
                      name="clock"
                      size={12}
                      className="text-muted-foreground shrink-0"
                    />
                    {t("timeoutRule")}
                  </span>
                  <p className="text-[10px] text-muted-foreground">
                    {t("timeoutDefeatDesc")}
                  </p>
                </div>
                <span className="font-bold text-foreground text-[11px] shrink-0">
                  {t("timeoutDefeatLocked")}
                </span>
              </div>
            ) : (
              <div className="flex items-center justify-between gap-2 py-1">
                <div className="space-y-0.5">
                  <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
                    <Icons
                      name="clock"
                      size={12}
                      className="text-muted-foreground"
                    />
                    {t("timeoutDefeatTitle")}
                  </span>
                  <p className="text-[10px] text-muted-foreground">
                    {timeoutDefeat
                      ? t("timeoutDefeatDesc")
                      : t("timeoutPassDesc")}
                  </p>
                </div>
                <Switch
                  checked={timeoutDefeat}
                  onCheckedChange={onTimeoutDefeatChange}
                />
              </div>
            )}
          </div>
        </>
      )}
    </Card>
  );
}
