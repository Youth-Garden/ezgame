"use client";

import { useEffect, useMemo, useCallback } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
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
import { GAME_CATALOG_CONFIGS } from "../constants/lobby-config";
import { Icons } from "@/shared/icons";
import { Button } from "@/shared/components/ui/button";
import { SiteHeader } from "@/shared/components/site-header";
import { dialogRouteDispatcher } from "@/shared/lib/dialog-route-dispatcher";
import { DialogRouteType } from "@/shared/types/dialog-route.types";

export function LobbyPage() {
  const tLobby = useTranslations("lobby");
  const tGames = useTranslations("games");
  const tSearch = useTranslations("search");
  const tAbout = useTranslations("about");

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
      <SiteHeader>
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
      </SiteHeader>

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
