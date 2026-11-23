"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { usePortalStore } from "@/shared/store/portal.store";

/**
 * Headless Hook that monitors route changes away from game play routes (/play/*)
 * and automatically dismisses all open modals/portals to prevent lingering overlays.
 */
export function useSyncPlayRouteCleanup() {
  const pathname = usePathname();

  useEffect(() => {
    // When navigating away from any /play route (e.g. back to lobby or home)
    if (pathname && !pathname.startsWith("/play")) {
      usePortalStore.getState().closeAllPortals();
    }
  }, [pathname]);
}
