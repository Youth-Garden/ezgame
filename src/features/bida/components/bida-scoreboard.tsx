import { GameScoreboard } from '@/shared/components/game-scoreboard';
import { SpreadPing } from '@/shared/components/spread-ping';
import { Badge } from '@/shared/components/ui/badge';
import { Button } from '@/shared/components/ui/button';
import { Icons } from '@/shared/icons';
import {
  PlayerRole,
  type GameWinner,
  type PlayerProfile,
} from '@/shared/types';
import { useTranslations } from 'next-intl';
import { BidaBall, BidaBallType, BidaFoulCode } from '../types';
import { BidaBallItem } from './bida-ball-item';

interface BidaScoreboardProps {
  currentTurn: PlayerRole.HOST | PlayerRole.GUEST;
  myRole: PlayerRole;
  winner?: GameWinner | null;
  balls: BidaBall[];
  lastFoul?: BidaFoulCode | null;
  assignedGroups?: {
    [PlayerRole.HOST]: BidaBallType | null;
    [PlayerRole.GUEST]: BidaBallType | null;
  };
  myProfile?: PlayerProfile;
  opponentProfile?: {
    name: string;
    avatarUrl: string;
    role: PlayerRole;
  } | null;
  isOpponentOnline?: boolean;
  timeLeft?: number;
  timeFraction?: number;
  isTimerWarning?: boolean;
  isGameStarted?: boolean;
  isHost?: boolean;
  onStartGame?: () => void;
  /** Length of the shot clock, for the timer ring. */
  shotClockSeconds?: number;
  /** Shown instead of whose turn it is, for example while the balls roll. */
  activityText?: string | null;
}

export function BidaScoreboard({
  currentTurn,
  myRole,
  winner,
  balls,
  lastFoul,
  assignedGroups,
  myProfile,
  opponentProfile,
  isOpponentOnline = false,
  timeLeft,
  timeFraction,
  isTimerWarning = false,
  isGameStarted = true,
  isHost = false,
  onStartGame,
  shotClockSeconds = 45,
  activityText = null,
}: BidaScoreboardProps) {
  const t = useTranslations('game');
  const isGameFinished = Boolean(winner);
  const isReadyToStart = isOpponentOnline && !isGameStarted && !isGameFinished;
  const isMyTurn = !isGameFinished && isGameStarted && currentTurn === myRole;

  const solidBalls = balls.filter((b) => b.type === BidaBallType.SOLIDS);
  const stripeBalls = balls.filter((b) => b.type === BidaBallType.STRIPES);

  const eightBall = balls.find((b) => b.type === BidaBallType.EIGHT_BALL);
  const isEightBallPocketed = eightBall?.isPocketed;

  const isMeX = myRole !== PlayerRole.GUEST;
  const myRoleKey = isMeX ? PlayerRole.HOST : PlayerRole.GUEST;
  const opponentRoleKey = isMeX ? PlayerRole.GUEST : PlayerRole.HOST;

  const myGroup = assignedGroups?.[myRoleKey] ?? null;
  const opponentGroup = assignedGroups?.[opponentRoleKey] ?? null;

  const myName = myProfile?.name || t('you');
  const opponentName = opponentProfile?.name || t('opponent');

  const isMyActiveTurn =
    !isGameFinished && isGameStarted && currentTurn === myRoleKey;
  const isOpponentActiveTurn =
    !isGameFinished && isGameStarted && currentTurn === opponentRoleKey;

  return (
    <GameScoreboard.Root className="py-1 sm:py-1 min-h-[44px] sm:min-h-[48px]">
      {/* Player (You) */}
      <GameScoreboard.Left
        name={myName}
        avatarUrl={myProfile?.avatarUrl}
        fallbackText={myName.slice(0, 1).toUpperCase()}
        isActiveTurn={isMyActiveTurn}
        activeColor="amber"
        timer={
          !isGameFinished && isGameStarted
            ? {
                timeLeft,
                timeFraction,
                isWarning: isTimerWarning,
                totalTime: shotClockSeconds,
              }
            : undefined
        }
        badge={
          myGroup === null ? null : (
            <Badge
              variant={myGroup === BidaBallType.SOLIDS ? 'solids' : 'stripes'}
              size="sm"
              className="shrink-0"
            >
              {myGroup === BidaBallType.SOLIDS ? t('solids') : t('stripes')}
            </Badge>
          )
        }
      >
        {myGroup !== null && (
          <div className="flex items-center gap-1 sm:gap-1.5 mt-1.5 px-2 py-1 rounded-full bg-secondary/50 dark:bg-muted/40 shrink-0">
            {(myGroup === BidaBallType.STRIPES ? stripeBalls : solidBalls).map(
              (b) => (
                <BidaBallItem key={b.id} id={b.id} ball={b} size="sm" />
              ),
            )}
          </div>
        )}
      </GameScoreboard.Left>

      {/* Center: Turn Info & Foul Notice */}
      <GameScoreboard.Center
        isWaiting={!isOpponentOnline && !isGameFinished}
        waitingText={t('waitingForOpponent')}
        turnText={
          isGameFinished ? (
            t('matchOver', { defaultMessage: 'Trận đấu kết thúc' })
          ) : isReadyToStart ? (
            isHost ? (
              <Button
                variant="default"
                size="sm"
                onClick={onStartGame}
                className="text-[11px] sm:text-xs font-bold gap-1 px-3 py-1 shadow-md hover:scale-105 transition-transform"
              >
                <Icons name="check" size={13} />
                <span>{t('startGame')}</span>
              </Button>
            ) : (
              <Badge
                variant="warning"
                size="sm"
                className="whitespace-nowrap text-[10px] sm:text-xs px-2.5 py-1 font-bold inline-flex items-center gap-1.5"
              >
                <SpreadPing variant="amber" size="xs" />
                <span>{t('waitingForHost')}</span>
              </Badge>
            )
          ) : activityText ? (
            activityText
          ) : isMyTurn ? (
            t('yourTurn')
          ) : (
            t('opponentAiming')
          )
        }
        notice={
          !isGameFinished && isGameStarted ? (
            isEightBallPocketed ? (
              <span className="text-[10px] font-bold text-rose-500 uppercase">
                {t('eightBallPocketed')}
              </span>
            ) : lastFoul ? (
              <span className="text-[10px] text-rose-500 dark:text-rose-400 font-bold tracking-tight text-center animate-in fade-in duration-150">
                {t(`bidaFoul.${lastFoul}`)}
              </span>
            ) : null
          ) : null
        }
      />

      {/* Opponent */}
      <GameScoreboard.Right
        name={opponentName}
        avatarUrl={opponentProfile?.avatarUrl}
        fallbackText={opponentName.slice(0, 1).toUpperCase()}
        isActiveTurn={isOpponentActiveTurn}
        activeColor="sky"
        timer={
          !isGameFinished && isGameStarted
            ? {
                timeLeft,
                timeFraction,
                isWarning: isTimerWarning,
                totalTime: shotClockSeconds,
              }
            : undefined
        }
        badge={
          opponentGroup === null ? null : (
            <Badge
              variant={
                opponentGroup === BidaBallType.STRIPES ? 'stripes' : 'solids'
              }
              size="sm"
              className="shrink-0"
            >
              {opponentGroup === BidaBallType.STRIPES
                ? t('stripes')
                : t('solids')}
            </Badge>
          )
        }
      >
        {opponentGroup !== null && (
          <div className="flex items-center gap-1 sm:gap-1.5 mt-1.5 px-2 py-1 rounded-full bg-secondary/50 dark:bg-muted/40 shrink-0">
            {(opponentGroup === BidaBallType.SOLIDS
              ? solidBalls
              : stripeBalls
            ).map((b) => (
              <BidaBallItem key={b.id} id={b.id} ball={b} size="sm" />
            ))}
          </div>
        )}
      </GameScoreboard.Right>
    </GameScoreboard.Root>
  );
}
