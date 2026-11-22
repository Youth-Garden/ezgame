"use client";

import { useEffect } from "react";

/**
 * Custom hook to lock body scrolling when a modal/dialog/sheet is open.
 * Automatically handles scrollbar width measurement to prevent layout shift (scrollbar jump).
 */
export function useLockBodyScroll(isLocked: boolean = true): void {
  useEffect(() => {
    if (!isLocked || typeof window === "undefined") return;

    const originalOverflow = document.body.style.overflow;

    // Lock scrolling on body without adding manual paddingRight,
    // as scrollbar-gutter: stable already preserves the exact scrollbar space.
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isLocked]);
}
