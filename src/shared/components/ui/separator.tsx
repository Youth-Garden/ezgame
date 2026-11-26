"use client";

import * as React from "react";
import { cn } from "@/shared/lib/utils";

export interface SeparatorProps
  extends React.HTMLAttributes<HTMLDivElement> {
  orientation?: "horizontal" | "vertical";
}

/**
 * Shared divider line. Uses the same color as the Card outline
 * (border-muted-foreground/20) so it stays visible on light and dark.
 * The generic border token is transparent in the light theme, so a
 * border-border divider disappears there.
 */
export function Separator({
  orientation = "horizontal",
  className,
  ...props
}: SeparatorProps) {
  return (
    <div
      role="separator"
      aria-orientation={orientation}
      className={cn(
        "shrink-0 border-muted-foreground/20",
        orientation === "horizontal"
          ? "border-t w-full"
          : "border-l h-full self-stretch",
        className,
      )}
      {...props}
    />
  );
}
