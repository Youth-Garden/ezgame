"use client";

import { useEffect, useRef } from "react";

interface UseAutoFocusOptions {
  /** Delay in milliseconds before attempting focus (allows animation/portal mounting) */
  delayMs?: number;
  /** Whether auto-select text inside the input when focused */
  selectText?: boolean;
}

/**
 * Universal auto-focus hook for any Dialog, Sheet, Modal, or Popover component.
 * Ensures the target input/element reliably receives focus upon opening
 * without requiring ad-hoc setTimeout hacks in individual dialogs.
 */
export function useAutoFocus<T extends HTMLElement = HTMLInputElement>(
  isOpen: boolean | undefined,
  options: UseAutoFocusOptions = {},
) {
  const elementRef = useRef<T>(null);
  const { delayMs = 50, selectText = false } = options;

  useEffect(() => {
    if (!isOpen) return;

    const timer = setTimeout(() => {
      const el = elementRef.current;
      if (el) {
        el.focus();
        if (selectText && el instanceof HTMLInputElement) {
          el.select();
        }
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, [isOpen, delayMs, selectText]);

  return elementRef;
}
