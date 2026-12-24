import { memo } from "react";
import { CaroXIcon, CaroOIcon } from "@/shared/icons/svgs/caro-icons";
import { CaroPlayer } from "../types";

export type CaroPieceSize = "xs" | "sm" | "md" | "lg";

interface CaroPieceMarkProps {
  value: CaroPlayer;
  size?: CaroPieceSize;
  className?: string;
}

const SIZE_MAP: Record<
  CaroPieceSize,
  { container: string; iconSize: number | string; strokeWidth: number }
> = {
  xs: {
    container: "w-4 h-4",
    iconSize: 13,
    strokeWidth: 3.2,
  },
  sm: {
    container: "w-5 h-5",
    iconSize: 17,
    strokeWidth: 3.2,
  },
  md: {
    container: "w-full h-full p-[12%]",
    iconSize: "100%",
    strokeWidth: 3.5,
  },
  lg: {
    container: "w-full h-full p-[8%]",
    iconSize: "100%",
    strokeWidth: 3.5,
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
        <CaroXIcon
          size={sizeConfig.iconSize}
          strokeWidth={sizeConfig.strokeWidth}
          className="text-blue-500 drop-shadow-[0_1px_2px_rgba(59,130,246,0.35)] select-none pointer-events-none transition-transform duration-150 animate-in zoom-in-75"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 select-none ${sizeConfig.container} ${className}`}
    >
      <CaroOIcon
        size={sizeConfig.iconSize}
        strokeWidth={sizeConfig.strokeWidth}
        className="text-rose-500 drop-shadow-[0_1px_2px_rgba(244,63,94,0.35)] select-none pointer-events-none transition-transform duration-150 animate-in zoom-in-75"
      />
    </div>
  );
});
