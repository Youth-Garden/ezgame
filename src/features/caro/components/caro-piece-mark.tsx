import { memo } from "react";
import { CaroPlayer } from "../types";
import { Icons } from "@/shared/icons";

export type CaroPieceSize = "xs" | "sm" | "md" | "lg";

interface CaroPieceMarkProps {
  value: CaroPlayer;
  size?: CaroPieceSize;
  className?: string;
}

const SIZE_MAP: Record<CaroPieceSize, { container: string; iconSize: number }> = {
  xs: {
    container: "w-4 h-4",
    iconSize: 12,
  },
  sm: {
    container: "w-5 h-5",
    iconSize: 16,
  },
  md: {
    container: "w-7 h-7 sm:w-8 sm:h-8",
    iconSize: 22,
  },
  lg: {
    container: "w-full h-full",
    iconSize: 24,
  },
};

export const CaroPieceMark = memo(function CaroPieceMark({
  value,
  size = "md",
  className = "",
}: CaroPieceMarkProps) {
  const sizeConfig = SIZE_MAP[size];

  if (value === CaroPlayer.X) {
    return (
      <div
        className={`relative flex items-center justify-center shrink-0 select-none ${sizeConfig.container} ${className}`}
      >
        <Icons
          name="caro-x"
          size={sizeConfig.iconSize}
          className="text-indigo-600 dark:text-indigo-400 drop-shadow-xs"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 select-none ${sizeConfig.container} ${className}`}
    >
      <Icons
        name="caro-o"
        size={sizeConfig.iconSize}
        className="text-rose-600 dark:text-rose-400 drop-shadow-xs"
      />
    </div>
  );
});
