"use client";

import { useMemo } from "react";
import { Icons } from "@/shared/icons";
import { AnimalBoardState, AnimalColor, TerrainType, type Position } from "../types";
import { BOARD_COLS, BOARD_ROWS, getTerrainType, isDen } from "../utils/animal-chess-rules";
import { AnimalPieceView } from "./animal-piece";

interface AnimalChessBoardProps {
  board: AnimalBoardState;
  myColor: AnimalColor;
  selectedPos: Position | null;
  validMoves: Position[];
  lastMove: { from: Position; to: Position } | null;
  onCellClick: (row: number, col: number) => void;
  disabled?: boolean;
}

export function AnimalChessBoard({
  board,
  myColor,
  selectedPos,
  validMoves,
  lastMove,
  onCellClick,
  disabled = false,
}: AnimalChessBoardProps) {
  // In initial board: Blue pieces are placed at rows 0-2 (top), Red at rows 6-8 (bottom).
  // To ensure each player ALWAYS sees their own pieces at the bottom:
  // - Blue player needs board flipped (row 0 at bottom, row 8 at top)
  // - Red player keeps normal orientation (row 8 at bottom, row 0 at top)
  const isFlipped = myColor === AnimalColor.BLUE;

  const rowIndices = useMemo(() => {
    const list = Array.from({ length: BOARD_ROWS }, (_, i) => i);
    return isFlipped ? list.slice().reverse() : list;
  }, [isFlipped]);

  const colIndices = useMemo(() => {
    const list = Array.from({ length: BOARD_COLS }, (_, i) => i);
    return isFlipped ? list.slice().reverse() : list;
  }, [isFlipped]);

  const validTargetsSet = useMemo(() => {
    const set = new Set<string>();
    validMoves.forEach((pos) => set.add(`${pos.row}-${pos.col}`));
    return set;
  }, [validMoves]);

  return (
    <div className="w-full flex flex-col items-center select-none relative">
      {/* Khung Viền Lá Rừng Dày Dặn Tự Nhiên (Rich Foliage Frame) */}
      <div
        className="w-full p-3 sm:p-4 rounded-3xl border-2 border-[#5B8532] shadow-[0_12px_32px_rgba(0,0,0,0.18),0_2px_8px_rgba(0,0,0,0.08),inset_0_2px_6px_rgba(0,0,0,0.25)] flex flex-col items-center relative overflow-hidden bg-[#2D4A1D]"
      >
        {/* Lớp nền lá rừng rậm rạp làm viền hoa cỏ bao quanh */}
        <div
          className="absolute inset-0 pointer-events-none z-0 opacity-40"
          style={{
            backgroundImage: "url('/games/animal-chess/terrain-grass.png')",
            backgroundSize: "cover",
            backgroundPosition: "center",
          }}
        />

        {/* Viền Dải Cây Rừng Liền Mạch (Continuous Lush Foliage Borders 4 cạnh) */}
        {/* Dải Lá Dọc Cạnh Trái */}
        <div
          className="absolute -top-2 -bottom-2 -left-1 w-6 sm:w-8 pointer-events-none z-10 opacity-95 drop-shadow-[2px_0_4px_rgba(0,0,0,0.35)]"
          style={{
            backgroundImage: "url('/games/animal-chess/board-foliage-left.png')",
            backgroundSize: "contain",
            backgroundRepeat: "repeat-y",
          }}
        />
        {/* Dải Lá Dọc Cạnh Phải */}
        <div
          className="absolute -top-2 -bottom-2 -right-1 w-6 sm:w-8 pointer-events-none z-10 opacity-95 drop-shadow-[-2px_0_4px_rgba(0,0,0,0.35)]"
          style={{
            backgroundImage: "url('/games/animal-chess/board-foliage-right.png')",
            backgroundSize: "contain",
            backgroundRepeat: "repeat-y",
          }}
        />
        {/* Dải Lá Ngang Cạnh Trên */}
        <div
          className="absolute -top-1 -left-2 -right-2 h-6 sm:h-8 pointer-events-none z-10 opacity-95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.35)]"
          style={{
            backgroundImage: "url('/games/animal-chess/board-foliage-top.png')",
            backgroundSize: "contain",
            backgroundRepeat: "repeat-x",
          }}
        />
        {/* Dải Lá Ngang Cạnh Dưới */}
        <div
          className="absolute -bottom-1 -left-2 -right-2 h-6 sm:h-8 pointer-events-none z-10 opacity-95 drop-shadow-[0_-2px_4px_rgba(0,0,0,0.35)]"
          style={{
            backgroundImage: "url('/games/animal-chess/board-foliage-bottom.png')",
            backgroundSize: "contain",
            backgroundRepeat: "repeat-x",
          }}
        />

        {/* Cụm lá cây rừng nhiệt đới phong phú, dày đặc quanh cả 4 góc & các điểm nhấn */}
        {/* Cụm lá Góc Trên - Trái */}
        <img
          src="/games/animal-chess/leaf-cluster-1.png"
          alt=""
          className="absolute -top-2.5 -left-2.5 w-32 sm:w-40 h-auto object-contain pointer-events-none z-20 opacity-95 drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
        />
        {/* Cụm lá Cạnh Trên - Giữa */}
        <img
          src="/games/animal-chess/leaf-cluster-3.png"
          alt=""
          className="absolute -top-2.5 left-1/2 -translate-x-1/2 w-32 sm:w-44 h-auto object-contain pointer-events-none z-20 opacity-90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.3)]"
        />
        {/* Cụm lá Góc Trên - Phải */}
        <img
          src="/games/animal-chess/leaf-cluster-2.png"
          alt=""
          className="absolute -top-2.5 -right-2.5 w-32 sm:w-40 h-auto object-contain pointer-events-none z-20 opacity-95 scale-x-[-1] drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
        />

        {/* Cụm lá Dọc Cạnh Trái (Dày dặn 4 tầng từ trên xuống dưới, nổi trên viền lá) */}
        <img
          src="/games/animal-chess/leaf-cluster-2.png"
          alt=""
          className="absolute top-[20%] -left-1.5 -translate-y-1/2 w-24 sm:w-32 h-auto object-contain pointer-events-none z-20 opacity-95 -rotate-90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
        />
        <img
          src="/games/animal-chess/leaf-cluster-3.png"
          alt=""
          className="absolute top-[40%] -left-2 -translate-y-1/2 w-24 sm:w-32 h-auto object-contain pointer-events-none z-20 opacity-95 -rotate-90 scale-x-[-1] drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
        />
        <img
          src="/games/animal-chess/leaf-cluster-1.png"
          alt=""
          className="absolute top-[60%] -left-1.5 -translate-y-1/2 w-24 sm:w-32 h-auto object-contain pointer-events-none z-20 opacity-95 -rotate-90 scale-y-[-1] drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
        />
        <img
          src="/games/animal-chess/leaf-cluster-2.png"
          alt=""
          className="absolute top-[80%] -left-1.5 -translate-y-1/2 w-24 sm:w-32 h-auto object-contain pointer-events-none z-20 opacity-95 -rotate-90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
        />

        {/* Cụm lá Dọc Cạnh Phải (Dày dặn 4 tầng từ trên xuống dưới, nổi trên viền lá) */}
        <img
          src="/games/animal-chess/leaf-cluster-1.png"
          alt=""
          className="absolute top-[20%] -right-1.5 -translate-y-1/2 w-24 sm:w-32 h-auto object-contain pointer-events-none z-20 opacity-95 rotate-90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
        />
        <img
          src="/games/animal-chess/leaf-cluster-3.png"
          alt=""
          className="absolute top-[40%] -right-2 -translate-y-1/2 w-24 sm:w-32 h-auto object-contain pointer-events-none z-20 opacity-95 rotate-90 scale-x-[-1] drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
        />
        <img
          src="/games/animal-chess/leaf-cluster-2.png"
          alt=""
          className="absolute top-[60%] -right-1.5 -translate-y-1/2 w-24 sm:w-32 h-auto object-contain pointer-events-none z-20 opacity-95 rotate-90 scale-y-[-1] drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
        />
        <img
          src="/games/animal-chess/leaf-cluster-1.png"
          alt=""
          className="absolute top-[80%] -right-1.5 -translate-y-1/2 w-24 sm:w-32 h-auto object-contain pointer-events-none z-20 opacity-95 rotate-90 drop-shadow-[0_2px_6px_rgba(0,0,0,0.4)]"
        />

        {/* Cụm lá Góc Dưới - Trái */}
        <img
          src="/games/animal-chess/leaf-cluster-2.png"
          alt=""
          className="absolute -bottom-2.5 -left-2.5 w-32 sm:w-40 h-auto object-contain pointer-events-none z-20 opacity-95 rotate-180 drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
        />
        {/* Cụm lá Cạnh Dưới - Giữa */}
        <img
          src="/games/animal-chess/leaf-cluster-3.png"
          alt=""
          className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-32 sm:w-44 h-auto object-contain pointer-events-none z-20 opacity-90 rotate-180 drop-shadow-[0_2px_6px_rgba(0,0,0,0.3)]"
        />
        {/* Cụm lá Góc Dưới - Phải */}
        <img
          src="/games/animal-chess/leaf-cluster-1.png"
          alt=""
          className="absolute -bottom-2.5 -right-2.5 w-32 sm:w-40 h-auto object-contain pointer-events-none z-20 opacity-95 scale-x-[-1] rotate-180 drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]"
        />

        {/* Lưới Chơi 7x9 Bãi Cỏ (Inner Playing Field) */}
        <div
          className="w-full aspect-[7/9] grid grid-cols-7 grid-rows-9 rounded-2xl overflow-hidden border-2 border-[#5B8532] shadow-[inset_0_3px_8px_rgba(0,0,0,0.3)] relative z-10"
            style={{
              backgroundImage: "url('/games/animal-chess/terrain-grass.png')",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
          {rowIndices.map((actualRow) =>
            colIndices.map((actualCol) => {
              const piece = board[actualRow][actualCol];
              const terrain = getTerrainType(actualRow, actualCol);
              const denInfo = isDen(actualRow, actualCol);

              const isSelected =
                selectedPos?.row === actualRow && selectedPos?.col === actualCol;
              const isValidTarget = validTargetsSet.has(`${actualRow}-${actualCol}`);
              const isLastMoveCell =
                lastMove &&
                ((lastMove.from.row === actualRow && lastMove.from.col === actualCol) ||
                  (lastMove.to.row === actualRow && lastMove.to.col === actualCol));

              // Subtle tactile checker tint overlay to keep grid coordinate readable
              const isCheckerLight = (actualRow + actualCol) % 2 === 0;

              let terrainOverlay = null;

              if (terrain === TerrainType.RIVER) {
                terrainOverlay = (
                  <div
                    className="absolute inset-0 pointer-events-none z-0 border border-sky-300/40 shadow-[inset_0_2px_8px_rgba(2,132,199,0.5)]"
                    style={{
                      backgroundImage: "url('/games/animal-chess/terrain-river.png')",
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  />
                );
              } else if (terrain === TerrainType.TRAP) {
                terrainOverlay = (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none p-0.5 z-0">
                    <img
                      src="/games/animal-chess/terrain-trap.png"
                      alt="Bẫy"
                      className="w-[96%] h-[96%] object-contain filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)]"
                    />
                  </div>
                );
              } else if (terrain === TerrainType.DEN) {
                const isBlueDen = denInfo.owner === AnimalColor.BLUE;
                terrainOverlay = (
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-0">
                    <img
                      src={
                        isBlueDen
                          ? "/games/animal-chess/terrain-den-blue.png"
                          : "/games/animal-chess/terrain-den-red.png"
                      }
                      alt="Hang"
                      className="w-full h-full object-contain filter drop-shadow-[0_4px_6px_rgba(0,0,0,0.35)] scale-110"
                    />
                  </div>
                );
              }

              return (
                <div
                  key={`${actualRow}-${actualCol}`}
                  onClick={() => !disabled && onCellClick(actualRow, actualCol)}
                  className={`relative flex items-center justify-center cursor-pointer border border-[#528A25]/35 transition-colors ${
                    isCheckerLight ? "bg-white/[0.04]" : "bg-black/[0.06]"
                  } ${
                    isSelected
                      ? "!bg-amber-300/80 ring-3 ring-amber-400 z-20 shadow-md"
                      : ""
                  } ${isLastMoveCell && !isSelected ? "!bg-amber-200/50 ring-2 ring-amber-300/80" : ""}`}
                >
                  {/* Terrain visual overlay */}
                  {terrainOverlay}

                  {/* Organic Grass Tufts & Stepping Pebbles for playable land & trap/den cells */}
                  {terrain !== TerrainType.RIVER && (
                    <div className="absolute inset-0 pointer-events-none z-0 overflow-hidden">
                      {/* Sỏi nhẹ tự nhiên (Stepping Pebbles) rải nhẹ ở các góc ô xen kẽ */}
                      {(actualRow + actualCol * 2) % 2 === 0 && (
                        <Icons
                          name={`animal-pebbles-${(actualRow * 2 + actualCol * 3) % 3}`}
                          size={13}
                          className={`absolute ${(actualRow + actualCol) % 4 < 2 ? "bottom-1.5 right-1.5" : "top-1.5 left-1.5"} opacity-85`}
                        />
                      )}

                      {/* Khóm cỏ vi mô tự nhiên */}
                      <Icons
                        name={`animal-grass-${(actualRow * 3 + actualCol * 5) % 3}`}
                        size={12}
                        className={`absolute ${(actualRow + actualCol) % 2 === 0 ? "bottom-1 left-1.5" : "bottom-1 right-2"} opacity-70`}
                      />
                      {(actualRow * 3 + actualCol) % 5 === 0 && (
                        <Icons
                          name={`animal-grass-${(actualRow * 2 + actualCol) % 3}`}
                          size={10}
                          className="absolute top-1 right-1.5 opacity-45"
                        />
                      )}
                    </div>
                  )}

                  {/* Animal Piece Component: Scaled nicely to fill cell */}
                  {piece && (
                    <div className="w-[96%] h-[96%] relative z-10 flex items-center justify-center">
                      <AnimalPieceView type={piece.type} color={piece.color} />
                    </div>
                  )}

                  {/* Valid Move Target Highlight */}
                  {isValidTarget && (
                    <div className="absolute inset-0 z-30 flex items-center justify-center pointer-events-none">
                      {piece ? (
                        <div className="w-full h-full border-4 border-rose-500 rounded-2xl scale-95 animate-pulse shadow-[0_0_12px_rgba(244,63,94,0.7)]" />
                      ) : (
                        <div className="w-3.5 h-3.5 sm:w-4 sm:h-4 bg-emerald-300 rounded-full ring-2 ring-white shadow-[0_2px_6px_rgba(16,185,129,0.8)]" />
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
