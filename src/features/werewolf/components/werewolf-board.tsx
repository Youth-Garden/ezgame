"use client";

import {
  WerewolfActionType,
  WerewolfFaction,
  WerewolfMatchState,
  WerewolfPhase,
  WerewolfPlayerState,
  WerewolfRole,
} from "@/features/werewolf/types";
import { Avatar } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import { useTranslations } from "next-intl";
import Image from "next/image";
import React from "react";
import { isBotDisplayName } from "../bots/bot-names";
import { isDreamWolfAwake } from "../utils/werewolf-rules";
import {
  ROLE_IMAGE,
  ROLE_KEY,
  WerewolfRoleDialog,
  type WerewolfRoleDialogData,
} from "./werewolf-role-dialog";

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
  /** The wolf victim privately revealed to the local Witch this round. */
  witchVictimId?: string | null;
  /** Dev test rooms only: reveal every player's role badge on this screen. */
  revealAllRoles?: boolean;
}

/** Small role badge pinned to the bottom-right corner of the player
    avatar, rendered only where the role is already known on this
    screen. Hides itself while a token file is missing. */
const TileRoleBadge: React.FC<{
  role: WerewolfRole;
  name: string;
  onOpen: () => void;
}> = ({ role, name, onOpen }) => {
  const [hasError, setHasError] = React.useState(false);
  if (hasError) {
    return null;
  }
  return (
    <Image
      src={ROLE_IMAGE[role]}
      alt={name}
      width={48}
      height={48}
      onError={() => setHasError(true)}
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      className="absolute -bottom-1 -right-1 h-6 w-6 cursor-pointer rounded-full border-2 border-card bg-card object-cover transition hover:scale-110"
    />
  );
};

export const WerewolfBoard: React.FC<WerewolfBoardProps> = ({
  matchState,
  localPlayer,
  selectedTargetId,
  onSelectTarget,
  onConfirmAction,
  onFinalizeDayVote,
  isHost = true,
  timeLeft = null,
  witchVictimId = null,
  revealAllRoles = false,
}) => {
  const t = useTranslations("werewolf");
  const isLocalAlive = Boolean(localPlayer?.isAlive);
  const canActInNightDoctor =
    matchState.phase === WerewolfPhase.NIGHT_DOCTOR &&
    isLocalAlive &&
    localPlayer?.role === WerewolfRole.DOCTOR;
  const canActInNightGuardian =
    matchState.phase === WerewolfPhase.NIGHT_GUARDIAN &&
    isLocalAlive &&
    localPlayer?.role === WerewolfRole.GUARDIAN;
  const localDreamWolfAwake = localPlayer
    ? isDreamWolfAwake(localPlayer, matchState.players)
    : false;
  // A dormant Dream Wolf must not learn the pack from role badges: the
  // pack-wide badge sharing applies to it only once it is awake (the
  // pack itself, and the Minion, always know each other).
  const localKnowsPack = Boolean(
    localPlayer &&
    localPlayer.faction === WerewolfFaction.WEREWOLF &&
    (localPlayer.role !== WerewolfRole.DREAM_WOLF || localDreamWolfAwake),
  );
  const canActInNightWerewolf =
    matchState.phase === WerewolfPhase.NIGHT_WEREWOLF &&
    isLocalAlive &&
    (localPlayer?.role === WerewolfRole.WEREWOLF ||
      localPlayer?.role === WerewolfRole.WOLF_SEER ||
      localPlayer?.role === WerewolfRole.WOLF_CUB ||
      localPlayer?.role === WerewolfRole.KITTEN_WOLF ||
      (localPlayer?.role === WerewolfRole.DREAM_WOLF && localDreamWolfAwake));
  const canActInNightWolfSeer =
    matchState.phase === WerewolfPhase.NIGHT_WOLF_SEER &&
    isLocalAlive &&
    localPlayer?.role === WerewolfRole.WOLF_SEER;
  const canActInNightSeer =
    matchState.phase === WerewolfPhase.NIGHT_SEER &&
    isLocalAlive &&
    localPlayer?.role === WerewolfRole.SEER;
  const canActInNightWitch =
    matchState.phase === WerewolfPhase.NIGHT_WITCH &&
    isLocalAlive &&
    localPlayer?.role === WerewolfRole.WITCH;
  const canVoteInDay =
    matchState.phase === WerewolfPhase.DAY_VOTE && isLocalAlive;
  const canShootAsHunter =
    matchState.phase === WerewolfPhase.HUNTER_SHOT &&
    matchState.pendingHunterShot?.hunterId === localPlayer?.id;

  const activeActionType: WerewolfActionType | null = canActInNightDoctor
    ? WerewolfActionType.PROTECT
    : canActInNightGuardian
      ? WerewolfActionType.PROTECT
      : canActInNightWerewolf
        ? WerewolfActionType.KILL_VOTE
        : canActInNightWolfSeer
          ? WerewolfActionType.WOLF_SCRY
          : canActInNightSeer
            ? WerewolfActionType.INSPECT
            : canActInNightWitch
              ? WerewolfActionType.WITCH_HEAL
              : canVoteInDay
                ? WerewolfActionType.ELIMINATE_VOTE
                : canShootAsHunter
                  ? WerewolfActionType.HUNTER_SHOT
                  : null;

  const phaseLabel: Record<WerewolfPhase, string> = {
    [WerewolfPhase.LOBBY]: t("phase.lobby"),
    [WerewolfPhase.NIGHT_DOCTOR]: t("phase.nightDoctor"),
    [WerewolfPhase.NIGHT_GUARDIAN]: t("phase.nightGuardian"),
    [WerewolfPhase.NIGHT_WEREWOLF]: t("phase.nightWerewolf"),
    [WerewolfPhase.NIGHT_WOLF_SEER]: t("phase.nightWolfSeer"),
    [WerewolfPhase.NIGHT_SEER]: t("phase.nightSeer"),
    [WerewolfPhase.NIGHT_WITCH]: t("phase.nightWitch"),
    [WerewolfPhase.DAY_DAWN]: t("phase.dayDawn"),
    [WerewolfPhase.DAY_VOTE]: t("phase.dayVote"),
    [WerewolfPhase.HUNTER_SHOT]: t("phase.hunterShot"),
    [WerewolfPhase.GAME_OVER]: t("phase.gameOver"),
  };
  // Clicking a visible role badge opens the role card dialog (big
  // image + what the role does). The extras (the pack list for the
  // Minion, the target for the Executioner) are private info, so they
  // are only attached when the local player opens their own tile.
  const [dialogPlayer, setDialogPlayer] =
    React.useState<WerewolfPlayerState | null>(null);
  const dialogData: WerewolfRoleDialogData | undefined = dialogPlayer
    ? {
        role: dialogPlayer.role,
        packPlayerNames:
          dialogPlayer.id === localPlayer?.id &&
          localPlayer?.role === WerewolfRole.MINION
            ? matchState.players
                .filter(
                  (player) =>
                    player.role === WerewolfRole.WEREWOLF ||
                    player.role === WerewolfRole.WOLF_SEER ||
                    player.role === WerewolfRole.WOLF_CUB ||
                    player.role === WerewolfRole.DREAM_WOLF ||
                    player.role === WerewolfRole.KITTEN_WOLF,
                )
                .map((player) => player.name)
            : undefined,
        executionerTargetName:
          dialogPlayer.id === localPlayer?.id &&
          localPlayer?.role === WerewolfRole.EXECUTIONER
            ? (matchState.players.find(
                (player) => player.id === localPlayer.executionerTargetId,
              )?.name ?? undefined)
            : undefined,
      }
    : undefined;

  // Day-vote tally is public information: every client receives each
  // player's votedTargetId in the synced state. The Mayor's ballot
  // weighs double, matching the resolution rules.
  const alivePlayers = matchState.players.filter((player) => player.isAlive);
  const dayVotedCount = alivePlayers.filter(
    (player) => player.votedTargetId !== null,
  ).length;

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
    <div className="relative w-full rounded-t-2xl bg-card p-4">
      <div className="pointer-events-none absolute inset-0 rounded-t-2xl bg-muted/20" />
      <div className="relative flex flex-col gap-4">
        <div className="text-center">
          <p className="text-base font-semibold text-foreground">
            {phaseLabel[matchState.phase]}
          </p>
          <p className="mt-1 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
            <span>{t("board.round", { round: matchState.round })}</span>
            {timeLeft !== null && (
              <span
                className={`rounded-full px-1.5 py-0.5 font-semibold ${
                  timeLeft <= 5
                    ? "bg-destructive/15 text-destructive"
                    : "bg-muted text-muted-foreground"
                }`}
              >
                {timeLeft}s
              </span>
            )}
          </p>
          {matchState.phase === WerewolfPhase.DAY_VOTE && (
            <p className="mt-1 text-xs font-medium text-muted-foreground">
              {t("board.voteProgress", {
                voted: dayVotedCount,
                total: alivePlayers.length,
              })}
            </p>
          )}
          {dawnText && (
            <p className="mt-1 text-sm text-muted-foreground">{dawnText}</p>
          )}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {matchState.players.map((player) => {
            const isSelected = selectedTargetId === player.id;
            // A role badge is safe to show only where the role is already
            // known on this screen: the local player's own tile, eliminated
            // players (their role is public once they die), and fellow
            // wolves on a wolf player's screen (the pack knows each other
            // and every client derives the deal locally). Alive strangers
            // keep a plain avatar — their role must stay secret.
            const showRoleImage =
              revealAllRoles ||
              player.id === localPlayer?.id ||
              !player.isAlive ||
              (localKnowsPack && player.faction === WerewolfFaction.WEREWOLF);
            const isWitchVictim =
              canActInNightWitch && player.id === witchVictimId;
            const isSelectable =
              Boolean(activeActionType) &&
              player.isAlive &&
              !(
                (matchState.phase === WerewolfPhase.NIGHT_SEER ||
                  matchState.phase === WerewolfPhase.NIGHT_WOLF_SEER) &&
                player.id === localPlayer?.id
              ) &&
              !(
                matchState.phase === WerewolfPhase.NIGHT_WEREWOLF &&
                (player.role === WerewolfRole.WEREWOLF ||
                  player.role === WerewolfRole.WOLF_SEER ||
                  player.role === WerewolfRole.WOLF_CUB ||
                  player.role === WerewolfRole.DREAM_WOLF ||
                  player.role === WerewolfRole.KITTEN_WOLF)
              );
            const isExecTarget =
              localPlayer?.role === WerewolfRole.EXECUTIONER &&
              localPlayer.executionerTargetId === player.id;
            const dayVoters =
              matchState.phase === WerewolfPhase.DAY_VOTE
                ? matchState.players.filter(
                    (voter) =>
                      voter.isAlive && voter.votedTargetId === player.id,
                  )
                : [];
            const dayVoteCount = dayVoters.reduce(
              (sum, voter) => sum + (voter.role === WerewolfRole.MAYOR ? 2 : 1),
              0,
            );
            const isMyVote =
              matchState.phase === WerewolfPhase.DAY_VOTE &&
              localPlayer?.votedTargetId === player.id;

            return (
              <div
                key={player.id}
                onClick={
                  isSelectable ? () => onSelectTarget(player.id) : undefined
                }
                className={`relative flex flex-col items-center gap-1.5 rounded-xl p-3 text-center ${
                  isSelected || isMyVote
                    ? "bg-accent ring-2 ring-primary"
                    : isWitchVictim
                      ? "bg-muted/40 ring-1 ring-destructive"
                      : "bg-muted/40"
                } ${isSelectable ? "cursor-pointer transition hover:bg-accent/60" : ""} ${
                  player.isAlive ? "opacity-100" : "opacity-50"
                }`}
              >
                <span className="relative inline-flex">
                  <Avatar
                    size="lg"
                    src={player.avatarUrl}
                    alt={player.name}
                    fallback={player.name.slice(0, 1).toUpperCase()}
                    className={`${player.isAlive ? "" : "grayscale"}`}
                  />
                  {showRoleImage && (
                    <TileRoleBadge
                      role={player.role}
                      name={player.name}
                      onOpen={() => setDialogPlayer(player)}
                    />
                  )}
                </span>
                <span className="flex w-full min-w-0 flex-col items-center">
                  <span className="flex max-w-full items-center gap-1">
                    <span className="truncate text-sm font-medium text-foreground">
                      {player.name}
                    </span>
                    {(player.isBot || isBotDisplayName(player.name)) && (
                      <span className="shrink-0 rounded bg-muted px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        BOT
                      </span>
                    )}
                    {isExecTarget && (
                      <span className="shrink-0 rounded bg-destructive/15 px-1 text-[10px] font-semibold uppercase tracking-wide text-destructive">
                        {t("board.execTarget")}
                      </span>
                    )}
                  </span>
                  {showRoleImage && (
                    <span className="mt-0.5 w-fit max-w-full truncate rounded bg-background/70 px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                      {t(`role.${ROLE_KEY[player.role]}.name`)}
                    </span>
                  )}
                </span>
                <span
                  className={`absolute right-2 top-2 h-2 w-2 rounded-full ${
                    player.isAlive ? "bg-emerald-500" : "bg-muted-foreground/40"
                  }`}
                  title={player.isAlive ? t("board.alive") : t("board.out")}
                />
                {dayVoteCount > 0 && (
                  <span className="absolute left-2 top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[11px] font-bold text-destructive-foreground">
                    {dayVoteCount}
                  </span>
                )}
                {dayVoters.length > 0 && (
                  <span className="flex items-center justify-center -space-x-1.5">
                    {dayVoters.slice(0, 4).map((voter) => (
                      <Avatar
                        key={voter.id}
                        size="sm"
                        src={voter.avatarUrl}
                        alt={voter.name}
                        fallback={voter.name.slice(0, 1).toUpperCase()}
                        className="h-5 w-5 border border-card text-[8px]"
                      />
                    ))}
                    {dayVoters.length > 4 && (
                      <span className="pl-2 text-[10px] text-muted-foreground">
                        +{dayVoters.length - 4}
                      </span>
                    )}
                  </span>
                )}
              </div>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2">
          {activeActionType === WerewolfActionType.WITCH_HEAL ? (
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
                disabled={!selectedTargetId || localPlayer?.witchHealUsed}
                onClick={() =>
                  onConfirmAction(
                    WerewolfActionType.WITCH_HEAL,
                    selectedTargetId,
                  )
                }
              >
                {t("board.heal")}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                disabled={!selectedTargetId || localPlayer?.witchPoisonUsed}
                onClick={() =>
                  onConfirmAction(
                    WerewolfActionType.WITCH_POISON,
                    selectedTargetId,
                  )
                }
              >
                {t("board.poison")}
              </Button>
            </>
          ) : (
            activeActionType && (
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
            )
          )}
          {isHost && matchState.phase === WerewolfPhase.DAY_VOTE && (
            <Button size="sm" variant="secondary" onClick={onFinalizeDayVote}>
              {t("board.resolveVote")}
            </Button>
          )}
        </div>
      </div>
      <WerewolfRoleDialog
        isOpen={dialogPlayer !== null}
        onDismiss={() => setDialogPlayer(null)}
        data={dialogData}
      />
    </div>
  );
};
