import { memo } from "react";
import Image from "next/image";
import { CaroPlayer } from "../types";

export type CaroPieceSize = "xs" | "sm" | "md" | "lg";

interface CaroPieceMarkProps {
  value: CaroPlayer;
  size?: CaroPieceSize;
  className?: string;
}

const SIZE_MAP: Record<CaroPieceSize, { container: string; pixelSize: number }> = {
  xs: {
    container: "w-4 h-4",
    pixelSize: 16,
  },
  sm: {
    container: "w-5 h-5",
    pixelSize: 20,
  },
  md: {
    container: "w-full h-full p-0.5",
    pixelSize: 32,
  },
  lg: {
    container: "w-full h-full",
    pixelSize: 36,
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
        <Image
          src="/games/caro/piece-x-2.5d.png"
          alt="X"
          width={sizeConfig.pixelSize}
          height={sizeConfig.pixelSize}
          className="object-contain drop-shadow-sm select-none pointer-events-none transition-transform duration-150 animate-in zoom-in-75"
          priority={size === "lg"}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex items-center justify-center shrink-0 select-none ${sizeConfig.container} ${className}`}
    >
      <Image
        src="/games/caro/piece-o-2.5d.png"
        alt="O"
        width={sizeConfig.pixelSize}
        height={sizeConfig.pixelSize}
        className="object-contain drop-shadow-sm select-none pointer-events-none transition-transform duration-150 animate-in zoom-in-75"
        priority={size === "lg"}
      />
    </div>
  );
});
