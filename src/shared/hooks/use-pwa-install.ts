"use client";

import { useState, useEffect, useCallback } from "react";

export type InstallPlatformTab = "ios" | "android" | "desktop";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
}

interface NavigatorWithStandalone extends Navigator {
  standalone?: boolean;
}

export interface PwaInstallState {
  isInstalled: boolean;
  isInstallable: boolean;
  isIos: boolean;
  isSafari: boolean;
  isAndroid: boolean;
  recommendedPlatform: InstallPlatformTab;
  canPromptNative: boolean;
  promptInstall: () => Promise<"accepted" | "dismissed" | "manual">;
}

function detectStandaloneMode(): boolean {
  if (typeof window === "undefined") return false;
  const matchesDisplayMode = window.matchMedia(
    "(display-mode: standalone)",
  ).matches;
  const isIosStandalone = Boolean(
    (window.navigator as NavigatorWithStandalone).standalone,
  );
  return matchesDisplayMode || isIosStandalone;
}

export function usePwaInstall(): PwaInstallState {
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [isInstalled, setIsInstalled] = useState<boolean>(false);
  const [isIos, setIsIos] = useState<boolean>(false);
  const [isSafari, setIsSafari] = useState<boolean>(false);
  const [isAndroid, setIsAndroid] = useState<boolean>(false);

  useEffect(() => {
    setIsInstalled(detectStandaloneMode());

    const userAgent = window.navigator.userAgent || "";
    const iosDetected = /iPad|iPhone|iPod/.test(userAgent);
    const androidDetected = /Android/.test(userAgent);
    const safariDetected =
      /Safari/.test(userAgent) &&
      !/Chrome|CriOS|FxiOS|EdgiOS|OPR/.test(userAgent);

    setIsIos(iosDetected);
    setIsAndroid(androidDetected);
    setIsSafari(safariDetected);

    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setDeferredPrompt(event as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setIsInstalled(true);
      setDeferredPrompt(null);
    };

    const displayModeQuery = window.matchMedia("(display-mode: standalone)");
    const handleDisplayModeChange = () => {
      setIsInstalled(detectStandaloneMode());
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleAppInstalled);
    displayModeQuery.addEventListener("change", handleDisplayModeChange);

    return () => {
      window.removeEventListener(
        "beforeinstallprompt",
        handleBeforeInstallPrompt,
      );
      window.removeEventListener("appinstalled", handleAppInstalled);
      displayModeQuery.removeEventListener("change", handleDisplayModeChange);
    };
  }, []);

  const promptInstall = useCallback(async (): Promise<
    "accepted" | "dismissed" | "manual"
  > => {
    if (deferredPrompt) {
      await deferredPrompt.prompt();
      const choiceResult = await deferredPrompt.userChoice;
      setDeferredPrompt(null);
      if (choiceResult.outcome === "accepted") {
        setIsInstalled(true);
      }
      return choiceResult.outcome;
    }
    return "manual";
  }, [deferredPrompt]);

  const recommendedPlatform: InstallPlatformTab = isIos
    ? "ios"
    : isAndroid
      ? "android"
      : "desktop";

  return {
    isInstalled,
    isInstallable:
      Boolean(deferredPrompt) || isIos || isAndroid || isSafari || true,
    isIos,
    isSafari,
    isAndroid,
    recommendedPlatform,
    canPromptNative: Boolean(deferredPrompt),
    promptInstall,
  };
}
