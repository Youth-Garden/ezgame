"use client";

import * as React from "react";
import { cn } from "@/shared/lib/utils";
import { useRipple } from "@/shared/hooks/use-ripple";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
    "default" | "secondary" | "outline" | "ghost" | "subtle" | "destructive";
  /** `cell` fills its parent and has no minimum size: board cells and letter keys only. */
  size?: "default" | "sm" | "lg" | "icon" | "icon-sm" | "cell";
  enableRipple?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      className,
      variant = "default",
      size = "default",
      type = "button",
      enableRipple = true,
      onClick,
      children,
      ...props
    },
    ref,
  ) => {
    const { createRipple, RippleContainer } = useRipple<HTMLButtonElement>();

    const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
      if (enableRipple) {
        createRipple(event);
      }
      onClick?.(event);
    };

    const baseStyles =
      "relative overflow-hidden inline-flex items-center justify-center font-normal tracking-normal transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 select-none active:scale-[0.98] cursor-pointer";

    const variantStyles = {
      default:
        "bg-primary text-primary-foreground font-medium hover:opacity-90 shadow-none border-none rounded-full active:scale-[0.99]",
      secondary:
        "bg-control-bg text-foreground hover:bg-control-bg-hover shadow-none border-none rounded-full",
      subtle:
        "bg-muted text-foreground hover:bg-secondary shadow-none border-none rounded-full",
      outline:
        "bg-control-bg hover:bg-control-bg-hover text-foreground shadow-none border-none rounded-full",
      ghost:
        "text-muted-foreground hover:text-foreground hover:bg-control-bg-hover shadow-none border-none rounded-full",
      destructive:
        "bg-destructive text-destructive-foreground font-medium hover:bg-destructive/90 shadow-none border-none rounded-full active:scale-[0.99]",
    };

    const touchTarget =
      "pointer-coarse:min-h-[44px] pointer-coarse:min-w-[44px]";

    const sizeStyles = {
      default: `h-9 px-4 py-2 text-sm ${touchTarget}`,
      sm: `h-8 px-3 text-xs ${touchTarget}`,
      lg: `h-10 px-5 text-sm ${touchTarget}`,
      icon: `h-9 w-9 p-0 ${touchTarget}`,
      "icon-sm": `h-8 w-8 p-0 ${touchTarget}`,
      cell: "h-full w-full min-h-0 min-w-0 p-0 disabled:opacity-100 focus-visible:ring-inset focus-visible:ring-offset-0",
    };

    return (
      <button
        ref={ref}
        type={type}
        onClick={handleClick}
        className={cn(
          baseStyles,
          variantStyles[variant],
          sizeStyles[size],
          className,
        )}
        {...props}
      >
        {children}
        {enableRipple && <RippleContainer />}
      </button>
    );
  },
);

Button.displayName = "Button";
