"use client";

import { useMemo } from "react";
import { CaroCell } from "./caro-cell";
import { CaroPlayer, type BoardState, type WinningLine } from "../types";
import { PlayerRole } from "@/shared/types/room";
import { Card } from "@/shared/components/ui/card";

interface CaroBoardProps {
  board: BoardState;
  lastMove: [number, number] | null;
  winningLine: WinningLine | null;
  canClick: boolean;
  myRole: PlayerRole;
  currentTurn: CaroPlayer;
  onCellClick: (row: number, col: number) => void;
}

export function CaroBoard({
  board,
  lastMove,
  winningLine,
  canClick,
  myRole,
  currentTurn,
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
    <div className="w-full flex flex-col items-center select-none">
      {/* 3D Handcrafted Birch Wood Board: Matches Xiangqi & Animal Chess style */}
      <div
        className="p-2 sm:p-3.5 rounded-3xl border-4 border-[#C89B6D] shadow-[0_16px_32px_rgba(0,0,0,0.18),inset_0_2px_4px_rgba(255,255,255,0.7),inset_0_-2px_4px_rgba(150,90,40,0.2)] flex flex-col items-center relative overflow-hidden"
        style={{
          backgroundImage: "url('/textures/wood-birch.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {/* Recessed Inner Grid Stage with seamless wood grain surface */}
        <div className="p-1 sm:p-1.5 rounded-2xl border-2 border-[#A67848] shadow-[inset_0_3px_8px_rgba(0,0,0,0.3)] flex flex-col items-center overflow-hidden relative">
          {/* Subtle warm wash overlay to give depth and enhance wood contrast */}
          <div className="absolute inset-0 bg-[#F5E6CC]/45 dark:bg-[#1E1915]/65 pointer-events-none" />

          {/* Board Grid */}
          <div className="flex flex-col relative z-10">
            {board.map((row, rowIndex) => (
              <div key={rowIndex} className="flex items-center">
                {/* Row of Cells */}
                <div
                  className={`flex ${rowIndex === 0 ? "border-t border-[#A67848]/40" : ""}`}
                >
                  {row.map((cellValue, colIndex) => {
                    const isLast =
                      lastMove?.[0] === rowIndex && lastMove?.[1] === colIndex;
                    const isWin = winningSet.has(`${rowIndex}-${colIndex}`);

                    return (
                      <div
                        key={`${rowIndex}-${colIndex}`}
                        className={
                          colIndex === 0 ? "border-l border-[#A67848]/40" : ""
                        }
                      >
                        <CaroCell
                          row={rowIndex}
                          col={colIndex}
                          totalSize={board.length}
                          value={cellValue}
                          isLastMove={isLast}
                          isWinningCell={isWin}
                          canClick={canClick}
                          myRole={myRole}
                          onClick={onCellClick}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
