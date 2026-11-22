"use client";

import { useMemo } from "react";
import { AnimalBoardState, AnimalColor, TerrainType, type Position } from "../types";
import { BOARD_COLS, BOARD_ROWS, getTerrainType, isTrap, isDen } from "../utils/animal-chess-rules";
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
  // Flip board for Red so own pieces are at the bottom
  const isFlipped = myColor === AnimalColor.RED;

  const rowIndices = useMemo(() => {
    const list = Array.from({ length: BOARD_ROWS }, (_, i) => i);
    return isFlipped ? list.reverse() : list;
  }, [isFlipped]);

  const colIndices = useMemo(() => {
    const list = Array.from({ length: BOARD_COLS }, (_, i) => i);
    return isFlipped ? list.reverse() : list;
  }, [isFlipped]);

  const validTargetsSet = useMemo(() => {
    const set = new Set<string>();
    validMoves.forEach((pos) => set.add(`${pos.row}-${pos.col}`));
    return set;
  }, [validMoves]);

  return (
    <div className="w-full flex flex-col items-center select-none relative">
      {/* 1. Lớp Đế Gỗ Tự Nhiên Ngoài Cùng (Real Birch Wood Texture Frame) */}
      <div
        className="w-full p-2.5 sm:p-3.5 rounded-3xl border-4 border-[#C89B6D] shadow-[0_20px_40px_rgba(0,0,0,0.22),0_4px_10px_rgba(0,0,0,0.1),inset_0_2px_4px_rgba(255,255,255,0.7),inset_0_-4px_6px_rgba(150,90,40,0.3)] flex flex-col items-center relative z-10 overflow-hidden"
        style={{
          backgroundImage: "url('/textures/wood-birch.png')",
          backgroundSize: "cover",
          backgroundPosition: "center",
        }}
      >
        {/* 2. Lớp Nẹp Viền Gỗ Lòng Bàn Cờ Kết Hợp Cụm Lá Cây Tự Nhiên (Wooden Inner Rim with Organic Leaf Accents) */}
        <div
          className="w-full p-2.5 sm:p-3 rounded-2xl border-2 border-[#A67848] shadow-[inset_0_3px_8px_rgba(0,0,0,0.3),0_2px_4px_rgba(0,0,0,0.15)] flex flex-col items-center relative overflow-hidden"
        >
          {/* Cụm lá cây rừng nhiệt đới phong phú dày dặn quanh 4 cạnh & góc */}
          {/* Cụm lá Góc Trên - Trái */}
          <img
            src="/games/animal-chess/leaf-cluster-1.png"
            alt=""
            className="absolute -top-1 -left-1 w-28 sm:w-36 h-auto object-contain pointer-events-none z-0 opacity-95 drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />
          {/* Cụm lá Cạnh Trên - Giữa */}
          <img
            src="/games/animal-chess/leaf-cluster-3.png"
            alt=""
            className="absolute -top-2 left-1/2 -translate-x-1/2 w-28 sm:w-40 h-auto object-contain pointer-events-none z-0 opacity-90 drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />
          {/* Cụm lá Góc Trên - Phải */}
          <img
            src="/games/animal-chess/leaf-cluster-2.png"
            alt=""
            className="absolute -top-1 -right-1 w-28 sm:w-36 h-auto object-contain pointer-events-none z-0 opacity-95 scale-x-[-1] drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />

          {/* Cụm lá Cạnh Trái - Bờ Sông Trên */}
          <img
            src="/games/animal-chess/leaf-cluster-2.png"
            alt=""
            className="absolute top-1/3 -left-3 -translate-y-1/2 w-20 sm:w-28 h-auto object-contain pointer-events-none z-0 opacity-90 -rotate-90 drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />
          {/* Cụm lá Cạnh Trái - Bờ Sông Dưới */}
          <img
            src="/games/animal-chess/leaf-cluster-1.png"
            alt=""
            className="absolute top-2/3 -left-3 -translate-y-1/2 w-20 sm:w-28 h-auto object-contain pointer-events-none z-0 opacity-90 -rotate-90 scale-y-[-1] drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />

          {/* Cụm lá Cạnh Phải - Bờ Sông Trên */}
          <img
            src="/games/animal-chess/leaf-cluster-1.png"
            alt=""
            className="absolute top-1/3 -right-3 -translate-y-1/2 w-20 sm:w-28 h-auto object-contain pointer-events-none z-0 opacity-90 rotate-90 drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />
          {/* Cụm lá Cạnh Phải - Bờ Sông Dưới */}
          <img
            src="/games/animal-chess/leaf-cluster-2.png"
            alt=""
            className="absolute top-2/3 -right-3 -translate-y-1/2 w-20 sm:w-28 h-auto object-contain pointer-events-none z-0 opacity-90 rotate-90 scale-y-[-1] drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />

          {/* Cụm lá Góc Dưới - Trái */}
          <img
            src="/games/animal-chess/leaf-cluster-2.png"
            alt=""
            className="absolute -bottom-1 -left-1 w-28 sm:w-36 h-auto object-contain pointer-events-none z-0 opacity-95 rotate-180 drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />
          {/* Cụm lá Cạnh Dưới - Giữa */}
          <img
            src="/games/animal-chess/leaf-cluster-3.png"
            alt=""
            className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-28 sm:w-40 h-auto object-contain pointer-events-none z-0 opacity-90 rotate-180 drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />
          {/* Cụm lá Góc Dưới - Phải */}
          <img
            src="/games/animal-chess/leaf-cluster-1.png"
            alt=""
            className="absolute -bottom-1 -right-1 w-28 sm:w-36 h-auto object-contain pointer-events-none z-0 opacity-95 scale-x-[-1] rotate-180 drop-shadow-[0_2px_5px_rgba(0,0,0,0.3)]"
          />

          {/* 3. Lưới Chơi 7x9 Bãi Cỏ (Inner Playing Field) */}
          <div
            className="w-full aspect-[7/9] grid grid-cols-7 grid-rows-9 rounded-xl overflow-hidden border-2 border-[#5B8532] shadow-[inset_0_3px_8px_rgba(0,0,0,0.3)] relative z-10"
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
              const trapInfo = isTrap(actualRow, actualCol);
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
  </div>
);
}
