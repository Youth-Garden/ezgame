"use client";

import { useTranslations } from "next-intl";
import { ChessPieceView } from "@/features/chess/components/chess-piece";
import { ChessPieceColor, ChessPieceType } from "@/features/chess/types";

export function ChessRulesContent() {
  const tRules = useTranslations("rules");

  const pieces = [
    {
      type: ChessPieceType.KING,
      name: tRules("chessKing"),
      desc: tRules("chessKingDesc"),
    },
    {
      type: ChessPieceType.QUEEN,
      name: tRules("chessQueen"),
      desc: tRules("chessQueenDesc"),
    },
    {
      type: ChessPieceType.ROOK,
      name: tRules("chessRook"),
      desc: tRules("chessRookDesc"),
    },
    {
      type: ChessPieceType.BISHOP,
      name: tRules("chessBishop"),
      desc: tRules("chessBishopDesc"),
    },
    {
      type: ChessPieceType.KNIGHT,
      name: tRules("chessKnight"),
      desc: tRules("chessKnightDesc"),
    },
    {
      type: ChessPieceType.PAWN,
      name: tRules("chessPawn"),
      desc: tRules("chessPawnDesc"),
    },
  ];

  return (
    <>
      {/* Chess Pieces Table with authentic Chess square cell */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("chessPiecesTable")}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {pieces.map((item) => (
            <div
              key={item.type}
              className="flex items-center gap-3 p-2.5 rounded-xl bg-background/60"
            >
              <div className="w-10 h-10 rounded-lg bg-[#F7EBD4] border border-[#8B5A2B]/30 shadow-xs flex items-center justify-center shrink-0">
                <ChessPieceView
                  type={item.type}
                  color={ChessPieceColor.WHITE}
                  className="w-7 h-7"
                />
              </div>
              <div className="text-[11px] leading-snug">
                <strong className="text-foreground block">{item.name}</strong>
                <span className="text-muted-foreground">{item.desc}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Chess Special Rules */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("chessSpecialRules")}
        </div>
        <ul className="space-y-1.5 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">
              {tRules("chessCastling")}
            </strong>{" "}
            {tRules("chessCastlingDesc")}
          </li>
          <li>
            <strong className="text-foreground">
              {tRules("chessPromotion")}
            </strong>{" "}
            {tRules("chessPromotionDesc")}
          </li>
          <li>
            <strong className="text-foreground">
              {tRules("chessEnPassant")}
            </strong>{" "}
            {tRules("chessEnPassantDesc")}
          </li>
          <li>
            <strong className="text-emerald-500">
              {tRules("chessWinCondition")}
            </strong>{" "}
            {tRules("chessWinConditionDesc")}
          </li>
        </ul>
      </div>
    </>
  );
}
