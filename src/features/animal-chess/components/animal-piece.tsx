import { memo } from "react";
import Image from "next/image";
import { AnimalColor, AnimalType } from "../types";
import {
  ANIMAL_NAMES_VI,
  ANIMAL_RANKS,
  ANIMAL_SVG_PATHS,
} from "../utils/animal-chess-rules";

export interface AnimalPieceProps {
  type: AnimalType;
  color: AnimalColor;
  className?: string;
  size?: "sm" | "md" | "lg";
  showRank?: boolean;
}

export const AnimalPieceView = memo(function AnimalPieceView({
  type,
  color,
  className = "w-full h-full",
  size = "md",
  showRank = true,
}: AnimalPieceProps) {
  const isBlue = color === AnimalColor.BLUE;
  const rank = ANIMAL_RANKS[type];
  const name = ANIMAL_NAMES_VI[type];
  const imgPath = ANIMAL_SVG_PATHS[type];

  return (
    <div
      className={`relative w-full h-full flex flex-col items-center justify-end select-none transition-all duration-150 transform-gpu hover:-translate-y-1.5 active:translate-y-0.5 group ${className}`}
    >
      {/* Team Base directly under animal feet - solid distinct team color without gradient */}
      <div
        className={`absolute bottom-0.5 w-[76%] h-3 rounded-full transition-all duration-150 ${
          isBlue
            ? "bg-sky-400/40 group-hover:bg-sky-400/60 shadow-[0_2px_6px_rgba(14,165,233,0.4)]"
            : "bg-rose-400/40 group-hover:bg-rose-400/60 shadow-[0_2px_6px_rgba(244,63,94,0.4)]"
        }`}
      />

      {/* Full-Body Chubby Figurine Animal - Large scale */}
      <div className="relative w-full h-[96%] flex items-center justify-center shrink-0 z-10 drop-shadow-[0_4px_6px_rgba(0,0,0,0.25)]">
        <Image
          src={imgPath}
          alt={name}
          width={90}
          height={90}
          className="w-full h-full object-contain pointer-events-none select-none drop-shadow-[0_1px_2px_rgba(255,255,255,0.4)]"
          priority
        />
      </div>

      {/* Team Indicator Badge: Neu-brutalist pill with crisp border and clear shadow */}
      {showRank && (
        <div
          className={`absolute -bottom-1 flex items-center gap-1 px-1.5 py-0.5 rounded-full border-2 shadow-[0_2px_4px_rgba(0,0,0,0.3)] z-20 whitespace-nowrap select-none pointer-events-none font-sans ${
            isBlue
              ? "bg-blue-600 border-white text-white"
              : "bg-rose-600 border-white text-white"
          }`}
        >
          <span className="text-[10px] font-black tracking-tight leading-none whitespace-nowrap drop-shadow-[0_1px_1px_rgba(0,0,0,0.4)]">
            {name}
          </span>
          <span
            className={`text-[9px] font-black px-1.5 py-0.2 rounded-full leading-none whitespace-nowrap ${
              isBlue ? "bg-white text-blue-700" : "bg-white text-rose-700"
            }`}
          >
            {rank}
          </span>
        </div>
      )}
    </div>
  );
});
