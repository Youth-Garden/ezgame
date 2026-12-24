import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Icons } from "@/shared/icons";
import type { BidaPowerBarHandlers } from "../hooks/use-bida-cue-interaction";
import { BidaTurnState } from "../types";
import { BidaPowerBar } from "./bida-power-bar";

interface BidaActionBarProps {
  isOpponentOnline: boolean;
  isMyTurn: boolean;
  turnState: BidaTurnState;
  isDragging: boolean;
  power: number;
  english: { x: number; y: number };
  onOpenSpinModal: () => void;
  onCancelShot: () => void;
  onNudgeAim: (steps: number) => void;
  powerBarHandlers: BidaPowerBarHandlers;
}

export function BidaActionBar({
  isOpponentOnline,
  isMyTurn,
  turnState,
  isDragging,
  power,
  english,
  onOpenSpinModal,
  onCancelShot,
  onNudgeAim,
  powerBarHandlers,
}: BidaActionBarProps) {
  const t = useTranslations("game");

  const isVisible =
    isOpponentOnline &&
    isMyTurn &&
    (turnState === BidaTurnState.AIMING ||
      turnState === BidaTurnState.BALL_IN_HAND);

  // The space is always reserved, and every cell keeps its size while
  // charging, so neither the table nor the power bar moves under the pointer.
  return (
    <Card
      variant="solid"
      className={`mt-3.5 grid grid-cols-[auto_minmax(0,1fr)_7.5rem] items-center gap-2 sm:gap-4 w-full h-14 px-3 sm:px-5 text-xs text-foreground transition-opacity duration-200 select-none [@media(orientation:landscape)_and_(max-height:500px)]:mt-0 [@media(orientation:landscape)_and_(max-height:500px)]:h-auto [@media(orientation:landscape)_and_(max-height:500px)]:p-2 [@media(orientation:landscape)_and_(max-height:500px)]:grid-cols-1 [@media(orientation:landscape)_and_(max-height:500px)]:grid-rows-[auto_minmax(0,1fr)_auto] ${
        isVisible
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none invisible"
      }`}
    >
      <div className="flex items-center justify-center gap-1.5">
        <Button
          variant="secondary"
          size="icon"
          disabled={isDragging}
          onClick={() => onNudgeAim(-1)}
          aria-label={t("aimLeft")}
          title={t("aimLeft")}
        >
          <Icons name="arrow-left" size={16} />
        </Button>
        <Button
          variant="secondary"
          size="icon"
          disabled={isDragging}
          onClick={() => onNudgeAim(1)}
          aria-label={t("aimRight")}
          title={t("aimRight")}
        >
          <Icons name="arrow-right" size={16} />
        </Button>
        <span className="hidden lg:inline pl-2 font-medium text-muted-foreground">
          {t("dragOrSpace")}
        </span>
      </div>

      <BidaPowerBar power={power} handlers={powerBarHandlers} />

      <div className="flex min-w-0 justify-center">
        {isDragging ? (
          <Button
            variant="destructive"
            size="sm"
            onClick={onCancelShot}
            className="gap-1.5 max-w-full"
            title={t("cancelShotHint")}
          >
            <Icons name="close" size={14} />
            <span className="truncate">{t("cancelShot")}</span>
          </Button>
        ) : (
          <Button
            variant="subtle"
            size="sm"
            onClick={onOpenSpinModal}
            className="gap-2 max-w-full"
            title={t("cueBallSpin")}
          >
            <div className="relative w-5 h-5 rounded-full bg-background shadow-xs flex items-center justify-center overflow-hidden shrink-0">
              <div
                className="absolute w-1.5 h-1.5 rounded-full bg-destructive transition-transform duration-75"
                style={{
                  transform: `translate(${english.x * 6}px, ${-english.y * 6}px)`,
                }}
              />
            </div>
            <span className="truncate font-semibold text-foreground">
              {english.y > 0.25
                ? t("follow")
                : english.y < -0.25
                  ? t("draw")
                  : t("spin")}
            </span>
          </Button>
        )}
      </div>
    </Card>
  );
}
