"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useClickAway } from "@uidotdev/usehooks";
import { usePortal } from "@/shared/components/portal";
import { GameType } from "@/shared/types/room";
import { RouteEnum } from "@/shared/constants/routes";
import { GameCard } from "../components/game-card";
import { RoomSelectionDialog } from "../components/room-selection-dialog";
import {
  SearchDialog,
  type SearchDialogData,
} from "../components/search-dialog";
import type { GameMetadata, GameRoomModalData } from "../types";
import {
  GAME_CATALOG_CONFIGS,
  SUPPORTED_LANGUAGES,
} from "../constants/lobby-config";
import { Icons } from "@/shared/icons";
import { Button } from "@/shared/components/ui/button";
import {
  useSyncLocale,
  useSyncTheme,
} from "@/shared/components/providers/updater/hooks";
import { UserProfileMenu } from "../components/user-profile-menu";
import { dialogRouteDispatcher } from "@/shared/lib/dialog-route-dispatcher";
import { DialogRouteType } from "@/shared/types/dialog-route.types";

export function LobbyPage() {
  const tLobby = useTranslations("lobby");
  const tGames = useTranslations("games");
  const tSearch = useTranslations("search");
  const tAbout = useTranslations("about");

  const { currentLocale, changeLocale } = useSyncLocale();
  const currentLang =
    SUPPORTED_LANGUAGES.find((item) => item.code === currentLocale) ||
    SUPPORTED_LANGUAGES[1];
  const { theme, toggleTheme } = useSyncTheme();

  const [isLangOpen, setIsLangOpen] = useState(false);
  const langDropdownRef = useClickAway<HTMLDivElement>(() => {
    setIsLangOpen(false);
  });

  const [presentRoomModal] = usePortal<GameRoomModalData>(RoomSelectionDialog, {
    onDismiss: () => dialogRouteDispatcher.clearUrl(),
  });
  const [presentSearchModal] = usePortal<SearchDialogData>(SearchDialog, {
    onDismiss: () => dialogRouteDispatcher.clearUrl(),
  });

  // Dynamic games catalog derived from centralized constants & i18n
  const games: GameMetadata[] = useMemo(
    () =>
      GAME_CATALOG_CONFIGS.map((item) => ({
        id: item.id,
        title: tGames(item.titleKey),
        badge: tGames(item.badgeKey),
        description: tGames(item.descriptionKey),
        players: tGames(item.playersKey),
        isAvailable: item.isAvailable,
        tag: tGames(item.tagKey),
        iconSrc: item.iconSrc,
        gradient: item.gradient,
        playingCount: item.defaultPlayingCount,
        isBeta: item.isBeta,
      })),
    [tGames],
  );

  const handleGameSelect = useCallback(
    (game: GameMetadata, tab: "create" | "join" = "create") => {
      if (!game.isAvailable) return;
      dialogRouteDispatcher.pushUrl({
        dialogType: DialogRouteType.ROOM,
        gameId: game.id,
        tab,
      });
      presentRoomModal({
        gameType: game.id,
        gameTitle: game.title,
        initialTab: tab,
      });
    },
    [presentRoomModal],
  );

  const handleOpenSearch = useCallback(() => {
    dialogRouteDispatcher.pushUrl({
      dialogType: DialogRouteType.SEARCH,
    });
    presentSearchModal({
      games,
      onSelectGame: (selected) => {
        handleGameSelect(selected);
      },
    });
  }, [games, handleGameSelect, presentSearchModal]);

  // Global Ctrl+K / Cmd+K shortcut for search
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        handleOpenSearch();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [handleOpenSearch]);

  // Register SEARCH & ROOM dialog handler for URL query dispatch (?dialog=search, ?dialog=room)
  useEffect(() => {
    const unregisterSearch = dialogRouteDispatcher.register(
      DialogRouteType.SEARCH,
      () => {
        presentSearchModal({
          games,
          onSelectGame: (selected) => {
            handleGameSelect(selected);
          },
        });
      },
    );

    const unregisterRoom = dialogRouteDispatcher.register(
      DialogRouteType.ROOM,
      (context) => {
        if (!context.gameId) return;
        const targetGame = games.find(
          (g) => g.id.toLowerCase() === context.gameId?.toLowerCase(),
        );
        if (targetGame && targetGame.isAvailable) {
          presentRoomModal({
            gameType: targetGame.id,
            gameTitle: targetGame.title,
            initialTab: context.tab || "create",
          });
        }
      },
    );

    return () => {
      unregisterSearch();
      unregisterRoom();
    };
  }, [games, handleGameSelect, presentRoomModal, presentSearchModal]);

  return (
    <div className="min-h-screen flex flex-col justify-between bg-background text-foreground font-sans selection:bg-muted">
      {/* Top Header */}
      <header className="w-full bg-background/80 backdrop-blur-md sticky top-0 z-30 px-3 sm:px-6 py-2.5 sm:py-3.5">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0">
              <Icons name="logo" size={28} className="sm:hidden" />
              <Icons name="logo" size={32} className="hidden sm:block" />
            </div>
            <div className="flex items-baseline gap-1.5 sm:gap-2 truncate">
              <span className="text-sm sm:text-base font-bold tracking-tight text-foreground uppercase truncate">
                EzGame
              </span>
              <span className="text-[11px] sm:text-xs text-text-secondary hidden md:inline font-medium truncate">
                {tLobby("tagline")}
              </span>
            </div>
          </div>

          {/* Right Actions: Search, Language Dropdown, Theme Toggle & User Profile */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            {/* Search Button */}
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={handleOpenSearch}
              aria-label={tSearch("title")}
              title={tSearch("buttonTooltip")}
            >
              <Icons name="search" size={15} className="text-foreground" />
            </Button>

            {/* Language Select Dropdown (desktop only: on mobile it lives
                inside the profile menu) */}
            <div className="relative hidden sm:block" ref={langDropdownRef}>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setIsLangOpen((prev) => !prev)}
                className="gap-1 sm:gap-1.5 h-8 px-2 sm:px-3"
                aria-expanded={isLangOpen}
              >
                <span className="rounded-xs overflow-hidden flex items-center justify-center">
                  <Icons name={currentLang.flagIcon} size={16} />
                </span>
                <Icons
                  name="chevron-down"
                  size={12}
                  className={`text-muted-foreground transition-transform duration-200 ${
                    isLangOpen ? "rotate-180" : "rotate-0"
                  }`}
                />
              </Button>

              {/* Language Menu */}
              <div
                className={`absolute right-0 mt-2 w-44 p-1.5 rounded-2xl bg-popover border-none text-popover-foreground shadow-none z-50 flex flex-col gap-1 transform origin-top-right transition-all duration-150 ease-out ${
                  isLangOpen
                    ? "opacity-100 scale-100 pointer-events-auto"
                    : "opacity-0 scale-95 pointer-events-none"
                }`}
              >
                <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                  Language
                </div>

                {SUPPORTED_LANGUAGES.map((item) => {
                  const isSelected = currentLocale === item.code;
                  return (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => {
                        changeLocale(item.code);
                        setIsLangOpen(false);
                      }}
                      className={`group w-full flex items-center px-2.5 py-2 text-xs text-left transition-all cursor-pointer rounded-xl select-none ${
                        isSelected
                          ? "bg-secondary text-foreground font-bold"
                          : "text-text-secondary hover:bg-secondary/60 hover:text-foreground"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="rounded-xs overflow-hidden flex items-center justify-center">
                          <Icons name={item.flagIcon} size={16} />
                        </span>
                        <span className="text-[12px]">{item.label}</span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Toggle Button (desktop only: on mobile it lives
                inside the profile menu) */}
            <Button
              variant="secondary"
              size="icon-sm"
              className="hidden sm:inline-flex"
              onClick={(e) => toggleTheme(e)}
              aria-label="Toggle Theme"
              title={
                theme === "dark"
                  ? "Switch to Light Mode"
                  : "Switch to Dark Mode"
              }
            >
              {theme === "dark" ? (
                <Icons name="sun" size={15} className="text-foreground" />
              ) : (
                <Icons name="moon" size={15} className="text-foreground" />
              )}
            </Button>

            {/* User Profile Avatar Dropdown */}
            <UserProfileMenu />
          </div>
        </div>
      </header>

      {/* Main Section - Centered Clean Gaming Canvas with Reduced Container Width */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-10 flex flex-col justify-start">
        {/* Section Header */}
        <div className="mb-6 flex flex-col gap-1.5">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
            {tLobby("sectionTitle")}
          </h2>
          <p className="text-xs text-text-secondary font-medium tracking-wide">
            {tLobby("subtitle")}
          </p>
        </div>

        {/* Clean Responsive Cards Grid - 2 columns on mobile, 3 columns on tablet/desktop */}
        <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3.5 sm:gap-6 w-full">
          {games.map((game) => (
            <GameCard key={game.id} game={game} onSelect={handleGameSelect} />
          ))}
        </div>
      </main>

      {/* Minimal Footer */}
      <footer className="w-full py-5 px-4 text-center text-xs text-text-secondary">
        <div className="max-w-5xl mx-auto flex items-center justify-center gap-2">
          <span>{tLobby("footer")}</span>
          <span aria-hidden="true">•</span>
          <Link
            href={RouteEnum.ABOUT}
            className="whitespace-nowrap hover:text-foreground transition-colors"
          >
            {tAbout("link")}
          </Link>
        </div>
      </footer>
    </div>
  );
}
