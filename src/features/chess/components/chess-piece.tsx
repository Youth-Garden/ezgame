import { memo } from "react";
import { ChessPieceColor, ChessPieceType } from "../types";
import { Icons } from "@/shared/icons";

interface ChessPieceProps {
  type: ChessPieceType;
  color: ChessPieceColor;
  className?: string;
}

const PIECE_ICON_MAP: Record<ChessPieceType, string> = {
  [ChessPieceType.PAWN]: "chess-pawn",
  [ChessPieceType.KNIGHT]: "chess-knight",
  [ChessPieceType.BISHOP]: "chess-bishop",
  [ChessPieceType.ROOK]: "chess-rook",
  [ChessPieceType.QUEEN]: "chess-queen",
  [ChessPieceType.KING]: "chess-king",
};

export const ChessPieceView = memo(function ChessPieceView({
  type,
  color,
  className = "w-full h-full",
}: ChessPieceProps) {
  const iconName = PIECE_ICON_MAP[type];
  const pieceColor = color === ChessPieceColor.WHITE ? "white" : "black";

  return (
    <Icons
      name={iconName}
      className={className}
      // @ts-expect-error custom pieceColor prop
      pieceColor={pieceColor}
    />
  );
});
