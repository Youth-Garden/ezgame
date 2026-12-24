"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import { Icons } from "@/shared/icons";

interface RoomHeaderActionsProps {
  isFullscreen: boolean;
  soundOn: boolean;
  onOpenRules: () => void;
  onToggleFullscreen: () => void;
  onToggleSound: () => void;
  onOpenInvite: () => void;
}

export function RoomHeaderActions({
  isFullscreen,
  soundOn,
  onOpenRules,
  onToggleFullscreen,
  onToggleSound,
  onOpenInvite,
}: RoomHeaderActionsProps) {
  const tGame = useTranslations("game");
  const tNav = useTranslations("nav");

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={onOpenRules}
            aria-label="Game Rules & Guide"
          >
            <Icons name="book" size={16} className="text-foreground" />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">{tGame("gameRules")}</TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="secondary"
            size="icon-sm"
            onClick={onToggleFullscreen}
            aria-label={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            <Icons
              name={isFullscreen ? "minimize" : "maximize"}
              size={16}
              className="text-foreground"
            />
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="secondary" size="icon-sm" onClick={onToggleSound}>
            {soundOn ? (
              <Icons name="volume2" size={16} className="text-foreground" />
            ) : (
              <Icons
                name="volumex"
                size={16}
                className="text-muted-foreground"
              />
            )}
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom">
          {soundOn ? "Mute audio" : "Enable audio"}
        </TooltipContent>
      </Tooltip>

      {/* Invite / Share Dialog Trigger Button with Tooltip */}
      <Tooltip>
        <TooltipTrigger asChild>
          <Button
            variant="default"
            size="sm"
            onClick={onOpenInvite}
            className="gap-2 font-semibold"
          >
            <Icons name="share" size={14} />
            <span>{tNav("inviteFriends", { defaultMessage: "Mời bạn" })}</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent side="bottom" align="end">
          {tNav("inviteFriendsTooltip", {
            defaultMessage: "Mời bạn bè cùng chơi qua mã QR hoặc đường dẫn",
          })}
        </TooltipContent>
      </Tooltip>
    </>
  );
}
