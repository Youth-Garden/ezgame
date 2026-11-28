'use client';

import {
  WerewolfActionType,
  WerewolfMatchState,
  WerewolfPhase,
  WerewolfPlayerState,
  WerewolfRole,
} from '@/features/werewolf/types';
import { Avatar } from '@/shared/components/ui/avatar';
import { Button } from '@/shared/components/ui/button';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import React from 'react';
import { isBotDisplayName } from '../bots/bot-names';
import { ROLE_IMAGE } from './werewolf-role-dialog';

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
}

/** Role portrait on a tile. Falls back to the avatar while a token file is
    missing (Lycan/Minion tokens are not generated yet). */
const TileRoleImage: React.FC<{
  role: WerewolfRole;
  name: string;
  avatarUrl: string;
}> = ({ role, name, avatarUrl }) => {
  const [hasError, setHasError] = React.useState(false);
  if (hasError) {
    return (
      <Avatar
        size="default"
        src={avatarUrl}
        alt={name}
        fallback={name.slice(0, 1).toUpperCase()}
        className="shrink-0"
      />
    );
  }
  return (
    <Image
      src={ROLE_IMAGE[role]}
      alt={name}
      width={40}
      height={40}
      onError={() => setHasError(true)}
      className="h-9 w-9 shrink-0 rounded-xl object-cover sm:h-10 sm:w-10"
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
}) => {
  const t = useTranslations('werewolf');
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
    : canActInNightWerewolf
      ? WerewolfActionType.KILL_VOTE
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
    [WerewolfPhase.LOBBY]: t('phase.lobby'),
    [WerewolfPhase.NIGHT_DOCTOR]: t('phase.nightDoctor'),
    [WerewolfPhase.NIGHT_WEREWOLF]: t('phase.nightWerewolf'),
    [WerewolfPhase.NIGHT_SEER]: t('phase.nightSeer'),
    [WerewolfPhase.NIGHT_WITCH]: t('phase.nightWitch'),
    [WerewolfPhase.DAY_DAWN]: t('phase.dayDawn'),
    [WerewolfPhase.DAY_VOTE]: t('phase.dayVote'),
    [WerewolfPhase.HUNTER_SHOT]: t('phase.hunterShot'),
    [WerewolfPhase.GAME_OVER]: t('phase.gameOver'),
  };
  const witchVictimName = canActInNightWitch
    ? (matchState.players.find((player) => player.id === witchVictimId)?.name ??
      null)
    : null;
  const phasePrompt =
    activeActionType === WerewolfActionType.PROTECT
      ? t('board.doctorPrompt')
      : activeActionType === WerewolfActionType.KILL_VOTE
        ? t('board.werewolfPrompt')
        : activeActionType === WerewolfActionType.INSPECT
          ? t('board.seerPrompt')
          : activeActionType === WerewolfActionType.WITCH_HEAL
            ? witchVictimName
              ? `${t('board.witchVictim', { name: witchVictimName })} ${t('board.witchPrompt')}`
              : `${t('board.witchNoVictim')} ${t('board.witchPrompt')}`
            : activeActionType === WerewolfActionType.ELIMINATE_VOTE
              ? t('board.votePrompt')
              : activeActionType === WerewolfActionType.HUNTER_SHOT
                ? t('board.hunterPrompt')
                : null;
  const dawnText =
    matchState.phase === WerewolfPhase.DAY_DAWN
      ? matchState.lastNightEliminatedId
        ? t('dawn.eliminated', {
            name:
              matchState.players.find(
                (player) => player.id === matchState.lastNightEliminatedId,
              )?.name ?? '',
          })
        : t('dawn.safe')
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
            {t('board.round', { round: matchState.round })}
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
            // Role portraits are safe to show only on the local player's own
            // tile (only they see their screen) and on eliminated players'
            // tiles (their role is public once they die). Alive strangers
            // keep only their avatar — their role must stay secret.
            const showRoleImage =
              player.id === localPlayer?.id || !player.isAlive;
            const isWitchVictim =
              canActInNightWitch && player.id === witchVictimId;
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
                  isSelected
                    ? 'bg-accent'
                    : isWitchVictim
                      ? 'bg-muted/40 ring-1 ring-destructive'
                      : 'bg-muted/40'
                } ${player.isAlive ? 'opacity-100' : 'opacity-50'}`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1">
                    {showRoleImage ? (
                      <TileRoleImage
                        role={player.role}
                        name={player.name}
                        avatarUrl={player.avatarUrl}
                      />
                    ) : (
                      <Avatar
                        size="default"
                        src={player.avatarUrl}
                        alt={player.name}
                        fallback={player.name.slice(0, 1).toUpperCase()}
                        className="shrink-0"
                      />
                    )}
                    <span className="truncate text-sm font-medium text-foreground">
                      {player.name}
                    </span>
                    {(player.isBot || isBotDisplayName(player.name)) && (
                      <span className="shrink-0 rounded bg-muted px-1 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
                        BOT
                      </span>
                    )}
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {player.isAlive ? t('board.alive') : t('board.out')}
                  </span>
                </div>
                <Button
                  size="sm"
                  variant={isSelected ? 'default' : 'secondary'}
                  disabled={!isSelectable}
                  onClick={() => onSelectTarget(player.id)}
                >
                  {isSelected ? t('board.selected') : t('board.select')}
                </Button>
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
                {t('board.skip')}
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
                {t('board.heal')}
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
                {t('board.poison')}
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
                  {t('board.skip')}
                </Button>
                <Button
                  size="sm"
                  variant="default"
                  disabled={!selectedTargetId}
                  onClick={() =>
                    onConfirmAction(activeActionType, selectedTargetId)
                  }
                >
                  {t('board.confirm')}
                </Button>
              </>
            )
          )}
          {isHost && matchState.phase === WerewolfPhase.DAY_VOTE && (
            <Button size="sm" variant="secondary" onClick={onFinalizeDayVote}>
              {t('board.resolveVote')}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
