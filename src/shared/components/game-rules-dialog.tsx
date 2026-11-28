"use client";

import { useTranslations } from "next-intl";
import { type PortalProps } from "@/shared/types/portal.types";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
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
  WerewolfRulesContent,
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
      case GameType.WEREWOLF:
        return <WerewolfRulesContent />;
      default:
        return null;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <DialogContent
        showCloseButton={true}
        className="sm:max-w-xl h-[88dvh] sm:h-auto max-h-[88dvh] p-0 overflow-hidden flex flex-col"
      >
        {/* Fixed Header */}
        <div className="shrink-0 px-6 pt-5 pb-3 border-b border-border/40 relative pr-12">
          <DialogTitle className="text-base sm:text-lg font-black tracking-tight text-center">
            {gameTitle}
          </DialogTitle>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
          {renderContent()}
        </div>

        {/* Fixed Footer */}
        <div className="shrink-0 px-6 py-3 pb-[max(1rem,env(safe-area-inset-bottom))] border-t border-border/40 bg-card z-10 flex justify-end">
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
