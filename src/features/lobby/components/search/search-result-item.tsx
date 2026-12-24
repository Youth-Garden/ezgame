"use client";

import { memo } from "react";
import Image from "next/image";
import { Avatar } from "@/shared/components/ui/avatar";
import { Button } from "@/shared/components/ui/button";
import { Badge } from "@/shared/components/ui/badge";
import { Icons } from "@/shared/icons";
import type { GameMetadata } from "../../types";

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
  return (
    <Button
      type="button"
      variant="ghost"
      onClick={onClick}
      onMouseEnter={onMouseEnter}
      className={`group relative w-full h-auto justify-between p-2.5 rounded-xl text-left overflow-hidden ${
        isSelected ? "text-foreground font-normal" : "text-foreground"
      }`}
    >
      {children}
    </Button>
  );
}

export interface SearchGameItemProps {
  game: GameMetadata;
  isSelected: boolean;
  onSelect: () => void;
  onHover: () => void;
}

export const SearchGameItem = memo(function SearchGameItem({
  game,
  isSelected,
  onSelect,
  onHover,
}: SearchGameItemProps) {
  return (
    <SearchItemButton
      isSelected={isSelected}
      onClick={onSelect}
      onMouseEnter={onHover}
    >
      <div className="flex items-center gap-3 min-w-0">
        {game.iconSrc ? (
          <Image
            src={game.iconSrc}
            alt={game.title}
            width={36}
            height={36}
            className="w-9 h-9 rounded-lg object-cover shrink-0"
          />
        ) : (
          <div className="w-9 h-9 rounded-lg bg-secondary flex items-center justify-center shrink-0">
            <Icons name="gamepad" size={18} />
          </div>
        )}
        <div className="truncate min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-sm font-bold truncate">{game.title}</span>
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
          className="transition-all duration-150 opacity-0 group-hover:opacity-100 text-muted-foreground"
        />
      </div>
    </SearchItemButton>
  );
});

export interface SearchProfileItemProps {
  profileName: string;
  avatarUrl?: string;
  editProfileLabel: string;
  isSelected: boolean;
  onSelect: () => void;
  onHover: () => void;
}

export const SearchProfileItem = memo(function SearchProfileItem({
  profileName,
  avatarUrl,
  editProfileLabel,
  isSelected,
  onSelect,
  onHover,
}: SearchProfileItemProps) {
  return (
    <SearchItemButton
      isSelected={isSelected}
      onClick={onSelect}
      onMouseEnter={onHover}
    >
      <div className="flex items-center gap-3 min-w-0">
        {avatarUrl ? (
          <div className="w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-secondary flex items-center justify-center">
            <Avatar
              src={avatarUrl}
              alt={profileName}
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
            {profileName || editProfileLabel}
          </span>
          <p className="text-xs text-muted-foreground truncate mt-0.5">
            {editProfileLabel}
          </p>
        </div>
      </div>

      <Icons
        name="arrow-right"
        size={14}
        className="transition-all duration-150 shrink-0 ml-2 opacity-0 group-hover:opacity-100 text-muted-foreground"
      />
    </SearchItemButton>
  );
});
