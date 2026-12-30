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

  return (
    <Button
      type="button"
      variant="ghost"
      size="cell"
      enableRipple={false}
      onClick={handleClick}
      disabled={Boolean(value) || !canClick}
      aria-label={`Row ${row + 1}, Column ${col + 1}${value ? `, piece ${value}` : ""}`}
      className={cn(
        "flex rounded-none transition-colors duration-100 group active:scale-100",
        "border-solid border-r border-b border-[#A67848]/70 bg-transparent",
        row === 0 && "border-t",
        col === 0 && "border-l",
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
        <div className="opacity-0 group-hover:opacity-40 transition-opacity w-full h-full pointer-events-none scale-90">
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
