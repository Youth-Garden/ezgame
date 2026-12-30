"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useCopyToClipboard } from "@uidotdev/usehooks";
import { type PortalProps } from "@/shared/types/portal.types";
import { Button } from "@/shared/components/ui/button";
import { Switch } from "@/shared/components/ui/switch";
import { Icons } from "@/shared/icons";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/shared/components/ui/sheet";

export interface MobileRoomActionsSheetData {
  roomCode: string;
  inviteUrl: string;
  soundOn: boolean;
  isFullscreen: boolean;
  onToggleSound: () => void;
  onToggleFullscreen: () => void;
  onOpenRules?: () => void;
  onOpenShare?: () => void;
  onSurrender?: () => void;
  canSurrender?: boolean;
}

export function MobileRoomActionsSheet({
  isOpen,
  onDismiss,
  data,
}: PortalProps<MobileRoomActionsSheetData>) {
  const t = useTranslations("game");
  const tNav = useTranslations("nav");

  const [localSoundOn, setLocalSoundOn] = useState(data?.soundOn ?? true);
  const [localFullscreen, setLocalFullscreen] = useState(
    data?.isFullscreen ?? false,
  );
  const [, copyToClipboard] = useCopyToClipboard();
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (data?.soundOn !== undefined) {
      setLocalSoundOn(data.soundOn);
    }
  }, [data?.soundOn]);

  useEffect(() => {
    if (data?.isFullscreen !== undefined) {
      setLocalFullscreen(data.isFullscreen);
    }
  }, [data?.isFullscreen]);

  if (!data) return null;

  const {
    roomCode,
    onToggleSound,
    onToggleFullscreen,
    onOpenRules,
    onOpenShare,
    onSurrender,
    canSurrender = true,
  } = data;

  const handleCopyCode = async () => {
    try {
      await copyToClipboard(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      navigator.clipboard?.writeText(roomCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  const handleSoundToggle = (checked: boolean) => {
    setLocalSoundOn(checked);
    onToggleSound();
  };

  const handleFullscreenToggle = () => {
    setLocalFullscreen((prev) => !prev);
    onToggleFullscreen();
  };

  return (
    <Sheet open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <SheetContent
        side="bottom"
        showCloseButton={true}
        className="flex max-h-dvh flex-col gap-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] side:gap-3 side:pt-4"
      >
        <SheetHeader>
          <div className="flex items-center gap-2">
            <SheetTitle>{t("roomActions")}</SheetTitle>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleCopyCode}
              aria-label={t("clickToCopyCode")}
              className="font-mono gap-1.5 font-semibold"
            >
              <span>#{roomCode}</span>
              {copiedCode ? (
                <Icons
                  name="check"
                  size={12}
                  className="text-emerald-500 animate-in zoom-in-75 duration-150"
                />
              ) : (
                <Icons
                  name="copy"
                  size={12}
                  className="text-muted-foreground"
                />
              )}
            </Button>
          </div>
        </SheetHeader>

        {/* Action List */}
        <div className="grid min-h-0 grid-cols-1 gap-2 overflow-y-auto side:grid-cols-2">
          {onOpenRules && (
            <Button
              variant="secondary"
              size="default"
              className="w-full justify-between h-11 px-4 rounded-xl !bg-secondary !text-secondary-foreground hover:!bg-secondary/80 text-xs font-semibold"
              onClick={onOpenRules}
            >
              <span className="flex items-center gap-2.5">
                <Icons name="book" size={16} />
                <span>{t("gameRules")}</span>
              </span>
              <Icons
                name="arrow-right"
                size={14}
                className="text-muted-foreground"
              />
            </Button>
          )}

          {/* Toggle Sound */}
          <div className="flex items-center justify-between h-11 px-4 rounded-xl bg-secondary text-secondary-foreground text-xs font-semibold select-none">
            <span className="flex items-center gap-2.5">
              <Icons name={localSoundOn ? "volume2" : "volumex"} size={16} />
              <span>{localSoundOn ? t("soundOn") : t("soundOff")}</span>
            </span>
            <Switch
              checked={localSoundOn}
              onCheckedChange={handleSoundToggle}
              aria-label={tNav("toggleSound")}
            />
          </div>

          {/* Full Screen */}
          <Button
            variant="secondary"
            size="default"
            className="w-full justify-between h-11 px-4 rounded-xl !bg-secondary !text-secondary-foreground hover:!bg-secondary/80 text-xs font-semibold"
            onClick={handleFullscreenToggle}
          >
            <span className="flex items-center gap-2.5">
              <Icons
                name={localFullscreen ? "minimize" : "maximize"}
                size={16}
              />
              <span>
                {localFullscreen ? t("exitFullScreen") : t("fullScreen")}
              </span>
            </span>
          </Button>

          {/* Invite Friends */}
          {onOpenShare && (
            <Button
              variant="default"
              size="default"
              className="w-full justify-center h-11 px-4 rounded-xl text-xs font-semibold"
              onClick={onOpenShare}
            >
              <Icons name="share" size={16} className="mr-2" />
              <span>{tNav("inviteFriends")}</span>
            </Button>
          )}

          {/* Surrender */}
          {onSurrender && canSurrender && (
            <Button
              variant="destructive"
              size="default"
              className="w-full justify-center h-11 px-4 rounded-xl text-xs font-semibold"
              onClick={onSurrender}
            >
              <span>{t("surrender")}</span>
            </Button>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
