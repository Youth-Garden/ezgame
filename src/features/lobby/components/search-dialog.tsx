"use client";

import { useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import type { PortalProps } from "@/shared/types/portal.types";
import { Dialog, DialogContent } from "@/shared/components/ui/dialog";
import { Icons } from "@/shared/icons";
import { useAutoFocus } from "@/shared/hooks/use-auto-focus";
import { normalizeSearchText, matchesSearch } from "@/shared/utils/text";
import { dialogRouteDispatcher } from "@/shared/lib/dialog-route-dispatcher";
import { usePortal } from "@/shared/components/portal";
import { ProfileDialog } from "./profile-dialog";
import { OpenEffect } from "@/shared/components/open-effect";
import { usePlayerProfile } from "@/shared/hooks/use-player-profile";
import { useRipple } from "@/shared/hooks/use-ripple";
import { Avatar } from "@/shared/components/ui/avatar";
import { Badge } from "@/shared/components/ui/badge";
import { InteractiveList } from "@/shared/components/interactive-list";
import type { GameMetadata } from "../types";

export interface SearchDialogData {
  games: GameMetadata[];
  onSelectGame: (game: GameMetadata) => void;
  onOpenProfile?: () => void;
}

interface SearchItemButtonProps {
  isSelected: boolean;
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void;
  onMouseEnter: () => void;
  children: React.ReactNode;
}

function SearchItemButton({
  isSelected,
  onClick,
  onMouseEnter,
  children,
}: SearchItemButtonProps) {
  const { createRipple, RippleContainer } = useRipple<HTMLButtonElement>();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    createRipple(event);
    onClick(event);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={onMouseEnter}
      className={`group relative w-full flex items-center justify-between p-2.5 rounded-xl text-left cursor-pointer select-none overflow-hidden ${
        isSelected ? "text-foreground font-normal" : "text-foreground"
      }`}
    >
      <RippleContainer />
      {children}
    </button>
  );
}

export function SearchDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<SearchDialogData>) {
  const tSearch = useTranslations("search");
  const { profile } = usePlayerProfile();
  const [query, setQuery] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);

  const [presentProfileModal] = usePortal<void>(ProfileDialog);
  const inputRef = useAutoFocus<HTMLInputElement>(isOpen, { selectText: true });

  const filteredGames: GameMetadata[] = useMemo(() => {
    if (!data?.games) return [];
    if (!query.trim()) return data.games;
    const cleanQuery = normalizeSearchText(query);
    return data.games.filter((game: GameMetadata) => {
      const matchTitle = matchesSearch(game.title, cleanQuery);
      const matchDesc = matchesSearch(game.description, cleanQuery);
      const matchBadge = matchesSearch(game.badge, cleanQuery);
      const matchId = matchesSearch(game.id, cleanQuery);
      return matchTitle || matchDesc || matchBadge || matchId;
    });
  }, [data?.games, query]);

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

  const handleClose = () => {
    dialogRouteDispatcher.clearUrl();
    onDismiss?.();
  };

  const handleSelect = (game: GameMetadata) => {
    handleClose();
    data?.onSelectGame(game);
  };

  const handleSelectProfile = () => {
    handleClose();
    if (data?.onOpenProfile) {
      data.onOpenProfile();
    } else {
      presentProfileModal();
    }
  };

  const handleKeyDown = (event: React.KeyboardEvent) => {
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
        if (current) handleSelect(current);
      } else if (showProfileGroup) {
        handleSelectProfile();
      }
    } else if (event.key === "Escape") {
      handleClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && handleClose()}>
      <DialogContent
        showCloseButton={false}
        className="w-[92vw] sm:w-[560px] sm:max-w-[560px] p-0 overflow-hidden rounded-2xl sm:rounded-3xl border-none shadow-2xl bg-card"
      >
        {/* Search Input Bar with locked height to prevent layout shift */}
        <div className="h-12 flex items-center gap-3 px-4 border-b border-border/50">
          <Icons name="search" size={16} className="text-muted-foreground shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleKeyDown}
            placeholder={tSearch("placeholder")}
            className="flex-1 bg-transparent text-xs sm:text-sm text-foreground placeholder:text-muted-foreground outline-none font-normal"
          />
          <div className="h-6 w-8 flex items-center justify-end shrink-0">
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="w-6 h-6 flex items-center justify-center text-muted-foreground hover:text-foreground rounded-md transition-colors cursor-pointer"
                aria-label={tSearch("clear")}
              >
                <Icons name="x" size={14} />
              </button>
            ) : (
              <kbd className="hidden sm:inline-flex items-center justify-center h-5 px-1.5 text-[10px] font-semibold text-muted-foreground bg-secondary rounded-md">
                ESC
              </kbd>
            )}
          </div>
        </div>

        {/* Results List with smooth OpenEffect height transition */}
        <OpenEffect duration={240}>
          {/* Search Result List Container with InteractiveList */}
          <div className="max-h-[360px] overflow-y-auto p-2">
            <InteractiveList.Root
              selectedIndex={selectedIndex}
              onSelectIndex={(index) => setSelectedIndex(index)}
              pillVariant="secondary"
              className="w-full"
            >
              {filteredGames.length > 0 && (
                <div>
                  <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {tSearch("gamesGroup")}
                  </div>

                  <div className="flex flex-col gap-1 mt-1">
                    {filteredGames.map((game: GameMetadata, index: number) => {
                      const isSelected = index === selectedIndex;
                      return (
                        <InteractiveList.Item key={game.id} index={index}>
                          <SearchItemButton
                            isSelected={isSelected}
                            onClick={() => handleSelect(game)}
                            onMouseEnter={() => setSelectedIndex(index)}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {game.iconSrc ? (
                                <img
                                  src={game.iconSrc}
                                  alt={game.title}
                                  className="w-9 h-9 rounded-lg object-cover shrink-0"
                                />
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center shrink-0">
                                  <Icons name="gamepad" size={18} />
                                </div>
                              )}
                              <div className="truncate min-w-0">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-bold truncate">
                                    {game.title}
                                  </span>
                                  {game.badge && (
                                    <Badge
                                      variant="secondary"
                                      size="sm"
                                      className="text-[10px] px-1.5 py-0.5 rounded-md font-mono uppercase"
                                    >
                                      {game.badge}
                                    </Badge>
                                  )}
                                  {game.isBeta && (
                                    <Badge
                                      variant="warning"
                                      size="sm"
                                      className="text-[9px] px-1.5 py-0.5 uppercase font-bold"
                                    >
                                      Beta
                                    </Badge>
                                  )}
                                </div>
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {game.description}
                                </p>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 ml-2">
                              <span className="text-[11px] text-muted-foreground hidden sm:inline">
                                {game.players}
                              </span>
                              <Icons
                                name="arrow-right"
                                size={14}
                                className={`transition-all duration-150 ${
                                  isSelected
                                    ? "opacity-100 translate-x-0.5 text-primary"
                                    : "opacity-0 group-hover:opacity-100 text-muted-foreground"
                                }`}
                              />
                            </div>
                          </SearchItemButton>
                        </InteractiveList.Item>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Profile & Account Actions Group */}
              {showProfileGroup && (
                <div className={filteredGames.length > 0 ? "mt-2 pt-2 border-t border-border/40" : ""}>
                  <div className="px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    {tSearch("profileGroup")}
                  </div>

                  <div className="flex flex-col gap-1 mt-1">
                    {(() => {
                      const profileIndex = filteredGames.length;
                      const isProfileSelected = selectedIndex === profileIndex;
                      return (
                        <InteractiveList.Item index={profileIndex}>
                          <SearchItemButton
                            isSelected={isProfileSelected}
                            onClick={handleSelectProfile}
                            onMouseEnter={() => setSelectedIndex(profileIndex)}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {profile.avatarUrl ? (
                                <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-secondary flex items-center justify-center">
                                  <Avatar
                                    src={profile.avatarUrl}
                                    alt={profile.name}
                                    size="sm"
                                    className="w-9 h-9 rounded-lg"
                                  />
                                </div>
                              ) : (
                                <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center shrink-0 text-muted-foreground group-hover:text-foreground">
                                  <Icons name="users" size={18} />
                                </div>
                              )}
                              <div className="truncate min-w-0">
                                <span className="text-sm font-bold truncate">
                                  {profile.name || tSearch("editProfile")}
                                </span>
                                <p className="text-xs text-muted-foreground truncate mt-0.5">
                                  {tSearch("editProfile")}
                                </p>
                              </div>
                            </div>

                            <Icons
                              name="arrow-right"
                              size={14}
                              className={`transition-all duration-150 shrink-0 ml-2 ${
                                isProfileSelected
                                  ? "opacity-100 translate-x-0.5 text-primary"
                                  : "opacity-0 group-hover:opacity-100 text-muted-foreground"
                              }`}
                            />
                          </SearchItemButton>
                        </InteractiveList.Item>
                      );
                    })()}
                  </div>
                </div>
              )}
            </InteractiveList.Root>

            {totalItemsCount === 0 && (
              <div className="py-9 px-4 flex flex-col items-center justify-center text-center select-none">
                <div className="w-11 h-11 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground mb-2.5">
                  <Icons name="search" size={20} className="opacity-60" />
                </div>
                <p className="text-xs sm:text-sm font-semibold text-foreground">
                  {tSearch("empty")}
                </p>
                <p className="text-[11px] sm:text-xs text-muted-foreground mt-1 max-w-[280px] leading-relaxed">
                  {tSearch("searchShortcutNotice") || "Thử tìm kiếm với tên game, thể loại hoặc từ khóa khác"}
                </p>
              </div>
            )}
          </div>
        </OpenEffect>

        {/* Footer shortcuts */}
        <div className="flex items-center justify-between px-4 py-2 border-t border-border/40 text-[11px] text-muted-foreground bg-secondary/30">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1 py-0.5 bg-background rounded text-[10px]">↑</kbd>
              <kbd className="px-1 py-0.5 bg-background rounded text-[10px]">↓</kbd>
              <span>{tSearch("navigate")}</span>
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 bg-background rounded text-[10px]">↵</kbd>
              <span>{tSearch("select")}</span>
            </span>
          </div>
          <span className="hidden sm:inline">
            {tSearch("searchShortcutNotice")}
          </span>
        </div>
      </DialogContent>
    </Dialog>
  );
}

