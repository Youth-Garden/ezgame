import { cn } from "@/shared/lib/utils";

export interface SpreadPingProps {
  /**
   * Color theme variant
   * - primary: Brand primary blue
   * - emerald / success: Green for ready / online / connect states
   * - amber / warning: Amber for waiting opponent / caution
   * - rose / destructive: Red for checkmate / danger
   * - sky: Cyan/sky
   */
  variant?: "primary" | "emerald" | "amber" | "rose" | "sky";
  /**
   * Size presets:
   * - xs: w-2 h-2 container, center dot w-1 h-1
   * - sm: w-2.5 h-2.5 container, center dot w-1.5 h-1.5
   * - md: w-3.5 h-3.5 container, center dot w-2 h-2
   * - lg: w-5 h-5 container, center dot w-2.5 h-2.5
   */
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
  pingClassName?: string;
  dotClassName?: string;
}

const COLOR_MAP = {
  primary: {
    dot: "bg-primary ring-primary/20",
    ping: "bg-primary/40 ring-1 ring-primary/30",
  },
  emerald: {
    dot: "bg-emerald-500 ring-emerald-500/20",
    ping: "bg-emerald-400/40 ring-1 ring-emerald-400/30",
  },
  amber: {
    dot: "bg-amber-500 ring-amber-500/20",
    ping: "bg-amber-400/40 ring-1 ring-amber-400/30",
  },
  rose: {
    dot: "bg-rose-500 ring-rose-500/20",
    ping: "bg-rose-400/40 ring-1 ring-rose-400/30",
  },
  sky: {
    dot: "bg-sky-500 ring-sky-500/20",
    ping: "bg-sky-400/40 ring-1 ring-sky-400/30",
  },
} as const;

const CONTAINER_SIZE_MAP = {
  xs: "w-2.5 h-2.5",
  sm: "w-3 h-3",
  md: "w-4 h-4",
  lg: "w-5 h-5",
} as const;

const DOT_SIZE_MAP = {
  xs: "w-1 h-1",
  sm: "w-1.5 h-1.5",
  md: "w-2 h-2",
  lg: "w-2.5 h-2.5",
} as const;

/**
 * Reusable SpreadPing component (radar pulse / spread ping effect)
 * Precision radar ping with a refined, compact center orb and layered wave spread.
 */
export function SpreadPing({
  variant = "primary",
  size = "sm",
  className,
  pingClassName,
  dotClassName,
}: SpreadPingProps) {
  const color = COLOR_MAP[variant];
  const containerSize = CONTAINER_SIZE_MAP[size];
  const dotSize = DOT_SIZE_MAP[size];

  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        containerSize,
        className,
      )}
      aria-hidden="true"
    >
      {/* Outer spreading radar pulse (fade-out wave) */}
      <span
        className={cn(
          "absolute inline-flex h-full w-full rounded-full animate-ping opacity-60 duration-1000",
          color.ping,
          pingClassName,
        )}
      />
      {/* Ambient glow backing */}
      <span
        className={cn(
          "absolute inline-flex rounded-full opacity-40 blur-[1px]",
          dotSize,
          color.dot,
        )}
      />
      {/* Precision compact center orb */}
      <span
        className={cn(
          "relative inline-flex rounded-full shadow-xs ring-2",
          dotSize,
          color.dot,
          dotClassName,
        )}
      />
    </span>
  );
}
