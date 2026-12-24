"use client";

import { memo } from "react";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { CaroPlayer, type CellValue } from "../types";
import { PlayerRole } from "@/shared/types/room";
import { CaroPieceMark } from "./caro-piece-mark";

interface CaroCellProps {
  row: number;
  col: number;
  totalSize?: number;
  value: CellValue;
  isLastMove: boolean;
  isWinningCell: boolean;
  canClick: boolean;
  myRole: PlayerRole;
  onClick: (row: number, col: number) => void;
}

export const CaroCell = memo(function CaroCell({
  row,
  col,
  totalSize = 15,
  value,
  isLastMove,
  isWinningCell,
  canClick,
  myRole,
  onClick,
}: CaroCellProps) {
  const handleClick = () => {
    if (!value && canClick) {
      onClick(row, col);
    }
  };

  const isMeX = myRole !== PlayerRole.GUEST;
  const previewRole: CaroPlayer | null =
    canClick && !value && myRole !== PlayerRole.SPECTATOR
      ? isMeX
        ? CaroPlayer.X
        : CaroPlayer.O
      : null;

  // Responsive dynamic cell size: ensures the entire 15x15 (or 12x12) board has comfortable breathing room from screen edges
  const cellSizeStyle = {
    width: `min(calc((100vw - 52px) / ${totalSize}), calc(500px / ${totalSize}))`,
    height: `min(calc((100vw - 52px) / ${totalSize}), calc(500px / ${totalSize}))`,
  };

  return (
    <Button
      type="button"
      variant="ghost"
      enableRipple={false}
      onClick={handleClick}
      disabled={Boolean(value) || !canClick}
      style={cellSizeStyle}
      aria-label={`Row ${row + 1}, Column ${col + 1}${value ? `, piece ${value}` : ""}`}
      className={cn(
        "relative flex rounded-none p-0 transition-colors duration-100 group shrink-0 disabled:opacity-100 active:scale-100 focus-visible:ring-0",
        "border-solid border-r border-b border-[#A67848]/70 bg-transparent",
        !value && canClick && "hover:bg-amber-400/20 cursor-pointer",
        !value && !canClick && "cursor-default",
        value && "cursor-default",
        isWinningCell && "bg-amber-400/40 z-10 animate-pulse",
        isLastMove &&
          !isWinningCell &&
          (value === CaroPlayer.O
            ? "bg-[#8B4513]/25 shadow-[inset_0_0_8px_rgba(139,69,19,0.35)]"
            : "bg-[#5C3A21]/30 shadow-[inset_0_0_8px_rgba(92,58,33,0.4)]"),
      )}
    >
      {/* Render Value: X / O */}
      {value && <CaroPieceMark value={value} size="md" />}

      {/* Hover preview ghost piece for active player */}
      {!value && canClick && previewRole && (
        <div className="opacity-0 group-hover:opacity-40 transition-opacity flex items-center justify-center pointer-events-none scale-90">
          <CaroPieceMark value={previewRole} size="md" />
        </div>
      )}

      {/* Small marker for last placed move */}
      {isLastMove && !isWinningCell && (
        <span
          className={cn(
            "absolute bottom-0.5 right-0.5 w-1 h-1 rounded-full animate-ping",
            value === CaroPlayer.O ? "bg-rose-500" : "bg-sky-500",
          )}
        />
      )}
    </Button>
  );
});
