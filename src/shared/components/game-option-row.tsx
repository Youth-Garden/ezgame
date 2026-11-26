"use client";

import { ReactNode } from "react";
import { Icons } from "@/shared/icons";

export interface GameOptionRowProps {
  icon?: string;
  label: ReactNode;
  value: ReactNode;
  className?: string;
  children: ReactNode;
}

/**
 * Shared option row for the Create Room config card: semibold foreground
 * label (with optional muted icon) on the left, bold mono value on the
 * right, option buttons below. Used by every game, including Werewolf, so
 * all config labels share one style.
 */
export function GameOptionRow({
  icon,
  label,
  value,
  className = "",
  children,
}: GameOptionRowProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[11px] font-semibold text-foreground flex items-center gap-1">
          {icon ? (
            <Icons name={icon} size={12} className="text-muted-foreground" />
          ) : null}
          {label}
        </span>
        <span className="font-bold text-foreground font-mono">{value}</span>
      </div>
      {children}
    </div>
  );
}
