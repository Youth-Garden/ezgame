"use client";

import { useLockBodyScroll } from "@/shared/hooks/use-lock-body-scroll";
import { usePortalStore } from "@/shared/store/portal.store";
import { useEffect, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { Backdrop } from "./backdrop";

const emptySubscribe = () => () => {};

export const PortalRenderer = () => {
  const { portals, onDismiss } = usePortalStore();

  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isAnyOpen = portals.some((p) => p.isOpen);

  // Lock body scroll whenever at least one portal is opened and active
  useLockBodyScroll(isClient && isAnyOpen);

  // Close top-most portal when Escape is pressed
  useEffect(() => {
    if (!isClient || portals.length === 0) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        const topOpenPortal = [...portals].reverse().find((p) => p.isOpen);
        if (topOpenPortal && !topOpenPortal.disableCloseByBackdrop) {
          if (topOpenPortal.onDismiss) {
            topOpenPortal.onDismiss();
          } else {
            onDismiss(topOpenPortal.id);
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isClient, portals, onDismiss]);

  if (!isClient || portals.length === 0) return null;

  // Identify the top-most active portal that requests a backdrop
  const activeBackdropIndex = portals.reduce((lastIdx, p, idx) => {
    if (!p.disableBackdrop && p.isOpen) return idx;
    return lastIdx;
  }, -1);

  const hasActiveBackdrop = activeBackdropIndex !== -1;
  const backdropZIndex = 50 + activeBackdropIndex * 10;

  const handleBackdropPress = () => {
    const topPortal = [...portals]
      .reverse()
      .find((p) => !p.disableBackdrop && p.isOpen);
    if (topPortal && !topPortal.disableCloseByBackdrop) {
      if (topPortal.onDismiss) {
        topPortal.onDismiss();
      } else {
        onDismiss(topPortal.id);
      }
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
      {/* Exactly ONE global backdrop rendered right below the highest active dialog */}
      {hasActiveBackdrop && (
        <Backdrop
          isOpen={true}
          onPress={handleBackdropPress}
          style={{ zIndex: backdropZIndex }}
        />
      )}

      {/* Render all stacked modal/dialog instances */}
      {portals.map((instance, index) => {
        const Component = instance.component;
        // Inactive dialogs below the active one sit beneath the backdrop; active ones sit above
        const contentZIndex = 50 + index * 10 + 1;

        return (
          <div
            key={instance.id}
            style={{ zIndex: contentZIndex }}
            className="absolute inset-0 flex items-end sm:items-center justify-center p-0 sm:p-4 pointer-events-none"
          >
            {/* On mobile this wrapper is full-screen and sits above the global backdrop, so the backdrop never receives taps — empty-area taps on the wrapper itself are the backdrop taps. */}
            <div
              onClick={(event) => {
                if (event.target === event.currentTarget) {
                  handleBackdropPress();
                }
              }}
              className="pointer-events-auto w-full sm:w-auto h-full sm:h-auto flex justify-center items-end sm:items-center transition-[width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]"
            >
              <Component
                id={instance.id}
                data={instance.data}
                isOpen={instance.isOpen}
                onDismiss={
                  instance.onDismiss
                    ? instance.onDismiss
                    : () => onDismiss(instance.id)
                }
              />
            </div>
          </div>
        );
      })}
    </div>,
    document.body,
  );
};
