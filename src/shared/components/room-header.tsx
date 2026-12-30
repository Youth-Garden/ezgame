"use client";

import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/shared/components/ui/button";
import {
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@/shared/components/ui/tooltip";
import { Badge } from "@/shared/components/ui/badge";
import { sounds } from "@/shared/lib/sound-effects";
import {
  RouteEnum,
  getGamePlayRoute,
  getAbsoluteUrl,
} from "@/shared/constants/routes";
import { Icons } from "@/shared/icons";
import { usePortal } from "@/shared/components/portal";
import { ConfirmDialog, type ConfirmDialogData } from "./confirm-dialog";
import {
  MobileRoomActionsSheet,
  type MobileRoomActionsSheetData,
} from "./mobile-room-actions-sheet";
import { GameRulesDialog, type GameRulesDialogData } from "./game-rules-dialog";
import {
  InviteShareDialog,
  type InviteShareDialogData,
} from "./invite-share-dialog";
import { RoomCodeButton } from "./room-code-button";
import { RoomHeaderActions } from "./room-header-actions";
import {
  TransportNotice,
  getTransportNotice,
} from "@/shared/lib/realtime/room-channel";
import { cn } from "@/shared/lib/utils";
import { useAppStore } from "@/shared/store/app.store";
import { GameType } from "@/shared/types/room";

interface RoomHeaderProps {
  roomCode: string;
  gameTitle: string;
  gameType?: GameType;
  isOpponentOnline?: boolean;
  isGameActive?: boolean;
  onSurrender?: () => void;
  /** Inside GameStage: follows the Side layout into the rail. */
  isInShell?: boolean;
}

export function RoomHeader({
  roomCode,
  gameTitle,
  gameType = GameType.CARO,
  isOpponentOnline = false,
  isGameActive = false,
  onSurrender,
  isInShell = false,
}: RoomHeaderProps) {
  const router = useRouter();
  const transportKind = useAppStore((state) => state.transportKind);
  const channelStatus = useAppStore((state) => state.channelStatus);
  const setIsPageExiting = useAppStore((state) => state.setIsPageExiting);
  const transportNotice = getTransportNotice(transportKind, channelStatus);
  const tGame = useTranslations("game");
  const tNav = useTranslations("nav");
  const [presentConfirmDialog] = usePortal<ConfirmDialogData>(ConfirmDialog);
  const [presentMobileSheet] = usePortal<MobileRoomActionsSheetData>(
    MobileRoomActionsSheet,
  );
  const [presentRulesDialog] = usePortal<GameRulesDialogData>(GameRulesDialog);
  const [presentInviteDialog] =
    usePortal<InviteShareDialogData>(InviteShareDialog);
  const [soundOn, setSoundOn] = useState(sounds.isEnabled());
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  const toggleFullscreen = async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen not supported or blocked by user/browser permissions
    }
  };

  const navigateBackToLobby = () => {
    setIsPageExiting(true);
    setTimeout(() => {
      router.push(RouteEnum.HOME);
    }, 200);
  };

  const handleBack = () => {
    if (isOpponentOnline || isGameActive) {
      presentConfirmDialog({
        title: "Leave Current Match?",
        description:
          "A match is currently in progress. Leaving now will count as a surrender and your opponent will win.",
        confirmText: "Leave Match",
        variant: "destructive",
        icon3D: "leave-match-3d",
        showCloseButton: true,
        onConfirm: () => {
          navigateBackToLobby();
        },
      });
    } else {
      navigateBackToLobby();
    }
  };

  const toggleSound = () => {
    const nextState = !soundOn;
    sounds.setEnabled(nextState);
    setSoundOn(nextState);
  };

  const invitePath = getGamePlayRoute(gameType, roomCode);
  const inviteUrl = getAbsoluteUrl(invitePath);

  const openRules = () => presentRulesDialog({ gameType, gameTitle });
  const openInvite = () =>
    presentInviteDialog({ roomCode, inviteUrl, gameTitle });

  const handleOpenMobileSheet = () => {
    presentMobileSheet({
      roomCode,
      inviteUrl,
      soundOn,
      isFullscreen,
      onToggleSound: toggleSound,
      onToggleFullscreen: toggleFullscreen,
      onOpenRules: openRules,
      onOpenShare: openInvite,
      onSurrender,
      canSurrender: isGameActive,
    });
  };

  return (
    <header
      className={cn(
        "sticky top-0 z-30 flex h-[56px] w-full shrink-0 items-center bg-background/80 backdrop-blur-md select-none",
        isInShell
          ? "px-1 side:static side:col-start-2 side:row-start-1 side:px-0"
          : "px-3 sm:px-4",
      )}
    >
      <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-2 sm:gap-3">
        {/* Left: Back & Game Info */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="secondary"
                size="icon-sm"
                onClick={handleBack}
                aria-label={tNav("backToLobby")}
                className="shrink-0"
              >
                <Icons name="arrow-left" size={16} />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom" align="start">
              {tNav("backToLobby")}
            </TooltipContent>
          </Tooltip>

          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
            <span className="font-bold text-xs sm:text-base text-foreground tracking-tight truncate">
              {gameTitle}
            </span>

            <RoomCodeButton roomCode={roomCode} />

            {transportNotice === TransportNotice.LOCAL_ONLY && (
              <Badge
                variant="secondary"
                size="sm"
                className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 shrink-0"
              >
                {tGame("localBrowserOnly")}
              </Badge>
            )}
            {transportNotice === TransportNotice.RECONNECTING && (
              <Badge
                variant="warning"
                size="sm"
                className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 shrink-0"
              >
                {tGame("reconnecting")}
              </Badge>
            )}
            {transportNotice === TransportNotice.UNAVAILABLE && (
              <Badge
                variant="destructive"
                size="sm"
                className="text-[9px] sm:text-[10px] px-1.5 sm:px-2 py-0.5 shrink-0"
              >
                {tGame("offline")}
              </Badge>
            )}
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {/* Mobile: Compact 3-dots sheet trigger (visible on mobile, hidden on sm+) */}
          <div className={cn("sm:hidden", isInShell && "side:block")}>
            <Button
              variant="secondary"
              size="icon-sm"
              onClick={handleOpenMobileSheet}
              aria-label="Room actions"
            >
              <Icons name="more-horizontal" size={18} />
            </Button>
          </div>

          {/* Desktop & Tablet: Full action buttons (hidden on mobile, flex on sm+) */}
          <div
            className={cn(
              "hidden items-center gap-2 sm:flex",
              isInShell && "side:hidden",
            )}
          >
            <RoomHeaderActions
              isFullscreen={isFullscreen}
              soundOn={soundOn}
              onOpenRules={openRules}
              onToggleFullscreen={toggleFullscreen}
              onToggleSound={toggleSound}
              onOpenInvite={openInvite}
            />
          </div>
        </div>
      </div>
    </header>
  );
}
