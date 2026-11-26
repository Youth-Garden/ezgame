"use client";

import { WordGridCell } from "../types";
import { PlayerRole } from "@/shared/types/room";

interface WordGridBoardProps {
  grid: WordGridCell[][];
  selectedPath: Array<{ row: number; col: number }>;
  onSelectCell: (row: number, col: number) => void;
  disabled: boolean;
}

export function WordGridBoard({
  grid,
  selectedPath,
  onSelectCell,
  disabled,
}: WordGridBoardProps) {
  const isSelected = (r: number, c: number) =>
    selectedPath.some((p) => p.row === r && p.col === c);

  const getSelectionIndex = (r: number, c: number) =>
    selectedPath.findIndex((p) => p.row === r && p.col === c);

  return (
    <div className="w-full aspect-square mx-auto p-3 sm:p-4 rounded-2xl bg-card border-none shadow-none select-none">
      <div className="w-full h-full grid grid-cols-5 grid-rows-5 gap-2 sm:gap-2.5">
        {grid.map((row, r) =>
          row.map((cell, c) => {
            const selected = isSelected(r, c);
            const order = getSelectionIndex(r, c);
            const isPlayerX = cell.owner === PlayerRole.X;
            const isPlayerO = cell.owner === PlayerRole.O;

            let ownerStyle =
              "bg-secondary text-foreground hover:bg-secondary/70";
            if (isPlayerX) {
              ownerStyle = "bg-amber-500 text-white font-bold";
            } else if (isPlayerO) {
              ownerStyle = "bg-sky-500 text-white font-bold";
            }

            if (selected) {
              ownerStyle = "!bg-primary !text-primary-foreground font-black";
            }

            return (
              <button
                key={`${r}-${c}`}
                type="button"
                disabled={disabled}
                onClick={() => onSelectCell(r, c)}
                className={`relative flex items-center justify-center rounded-xl text-lg sm:text-2xl font-bold uppercase transition-all duration-100 border-none shadow-none ${ownerStyle}`}
              >
                {cell.letter}
                {selected && (
                  <span className="absolute top-1 right-1.5 text-[9px] font-mono opacity-80">
                    {order + 1}
                  </span>
                )}
              </button>
            );
          }),
        )}
      </div>
    </div>
  );
}
