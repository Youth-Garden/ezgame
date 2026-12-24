"use client";

import * as React from "react";
import { cn } from "@/shared/lib/utils";

export interface SwitchProps extends Omit<
  React.ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange"
> {
  checked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "sm" | "default";
}

export const Switch = React.forwardRef<HTMLButtonElement, SwitchProps>(
  (
    {
      className,
      checked = false,
      onCheckedChange,
      disabled,
      size = "default",
      ...props
    },
    ref,
  ) => {
    const isSm = size === "sm";

    return (
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        ref={ref}
        onClick={(event) => {
          event.stopPropagation();
          if (!disabled) {
            onCheckedChange?.(!checked);
          }
        }}
        className={cn(
          "peer group/switch relative inline-flex pointer-coarse:after:absolute pointer-coarse:after:-inset-[13px] pointer-coarse:after:content-[''] shrink-0 cursor-pointer items-center rounded-full border transition-all outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background disabled:cursor-not-allowed disabled:opacity-50 select-none",
          isSm ? "h-[16px] w-[26px]" : "h-[20px] w-[34px]",
          checked
            ? "bg-primary border-primary"
            : "bg-secondary border-border/80 hover:bg-muted/90",
          className,
        )}
        {...props}
      >
        <span
          className={cn(
            "pointer-events-none block rounded-full ring-0 transition-transform shadow-xs",
            isSm ? "size-3" : "size-4",
            checked
              ? "translate-x-[calc(100%-2px)] bg-primary-foreground"
              : "translate-x-0.5 bg-foreground/80 dark:bg-foreground",
          )}
        />
      </button>
    );
  },
);

Switch.displayName = "Switch";
