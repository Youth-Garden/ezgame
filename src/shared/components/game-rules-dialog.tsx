"use client";

import { useTranslations } from "next-intl";
import { type PortalProps } from "@/shared/types/portal.types";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { GameType } from "@/shared/types/room";
import {
  XiangqiRulesContent,
  CaroRulesContent,
  BidaRulesContent,
  AnimalChessRulesContent,
  ChessRulesContent,
  WordDuelRulesContent,
  WordGridRulesContent,
  VocabBlitzRulesContent,
} from "./game-rules";

export interface GameRulesDialogData {
  gameType: GameType;
  gameTitle: string;
}

export function GameRulesDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<GameRulesDialogData>) {
  const tCommon = useTranslations("common");

  if (!data) return null;

  const { gameType, gameTitle } = data;

  const renderContent = () => {
    switch (gameType) {
      case GameType.XIANGQI:
        return <XiangqiRulesContent />;
      case GameType.CARO:
        return <CaroRulesContent />;
      case GameType.BIDA:
        return <BidaRulesContent />;
      case GameType.ANIMAL_CHESS:
        return <AnimalChessRulesContent />;
      case GameType.CHESS:
        return <ChessRulesContent />;
      case GameType.WORD_DUEL:
        return <WordDuelRulesContent />;
      case GameType.WORD_GRID:
        return <WordGridRulesContent />;
      case GameType.VOCAB_BLITZ:
        return <VocabBlitzRulesContent />;
      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <DialogContent showCloseButton={true} className="sm:max-w-xl max-h-[85vh] overflow-y-auto">
        <DialogHeader className="text-center sm:text-center pb-1">
          <DialogTitle className="text-base sm:text-lg font-black tracking-tight text-center">
            {gameTitle}
          </DialogTitle>
        </DialogHeader>

        <div className="py-2 space-y-4">
          {renderContent()}
        </div>

        {/* Close Button */}
        <div className="flex justify-end pt-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => onDismiss?.()}
            className="w-full sm:w-auto px-6 text-xs font-bold"
          >
            {tCommon("understand")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
