"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { type PortalProps } from "@/shared/types/portal.types";
import { ChessPieceColor, ChessPieceType } from "../types";
import { ChessPieceView } from "./chess-piece";

export interface PawnPromotionDialogData {
  color: ChessPieceColor;
  onSelect: (promotion: ChessPieceType) => void;
}

export function PawnPromotionDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<PawnPromotionDialogData>) {
  const t = useTranslations("game");

  if (!data) return null;

  const choices: Array<{ type: ChessPieceType; label: string }> = [
    { type: ChessPieceType.QUEEN, label: t("queen") },
    { type: ChessPieceType.ROOK, label: t("rook") },
    { type: ChessPieceType.BISHOP, label: t("bishop") },
    { type: ChessPieceType.KNIGHT, label: t("knight") },
  ];

  const handleSelect = (pieceType: ChessPieceType) => {
    data.onSelect(pieceType);
    onDismiss?.();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <DialogContent
        showCloseButton={false}
        className="sm:max-w-md text-center"
      >
        <DialogHeader>
          <DialogTitle className="text-xl font-black text-foreground">
            {t("promotePawnTitle")}
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground">
            {t("promotePawnDesc")}
          </DialogDescription>
        </DialogHeader>

        <div className="grid grid-cols-4 gap-3 py-4">
          {choices.map((choice) => (
            <Button
              key={choice.type}
              variant="subtle"
              onClick={() => handleSelect(choice.type)}
              className="h-24 flex-col gap-1.5 group"
            >
              <div className="w-11 h-11 flex items-center justify-center transition-transform group-hover:scale-110">
                <ChessPieceView type={choice.type} color={data.color} />
              </div>
              <span className="text-xs font-semibold text-foreground">
                {choice.label}
              </span>
            </Button>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}
