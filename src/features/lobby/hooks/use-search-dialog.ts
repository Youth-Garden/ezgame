"use client";

import { useState, useMemo, useCallback } from "react";
import { useTranslations } from "next-intl";
import { normalizeSearchText, matchesSearch } from "@/shared/utils/text";
import { dialogRouteDispatcher } from "@/shared/lib/dialog-route-dispatcher";
import { usePortal } from "@/shared/components/portal";
import { usePlayerProfile } from "@/shared/hooks/use-player-profile";
import { ProfileDialog } from "../components/profile-dialog";
import type { GameMetadata } from "../types";

export interface UseSearchDialogParams {
  games?: GameMetadata[];
  onSelectGame?: (game: GameMetadata) => void;
  onOpenProfile?: () => void;
  onDismiss?: () => void;
}

export function useSearchDialog({
  games,
  onSelectGame,
  onOpenProfile,
  onDismiss,
}: UseSearchDialogParams) {
  const tSearch = useTranslations("search");
  const { profile } = usePlayerProfile();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [presentProfileModal] = usePortal<void>(ProfileDialog);

  const filteredGames = useMemo<GameMetadata[]>(() => {
    if (!games) return [];
    if (!query.trim()) return games;
    const cleanQuery = normalizeSearchText(query);
    return games.filter((game: GameMetadata) => {
      return (
        matchesSearch(game.title, cleanQuery) ||
        matchesSearch(game.description, cleanQuery) ||
        matchesSearch(game.badge, cleanQuery) ||
        matchesSearch(game.id, cleanQuery)
      );
    });
  }, [games, query]);

  const showProfileGroup = useMemo(() => {
    if (!query.trim()) return true;
    const cleanQuery = normalizeSearchText(query);
    const profileLabel = tSearch("editProfile");
    const profileGroup = tSearch("profileGroup");
    const profileName = profile.name || "";
    return (
      matchesSearch(profileName, cleanQuery) ||
      matchesSearch(profileLabel, cleanQuery) ||
      matchesSearch(profileGroup, cleanQuery) ||
      matchesSearch("profile", cleanQuery) ||
      matchesSearch("ho so", cleanQuery) ||
      matchesSearch("tai khoan", cleanQuery)
    );
  }, [profile.name, query, tSearch]);

  const totalItemsCount = filteredGames.length + (showProfileGroup ? 1 : 0);

  const handleClose = useCallback(() => {
    dialogRouteDispatcher.clearUrl();
    onDismiss?.();
  }, [onDismiss]);

  const handleSelectGame = useCallback(
    (game: GameMetadata) => {
      handleClose();
      onSelectGame?.(game);
    },
    [handleClose, onSelectGame],
  );

  const handleSelectProfile = useCallback(() => {
    handleClose();
    if (onOpenProfile) {
      onOpenProfile();
    } else {
      presentProfileModal();
    }
  }, [handleClose, onOpenProfile, presentProfileModal]);

  const handleQueryChange = useCallback((nextQuery: string) => {
    setQuery(nextQuery);
    setSelectedIndex(0);
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (totalItemsCount === 0) {
        if (event.key === "Escape") handleClose();
        return;
      }

      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSelectedIndex((prev) => (prev < totalItemsCount - 1 ? prev + 1 : 0));
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : totalItemsCount - 1));
      } else if (event.key === "Enter") {
        event.preventDefault();
        if (selectedIndex < filteredGames.length) {
          const current = filteredGames[selectedIndex];
          if (current) handleSelectGame(current);
        } else if (showProfileGroup) {
          handleSelectProfile();
        }
      } else if (event.key === "Escape") {
        handleClose();
      }
    },
    [
      totalItemsCount,
      handleClose,
      selectedIndex,
      filteredGames,
      handleSelectGame,
      showProfileGroup,
      handleSelectProfile,
    ],
  );

  return {
    profile,
    query,
    selectedIndex,
    setSelectedIndex,
    filteredGames,
    showProfileGroup,
    totalItemsCount,
    handleClose,
    handleSelectGame,
    handleSelectProfile,
    handleQueryChange,
    handleKeyDown,
  };
}
