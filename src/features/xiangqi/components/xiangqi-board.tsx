"use client";

import { useMemo } from "react";
import {
  XiangqiBoardState,
  XiangqiColor,
  XiangqiMove,
  XiangqiPieceType,
  XiangqiPosition,
} from "../types";
import { BOARD_COLS, BOARD_ROWS } from "../utils/xiangqi-rules";
import { XiangqiBoardGrid } from "./xiangqi-board-grid";
import { XiangqiPieceComponent } from "./xiangqi-piece";

interface XiangqiBoardProps {
  board: XiangqiBoardState;
  selectedPos: XiangqiPosition | null;
  validMoves: XiangqiPosition[];
  lastMove: XiangqiMove | null;
  myColor: XiangqiColor | null;
  isInCheckColor: XiangqiColor | null;
  canInteract: boolean;
  onSelectPosition: (pos: XiangqiPosition) => void;
}

export function XiangqiBoard({
  board,
  selectedPos,
  validMoves,
  lastMove,
  myColor,
  isInCheckColor,
  canInteract,
  onSelectPosition,
}: XiangqiBoardProps) {
  const isFlipped = myColor === XiangqiColor.BLACK;

  const rowIndices = useMemo(() => {
    const indices = Array.from({ length: BOARD_ROWS }, (_, index) => index);
    return isFlipped ? indices.reverse() : indices;
  }, [isFlipped]);

  const colIndices = useMemo(() => {
    const indices = Array.from({ length: BOARD_COLS }, (_, index) => index);
    return isFlipped ? indices.reverse() : indices;
  }, [isFlipped]);

  return (
    <div
      className="relative p-1.5 sm:p-2.5 md:p-3 rounded-2xl shadow-[0_18px_40px_rgba(0,0,0,0.45),0_4px_0_#543013,inset_0_2px_4px_rgba(255,255,255,0.6),inset_0_-4px_6px_rgba(0,0,0,0.35)] border-2 border-[#8B5325] dark:border-[#523014] select-none max-w-full overflow-hidden"
      style={{
        backgroundImage: "url('/textures/wood-birch.png')",
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Wooden Inner Trim with Recessed Carved Look */}
      <div className="relative p-1 sm:p-1.5 rounded-xl border border-[#7A451A]/60 dark:border-[#42240E]/80 shadow-[inset_0_3px_6px_rgba(0,0,0,0.25),inset_0_-2px_4px_rgba(255,255,255,0.4)]">
        <div className="relative w-[340px] h-[380px] sm:w-[420px] sm:h-[470px] md:w-[470px] md:h-[530px] flex flex-col justify-between">
          <XiangqiBoardGrid />

          {/* Board Cells (Intersection Points 10 rows x 9 cols) */}
          <div className="relative w-full h-full grid grid-rows-10 grid-cols-9 z-10">
            {rowIndices.map((rowIdx) =>
              colIndices.map((colIdx) => {
                const piece = board[rowIdx][colIdx];
                const isSelected =
                  selectedPos?.row === rowIdx && selectedPos?.col === colIdx;
                const isValidTarget = validMoves.some(
                  (move) => move.row === rowIdx && move.col === colIdx,
                );
                const isLastMoveFrom =
                  lastMove?.from.row === rowIdx &&
                  lastMove?.from.col === colIdx;
                const isLastMoveTo =
                  lastMove?.to.row === rowIdx && lastMove?.to.col === colIdx;
                const isGeneralInCheck =
                  piece?.type === XiangqiPieceType.GENERAL &&
                  piece.color === isInCheckColor;

                return (
                  <div
                    key={`${rowIdx}-${colIdx}`}
                    onClick={() =>
                      canInteract &&
                      onSelectPosition({ row: rowIdx, col: colIdx })
                    }
                    className="relative flex items-center justify-center cursor-pointer group"
                  >
                    {(isLastMoveFrom || isLastMoveTo) && (
                      <div className="absolute w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full border-2 border-amber-500/90 bg-amber-400/20 pointer-events-none animate-pulse shadow-sm" />
                    )}

                    {isValidTarget && (
                      <div className="absolute z-20 pointer-events-none flex items-center justify-center">
                        {piece ? (
                          <div className="w-8 h-8 sm:w-10 sm:h-10 md:w-11 md:h-11 rounded-full border-2 border-rose-500/80 bg-rose-500/20" />
                        ) : (
                          <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-full bg-emerald-500 shadow-[0_2px_4px_rgba(16,185,129,0.4)] ring-2 ring-white/90" />
                        )}
                      </div>
                    )}

                    {piece && (
                      <XiangqiPieceComponent
                        piece={piece}
                        size="lg"
                        interactive={canInteract}
                        isSelected={isSelected}
                        isInCheck={isGeneralInCheck}
                      />
                    )}
                  </div>
                );
              }),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
