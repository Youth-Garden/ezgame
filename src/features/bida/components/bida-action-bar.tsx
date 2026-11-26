import { useTranslations } from "next-intl";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Icons } from "@/shared/icons";
import { BidaTurnState } from "../types";

interface BidaActionBarProps {
  isOpponentOnline: boolean;
  isMyTurn: boolean;
  turnState: BidaTurnState;
  isDragging: boolean;
  power: number;
  english: { x: number; y: number };
  onOpenSpinModal: () => void;
  onCancelShot?: () => void;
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
}: BidaActionBarProps) {
  const t = useTranslations("game");

  const isVisible =
    isOpponentOnline && isMyTurn && turnState === BidaTurnState.AIMING;

  // Reserved fixed space (h-14 mt-3.5) with opacity transition prevents layout height jumping
  return (
    <Card
      variant="solid"
      className={`mt-3.5 flex items-center justify-between gap-4 w-full h-14 px-5 sm:px-6 text-xs text-foreground transition-all duration-200 select-none ${
        isVisible
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none invisible"
      }`}
    >
      <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
        {isDragging ? (
          <div className="flex items-center gap-2 sm:gap-2.5">
            <Badge
              variant="success"
              className="hidden sm:inline-flex font-bold tracking-wide"
            >
              {t("releaseToShoot")}
            </Badge>
            <Button
              variant="destructive"
              size="sm"
              onClick={onCancelShot}
              className="text-xs gap-1.5 shrink-0"
              title={t("cancelShotHint")}
            >
              <Icons name="close" size={14} />
              <span>{t("cancelShot")}</span>
              <kbd className="hidden md:inline-flex items-center px-1.5 py-0.5 rounded bg-destructive-foreground/20 font-mono text-[10px] leading-none">
                ESC
              </kbd>
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2 text-muted-foreground font-medium">
            <span className="font-extrabold tracking-wide text-foreground">
              DRAG & PULL
            </span>
            <span>
              or HOLD{" "}
              <kbd className="px-1.5 py-0.5 rounded bg-muted text-foreground font-bold font-mono text-[10px]">
                SPACE
              </kbd>
            </span>
          </div>
        )}
      </div>

      <div className="flex items-center gap-5 sm:gap-6">
        {/* 8-Ball Pool Style Power Meter */}
        <div className="flex items-center gap-2.5">
          <span className="font-black text-[10px] uppercase tracking-wider text-muted-foreground">
            {t("power")}
          </span>
          <div className="w-28 sm:w-36 h-3 bg-muted rounded-full overflow-hidden p-0.5 shadow-inner">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-500 rounded-full transition-all duration-75 shadow-sm"
              style={{ width: `${power}%` }}
            />
          </div>
          <span className="font-black text-xs text-foreground w-8 text-right font-mono">
            {Math.round(power)}%
          </span>
        </div>

        {/* Seamless Spin Capsule Button */}
        <Button
          variant="subtle"
          size="sm"
          onClick={onOpenSpinModal}
          className="gap-2"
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
          <span className="font-semibold text-foreground">
            {english.y > 0.25
              ? t("follow")
              : english.y < -0.25
                ? t("draw")
                : t("spin")}
          </span>
        </Button>
      </div>
    </Card>
  );
}
