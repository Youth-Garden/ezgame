"use client";

import React, { useCallback, useMemo, useState } from "react";
import { usePortalStore } from "@/shared/store/portal.store";
import type { PortalProps } from "@/shared/types/portal.types";

export function usePortal<T = unknown>(
  Component: React.ComponentType<PortalProps<T>>,
  options: {
    key?: string;
    disableCloseByBackdrop?: boolean;
    disableBackdrop?: boolean;
    onDismiss?: () => void;
  } = {},
): [(data?: T) => void, () => void, boolean] {
  const { onPresent, onDismiss: storeDismiss, portals } = usePortalStore();
  const {
    key,
    disableCloseByBackdrop = false,
    disableBackdrop = false,
    onDismiss: customOnDismiss,
  } = options;

  const [generatedId] = useState(
    () => key || `portal_${Math.random().toString(36).substring(7)}`,
  );

  const handleDismiss = useCallback(() => {
    customOnDismiss?.();
    storeDismiss(generatedId);
  }, [customOnDismiss, storeDismiss, generatedId]);

  const handlePresent = useCallback(
    (data?: T) => {
      onPresent({
        id: generatedId,
        component: Component as React.ComponentType<PortalProps<unknown>>,
        data,
        disableCloseByBackdrop,
        disableBackdrop,
        onDismiss: handleDismiss,
      });
    },
    [
      onPresent,
      Component,
      generatedId,
      disableCloseByBackdrop,
      disableBackdrop,
      handleDismiss,
    ],
  );

  const isOpen = useMemo(() => {
    return portals.some((portal) => portal.id === generatedId && portal.isOpen);
  }, [portals, generatedId]);

  return [handlePresent, handleDismiss, isOpen];
}

export function useCloseAllPortals() {
  const { closeAllPortals } = usePortalStore();
  return closeAllPortals;
}

export function useClosePortalById() {
  const { onDismiss } = usePortalStore();
  return useCallback((id: string) => onDismiss(id), [onDismiss]);
}

export function usePortalWithoutBackdrop<T = unknown>(
  Component: React.ComponentType<PortalProps<T>>,
  options: { key?: string; disableCloseByBackdrop?: boolean } = {},
) {
  return usePortal(Component, { ...options, disableBackdrop: true });
}
