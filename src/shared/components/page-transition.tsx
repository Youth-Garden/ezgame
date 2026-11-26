"use client";

import * as React from "react";
import { cn } from "@/shared/lib/utils";
import { useAppStore } from "@/shared/store/app.store";

export interface PageTransitionProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "scale" | "fade" | "none";
  children: React.ReactNode;
}

export function PageTransition({
  variant = "scale",
  className,
  children,
  ...props
}: PageTransitionProps) {
  const isPageExiting = useAppStore((state) => state.isPageExiting);
  const setIsPageExiting = useAppStore((state) => state.setIsPageExiting);
  const [hasEntered, setHasEntered] = React.useState(false);

  React.useEffect(() => {
    // Reset exit state immediately when entering/mounting a new page
    setIsPageExiting(false);
    // Mark initial entry animation as complete
    const timer = setTimeout(() => {
      setHasEntered(true);
    }, 240);
    return () => clearTimeout(timer);
  }, [setIsPageExiting]);

  const variantClass = React.useMemo(() => {
    if (isPageExiting) {
      return variant === "fade"
        ? "animate-out fade-out duration-150 pointer-events-none"
        : variant === "scale"
          ? "animate-stage-scale-out"
          : "";
    }
    // Once entered, remove entry animation class so re-renders inside page never re-trigger transition
    if (hasEntered) {
      return "";
    }
    return variant === "scale"
      ? "animate-stage-scale"
      : variant === "fade"
        ? "animate-in fade-in duration-200"
        : "";
  }, [isPageExiting, hasEntered, variant]);

  return (
    <div
      className={cn("w-full flex-1 flex flex-col", variantClass, className)}
      {...props}
    >
      {children}
    </div>
  );
}
