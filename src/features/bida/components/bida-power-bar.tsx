import { useTranslations } from "next-intl";
import type { CSSProperties } from "react";
import type { BidaPowerBarHandlers } from "../hooks/use-bida-cue-interaction";

interface BidaPowerBarProps {
  power: number;
  handlers: BidaPowerBarHandlers;
}

/** Lies flat under the table; stands upright beside it on landscape phones. */
export function BidaPowerBar({ power, handlers }: BidaPowerBarProps) {
  const t = useTranslations("game");
  const fillStyle: CSSProperties & Record<"--power", number> = {
    "--power": power / 100,
  };

  return (
    <div
      role="meter"
      aria-label={t("power")}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(power)}
      title={t("powerBarHint")}
      className="relative h-11 w-full min-w-0 touch-none cursor-grab active:cursor-grabbing overflow-hidden rounded-full bg-muted shadow-inner [@media(orientation:landscape)_and_(max-height:500px)]:h-full [@media(orientation:landscape)_and_(max-height:500px)]:w-14 [@media(orientation:landscape)_and_(max-height:500px)]:mx-auto"
      {...handlers}
    >
      <div
        className="pointer-events-none absolute inset-0 bg-primary/30 origin-left scale-x-[var(--power)] [@media(orientation:landscape)_and_(max-height:500px)]:origin-top [@media(orientation:landscape)_and_(max-height:500px)]:scale-x-100 [@media(orientation:landscape)_and_(max-height:500px)]:scale-y-[var(--power)]"
        style={fillStyle}
      />
      <span className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs font-bold tabular-nums text-foreground">
        {Math.round(power)}%
      </span>
    </div>
  );
}
