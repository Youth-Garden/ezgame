"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { useAppStore } from "@/shared/store/app.store";
import { isSupabaseConfigured as checkSupabase } from "@/shared/lib/supabase";

export interface NetworkState {
  online: boolean | null;
}

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getSnapshot(): boolean {
  return navigator.onLine;
}

function getServerSnapshot(): boolean {
  return true;
}

export function useSyncNetwork(): NetworkState {
  const isOnline = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const [mounted, setMounted] = useState(false);
  const setIsOnline = useAppStore((state) => state.setIsOnline);
  const setIsSupabaseConfigured = useAppStore(
    (state) => state.setIsSupabaseConfigured,
  );

  useEffect(() => {
    setMounted(true);
    setIsSupabaseConfigured(checkSupabase());
  }, [setIsSupabaseConfigured]);

  useEffect(() => {
    setIsOnline(Boolean(isOnline));
    if (!mounted) return;
    if (isOnline) {
      console.log("[NetworkSync] Internet connection restored.");
    } else {
      console.warn("[NetworkSync] Internet connection lost.");
    }
  }, [isOnline, mounted, setIsOnline]);

  return { online: isOnline };
}
