"use client";

import React from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import {
  WerewolfActionType,
  WerewolfMatchState,
  WerewolfPhase,
  WerewolfPlayerState,
  WerewolfRole,
} from "@/features/werewolf/types";

export interface WerewolfBoardProps {
  matchState: WerewolfMatchState;
  localPlayer: WerewolfPlayerState | undefined;
  selectedTargetId: string | null;
  onSelectTarget: (playerId: string) => void;
  onConfirmAction: (
    actionType: WerewolfActionType,
    targetId?: string | null,
  ) => void;
  onFinalizeDayVote: () => void;
  /** Only the host resolves the day vote in multiplayer (defaults to true for local play). */
  isHost?: boolean;
  /** Seconds left in the current phase, from the host's phase deadline. */
  timeLeft?: number | null;
}

export const WerewolfBoard: React.FC<WerewolfBoardProps> = ({
  matchState,
  localPlayer,
  selectedTargetId,
  onSelectTarget,
  onConfirmAction,
  onFinalizeDayVote,
  isHost = true,
  timeLeft = null,
}) => {
  const t = useTranslations("werewolf");
  const isLocalAlive = Boolean(localPlayer?.isAlive);
  const canActInNightDoctor =
    matchState.phase === WerewolfPhase.NIGHT_DOCTOR &&
    isLocalAlive &&
    localPlayer?.role === WerewolfRole.DOCTOR;
  const canActInNightWerewolf =
    matchState.phase === WerewolfPhase.NIGHT_WEREWOLF &&
    isLocalAlive &&
    localPlayer?.role === WerewolfRole.WEREWOLF;
  const canActInNightSeer =
    matchState.phase === WerewolfPhase.NIGHT_SEER &&
    isLocalAlive &&
    localPlayer?.role === WerewolfRole.SEER;
  const canVoteInDay =
    matchState.phase === WerewolfPhase.DAY_VOTE && isLocalAlive;
  const canShootAsHunter =
    matchState.phase === WerewolfPhase.HUNTER_SHOT &&
    matchState.pendingHunterShot?.hunterId === localPlayer?.id;

  const activeActionType: WerewolfActionType | null = canActInNightDoctor
    ? WerewolfActionType.PROTECT
    : canActInNightWerewolf
      ? WerewolfActionType.KILL_VOTE
      : canActInNightSeer
        ? WerewolfActionType.INSPECT
        : canVoteInDay
          ? WerewolfActionType.ELIMINATE_VOTE
          : canShootAsHunter
            ? WerewolfActionType.HUNTER_SHOT
            : null;

  const phaseLabel: Record<WerewolfPhase, string> = {
    [WerewolfPhase.LOBBY]: t("phase.lobby"),
    [WerewolfPhase.NIGHT_DOCTOR]: t("phase.nightDoctor"),
    [WerewolfPhase.NIGHT_WEREWOLF]: t("phase.nightWerewolf"),
    [WerewolfPhase.NIGHT_SEER]: t("phase.nightSeer"),
    [WerewolfPhase.DAY_DAWN]: t("phase.dayDawn"),
    [WerewolfPhase.DAY_VOTE]: t("phase.dayVote"),
    [WerewolfPhase.HUNTER_SHOT]: t("phase.hunterShot"),
    [WerewolfPhase.GAME_OVER]: t("phase.gameOver"),
  };
  const phasePrompt =
    activeActionType === WerewolfActionType.PROTECT
      ? t("board.doctorPrompt")
      : activeActionType === WerewolfActionType.KILL_VOTE
        ? t("board.werewolfPrompt")
        : activeActionType === WerewolfActionType.INSPECT
          ? t("board.seerPrompt")
          : activeActionType === WerewolfActionType.ELIMINATE_VOTE
            ? t("board.votePrompt")
            : activeActionType === WerewolfActionType.HUNTER_SHOT
              ? t("board.hunterPrompt")
              : null;
  const dawnText =
    matchState.phase === WerewolfPhase.DAY_DAWN
      ? matchState.lastNightEliminatedId
        ? t("dawn.eliminated", {
            name:
              matchState.players.find(
                (player) => player.id === matchState.lastNightEliminatedId,
              )?.name ?? "",
          })
        : t("dawn.safe")
      : null;

  return (
    <div className="relative rounded-2xl bg-card p-4 shadow-sm">
      <div className="pointer-events-none absolute inset-0 rounded-2xl bg-muted/20" />
      <div className="relative flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-foreground">
            {phaseLabel[matchState.phase]}
          </span>
          <span className="text-xs text-muted-foreground">
            {t("board.round", { round: matchState.round })}
            {timeLeft !== null && ` · ${timeLeft}s`}
          </span>
        </div>

        {(dawnText ?? phasePrompt) && (
          <p className="text-xs text-muted-foreground">
            {dawnText ?? phasePrompt}
          </p>
        )}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {matchState.players.map((player) => {
            const isSelected = selectedTargetId === player.id;
            const isSelectable =
              Boolean(activeActionType) &&
              player.isAlive &&
              !(
                matchState.phase === WerewolfPhase.NIGHT_SEER &&
                player.id === localPlayer?.id
              ) &&
              !(
                matchState.phase === WerewolfPhase.NIGHT_WEREWOLF &&
                player.role === WerewolfRole.WEREWOLF
              );

            return (
              <div
                key={player.id}
                className={`flex flex-col justify-between gap-2 rounded-xl p-3 ${
                  isSelected ? "bg-accent" : "bg-muted/40"
                } ${player.isAlive ? "opacity-100" : "opacity-50"}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-foreground">
                    {player.name}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {player.isAlive ? t("board.alive") : t("board.out")}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant={isSelected ? "default" : "secondary"}
                  disabled={!isSelectable}
                  onClick={() => onSelectTarget(player.id)}
                >
                  {isSelected ? t("board.selected") : t("board.select")}
                </Button>
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {activeActionType && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onConfirmAction(WerewolfActionType.SKIP, null)}
              >
                {t("board.skip")}
              </Button>
              <Button
                size="sm"
                variant="default"
                disabled={!selectedTargetId}
                onClick={() =>
                  onConfirmAction(activeActionType, selectedTargetId)
                }
              >
                {t("board.confirm")}
              </Button>
            </>
          )}
          {isHost && matchState.phase === WerewolfPhase.DAY_VOTE && (
            <Button size="sm" variant="secondary" onClick={onFinalizeDayVote}>
              {t("board.resolveVote")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
