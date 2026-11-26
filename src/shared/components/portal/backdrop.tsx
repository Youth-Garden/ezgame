"use client";

import { cn } from "@/shared/lib/utils";

interface BackdropProps {
  isOpen?: boolean;
  onPress?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

export const Backdrop = ({
  isOpen,
  onPress,
  className,
  style,
}: BackdropProps) => {
  return (
    <div
      onClick={onPress}
      style={style}
      onTouchMove={(e) => {
        if (isOpen) {
          e.preventDefault();
        }
      }}
      onWheel={(e) => {
        if (isOpen) {
          e.stopPropagation();
        }
      }}
      className={cn(
        "fixed inset-0 bg-black/60 transition-opacity duration-150 ease-out",
        isOpen
          ? "opacity-100 pointer-events-auto"
          : "opacity-0 pointer-events-none",
        className,
      )}
      aria-hidden="true"
    />
  );
};
