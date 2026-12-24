"use client";

import { Button } from "@/shared/components/ui/button";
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
  const isSelected = (row: number, col: number) =>
    selectedPath.some((cell) => cell.row === row && cell.col === col);

  const getSelectionIndex = (row: number, col: number) =>
    selectedPath.findIndex((cell) => cell.row === row && cell.col === col);

  return (
    <div className="h-full w-full p-(--board-frame) rounded-2xl bg-card border-none shadow-none select-none">
      <div className="w-full h-full grid grid-cols-5 grid-rows-5 gap-2 sm:gap-2.5">
        {grid.map((row, rowIndex) =>
          row.map((cell, colIndex) => {
            const selected = isSelected(rowIndex, colIndex);
            const order = getSelectionIndex(rowIndex, colIndex);
            const isPlayerX = cell.owner === PlayerRole.HOST;
            const isPlayerO = cell.owner === PlayerRole.GUEST;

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
              <Button
                key={`${rowIndex}-${colIndex}`}
                type="button"
                variant="ghost"
                size="cell"
                enableRipple={false}
                disabled={disabled}
                onClick={() => onSelectCell(rowIndex, colIndex)}
                className={`rounded-xl text-lg sm:text-2xl font-bold uppercase transition-all duration-100 active:scale-100 disabled:opacity-100 ${ownerStyle}`}
              >
                {cell.letter}
                {selected && (
                  <span className="absolute top-1 right-1.5 text-[9px] font-mono opacity-80">
                    {order + 1}
                  </span>
                )}
              </Button>
            );
          }),
        )}
      </div>
    </div>
  );
}
