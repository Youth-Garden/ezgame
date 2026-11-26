"use client";

import { dialogRouteDispatcher } from "@/shared/lib/dialog-route-dispatcher";
import { useSearchParams } from "next/navigation";
import { useEffect } from "react";

/**
 * Headless Hook registering and listening to URL Dialog queries globally across EzGame.
 * Dispatches mapped dialog handlers based on query parameters (?dialog=...).
 */
export function useSyncDialogRoute() {
  const searchParams = useSearchParams();

  useEffect(() => {
    if (!searchParams) return;
    const context = dialogRouteDispatcher.parseUrl(searchParams);
    if (context) {
      dialogRouteDispatcher.dispatch(context);
    }
  }, [searchParams]);

  useEffect(() => {
    const handlePopState = () => {
      if (typeof window === "undefined") return;
      const url = new URL(window.location.href);
      const context = dialogRouteDispatcher.parseUrl(url.searchParams);
      if (context) {
        dialogRouteDispatcher.dispatch(context);
      }
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);
}
