import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { BidaBallType } from "../types";
import {
  BallInHand,
  BreakChoice,
  MatchPhase,
  type BallGroup,
  type MatchState,
  type PocketId,
} from "../types/match";
import type { MatchNotice } from "../types/match-driver";
import { requiresPocketCall } from "../utils/match/group-rules";

interface BidaMatchStatusProps {
  state: MatchState;
  /** The player at this device is the one who acts now. */
  canAct: boolean;
  notice: MatchNotice | null;
  isPlacingCueBall: boolean;
  calledPocket: PocketId | null;
  onTogglePlacing: () => void;
  onChooseGroup: (group: BallGroup) => void;
  onBreakDecision: (choice: BreakChoice) => void;
}

/**
 * One line between the scoreboard and the table: what the match waits for,
 * the buttons for a decision, and what was refused. Its height is fixed so
 * the table never moves.
 */
export function BidaMatchStatus({
  state,
  canAct,
  notice,
  isPlacingCueBall,
  calledPocket,
  onTogglePlacing,
  onChooseGroup,
  onBreakDecision,
}: BidaMatchStatusProps) {
  const t = useTranslations("game");
  const { phase } = state;
  const isChoosingGroup = phase === MatchPhase.CHOOSING_GROUP;
  const isDecidingBreak = phase === MatchPhase.BREAK_DECISION;
  const hasBallInHand = canAct && state.ballInHand !== BallInHand.NONE;

  const getPrompt = (): string | null => {
    if (state.result) return t(`bidaEndReason.${state.result.reason}`);
    if (isChoosingGroup) {
      return t(
        canAct ? "bidaMatch.chooseGroup" : "bidaMatch.opponentChoosingGroup",
      );
    }
    if (isDecidingBreak) {
      return t(
        canAct ? "bidaMatch.breakDecision" : "bidaMatch.opponentBreakDecision",
      );
    }
    if (!canAct) return null;
    if (requiresPocketCall(state)) {
      return t(
        calledPocket ? "bidaMatch.pocketCalled" : "bidaMatch.callPocket",
      );
    }
    if (hasBallInHand && isPlacingCueBall) {
      return t(
        state.ballInHand === BallInHand.BEHIND_HEAD_STRING
          ? "bidaMatch.placeCueBallBehindLine"
          : "bidaMatch.placeCueBall",
      );
    }
    return phase === MatchPhase.BREAK ? t("bidaMatch.breakShot") : null;
  };

  const prompt = getPrompt();

  return (
    <div
      role="status"
      aria-live="polite"
      data-testid="bida-match-status"
      data-phase={phase}
      className="flex min-h-9 w-full max-w-[720px] flex-wrap items-center justify-center gap-x-3 gap-y-1 px-2 text-center text-xs font-semibold"
    >
      {notice ? (
        <span data-testid="bida-notice" className="text-destructive">
          {t(`bidaNotice.${notice}`)}
        </span>
      ) : (
        prompt && <span className="text-muted-foreground">{prompt}</span>
      )}

      {canAct && isChoosingGroup && (
        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onChooseGroup(BidaBallType.SOLIDS)}
          >
            {t("solids")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onChooseGroup(BidaBallType.STRIPES)}
          >
            {t("stripes")}
          </Button>
        </div>
      )}

      {canAct && isDecidingBreak && (
        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => onBreakDecision(BreakChoice.PLAY_ON)}
          >
            {t("bidaMatch.playOn")}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => onBreakDecision(BreakChoice.RERACK)}
          >
            {t("bidaMatch.rerack")}
          </Button>
        </div>
      )}

      {hasBallInHand && !isChoosingGroup && !isDecidingBreak && (
        <Button variant="secondary" size="sm" onClick={onTogglePlacing}>
          {t(
            isPlacingCueBall
              ? "bidaMatch.aimFromHere"
              : "bidaMatch.moveCueBall",
          )}
        </Button>
      )}
    </div>
  );
}
