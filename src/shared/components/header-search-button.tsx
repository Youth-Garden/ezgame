"use client";

import { useCallback, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { usePortal } from "@/shared/components/portal";
import { Icons } from "@/shared/icons";
import { dialogRouteDispatcher } from "@/shared/lib/dialog-route-dispatcher";
import { DialogRouteType } from "@/shared/types/dialog-route.types";
import { GAME_CATALOG_CONFIGS } from "@/features/lobby/constants/lobby-config";
import {
  SearchDialog,
  type SearchDialogData,
} from "@/features/lobby/components/search-dialog";
import { RoomSelectionDialog } from "@/features/lobby/components/room-selection-dialog";
import type { GameMetadata, GameRoomModalData } from "@/features/lobby/types";

// Search button in the shared site header. Owns the whole search flow —
// search dialog, room dialog for the picked game, Ctrl+K shortcut and the
// ?dialog= deep links — so it works identically on every page that renders
// the header, with no per-page wiring.
export function HeaderSearchButton() {
  const tGames = useTranslations("games");
  const tSearch = useTranslations("search");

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

  const [presentRoomModal] = usePortal<GameRoomModalData>(RoomSelectionDialog, {
    key: "header-room",
    onDismiss: () => dialogRouteDispatcher.clearUrl(),
  });
  const [presentSearchModal] = usePortal<SearchDialogData>(SearchDialog, {
    key: "header-search",
    onDismiss: () => dialogRouteDispatcher.clearUrl(),
  });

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
    <Button
      variant="secondary"
      size="icon-sm"
      onClick={handleOpenSearch}
      aria-label={tSearch("title")}
      title={tSearch("buttonTooltip")}
    >
      <Icons name="search" size={15} className="text-foreground" />
    </Button>
  );
}
