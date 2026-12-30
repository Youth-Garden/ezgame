"use client";

import { useMemo } from "react";
import { CaroCell } from "./caro-cell";
import { type BoardState, type WinningLine } from "../types";
import { PlayerRole } from "@/shared/types/room";

interface CaroBoardProps {
  board: BoardState;
  lastMove: [number, number] | null;
  winningLine: WinningLine | null;
  canClick: boolean;
  myRole: PlayerRole;
  onCellClick: (row: number, col: number) => void;
}

export function CaroBoard({
  board,
  lastMove,
  winningLine,
  canClick,
  myRole,
  onCellClick,
}: CaroBoardProps) {
  const winningSet = useMemo(() => {
    const set = new Set<string>();
    if (winningLine) {
      winningLine.forEach(([row, col]) => set.add(`${row}-${col}`));
    }
    return set;
  }, [winningLine]);

  return (
    <div
      className="h-full w-full rounded-2xl border-2 border-[#C89B6D] p-[calc(var(--board-frame)-6px)] shadow-[0_16px_32px_rgba(0,0,0,0.18),inset_0_2px_4px_rgba(255,255,255,0.7),inset_0_-2px_4px_rgba(150,90,40,0.2)] select-none"
      style={{
        backgroundImage: "url('/textures/wood-birch.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Recessed inner stage with a warm wash for contrast */}
      <div className="relative h-full w-full overflow-hidden rounded-lg border-2 border-[#A67848] p-[2px] shadow-[inset_0_3px_8px_rgba(0,0,0,0.3)]">
        <div className="absolute inset-0 bg-[#F5E6CC]/45 dark:bg-[#1E1915]/65 pointer-events-none" />

        <div
          className="relative z-10 grid h-full w-full"
          style={{
            gridTemplateColumns: `repeat(${board.length}, minmax(0, 1fr))`,
            gridTemplateRows: `repeat(${board.length}, minmax(0, 1fr))`,
          }}
        >
          {board.map((row, rowIndex) =>
            row.map((cellValue, colIndex) => (
              <CaroCell
                key={`${rowIndex}-${colIndex}`}
                row={rowIndex}
                col={colIndex}
                value={cellValue}
                isLastMove={
                  lastMove?.[0] === rowIndex && lastMove?.[1] === colIndex
                }
                isWinningCell={winningSet.has(`${rowIndex}-${colIndex}`)}
                canClick={canClick}
                myRole={myRole}
                onClick={onCellClick}
              />
            )),
          )}
        </div>
      </div>
    </div>
  );
}
