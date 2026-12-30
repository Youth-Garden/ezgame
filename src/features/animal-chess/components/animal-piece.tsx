import { memo } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { AnimalColor, AnimalType } from "../types";
import {
  ANIMAL_NAME_KEYS,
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
  showRank = true,
}: AnimalPieceProps) {
  const t = useTranslations("game");
  const isBlue = color === AnimalColor.BLUE;
  const rank = ANIMAL_RANKS[type];
  const localizedName = t(ANIMAL_NAME_KEYS[type]);
  const imgPath = ANIMAL_SVG_PATHS[type];

  return (
    <div
      title={`${localizedName} (${rank})`}
      className={`relative w-full h-full flex flex-col items-center justify-center overflow-hidden select-none transition-transform duration-150 transform-gpu hover:-translate-y-1 active:translate-y-0.5 group ${className}`}
    >
      {/* Distinct Team Base Pedestal under figurine */}
      <div
        className={`absolute bottom-0.5 w-[88%] h-[24%] rounded-full transition-all duration-150 ${
          isBlue
            ? "bg-sky-500/45 ring-2 ring-sky-400/85 group-hover:bg-sky-500/60 shadow-[0_3px_8px_rgba(14,165,233,0.45)]"
            : "bg-rose-500/45 ring-2 ring-rose-400/85 group-hover:bg-rose-500/60 shadow-[0_3px_8px_rgba(244,63,94,0.45)]"
        }`}
      />

      {/* Compact Circular Rank Badge (1-8) */}
      {showRank && (
        <span
          className={`absolute top-0.5 right-0.5 size-[clamp(12px,var(--board-cell,64px)*0.28,20px)] rounded-full flex items-center justify-center text-[length:clamp(8px,var(--board-cell,64px)*0.16,11px)] font-black leading-none border border-white/90 shadow-xs z-20 pointer-events-none ${
            isBlue ? "bg-blue-600 text-white" : "bg-rose-600 text-white"
          }`}
        >
          {rank}
        </span>
      )}

      {/* Full-Body Animal Figurine */}
      <div className="relative w-[88%] h-[86%] flex items-center justify-center shrink-0 z-10 drop-shadow-[0_4px_6px_rgba(0,0,0,0.28)]">
        <Image
          src={imgPath}
          alt={localizedName}
          width={90}
          height={90}
          className="w-full h-full object-contain pointer-events-none select-none"
          priority
        />
      </div>

      {/* Confined Localized Animal Name Tag inside token bounds */}
      {showRank && (
        <span
          className={`absolute bottom-0 max-w-[92%] truncate px-1.5 py-0.5 rounded-full text-[length:clamp(7px,var(--board-cell,64px)*0.13,9px)] font-bold leading-none tracking-tight border border-white/85 shadow-xs z-20 pointer-events-none ${
            isBlue ? "bg-blue-600 text-white" : "bg-rose-600 text-white"
          }`}
        >
          {localizedName}
        </span>
      )}
    </div>
  );
});
