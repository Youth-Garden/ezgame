"use client";

import { useEffect, useSyncExternalStore } from "react";
import { getTransportKind } from "@/shared/lib/realtime";
import { isSupabaseConfigured as checkSupabase } from "@/shared/lib/supabase";
import { useAppStore } from "@/shared/store/app.store";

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
  const setIsOnline = useAppStore((state) => state.setIsOnline);
  const setIsSupabaseConfigured = useAppStore(
    (state) => state.setIsSupabaseConfigured,
  );
  const setTransportKind = useAppStore((state) => state.setTransportKind);

  useEffect(() => {
    setIsSupabaseConfigured(checkSupabase());
    setTransportKind(getTransportKind());
  }, [setIsSupabaseConfigured, setTransportKind]);

  useEffect(() => {
    setIsOnline(Boolean(isOnline));
  }, [isOnline, setIsOnline]);

  return { online: isOnline };
}
