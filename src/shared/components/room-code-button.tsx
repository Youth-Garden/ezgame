"use client";

import { useState } from "react";
import { useCopyToClipboard } from "@uidotdev/usehooks";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import { Icons } from "@/shared/icons";

export function RoomCodeButton({ roomCode }: { roomCode: string }) {
  const tGame = useTranslations("game");
  const [, copyToClipboard] = useCopyToClipboard();
  const [isCopied, setIsCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await copyToClipboard(roomCode);
    } catch {
      navigator.clipboard?.writeText(roomCode);
    }
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2000);
  };

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleCopy}
          className="shrink-0 gap-1.5 font-mono"
        >
          <span>#{roomCode}</span>
          <Icons
            name={isCopied ? "check" : "copy"}
            size={12}
            className={isCopied ? "text-emerald-500" : "text-muted-foreground"}
          />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{tGame("clickToCopyCode")}</TooltipContent>
    </Tooltip>
  );
}
