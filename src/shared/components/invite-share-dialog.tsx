"use client";

import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Input } from "@/shared/components/ui/input";
import {
  SocialShareEnum,
  formatSocialShareUrl,
} from "@/shared/constants/social-share";
import { Icons } from "@/shared/icons";
import { TransportKind } from "@/shared/lib/realtime/room-channel";
import { useAppStore } from "@/shared/store/app.store";
import { type PortalProps } from "@/shared/types/portal.types";
import { useCopyToClipboard } from "@uidotdev/usehooks";
import { useTranslations } from "next-intl";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";

export interface InviteShareDialogData {
  roomCode: string;
  inviteUrl: string;
  gameTitle?: string;
}

export function InviteShareDialog({
  isOpen,
  onDismiss,
  data,
}: PortalProps<InviteShareDialogData>) {
  const tNav = useTranslations("nav");
  const tCommon = useTranslations("common");
  const transportKind = useAppStore((state) => state.transportKind);
  const [, copyToClipboard] = useCopyToClipboard();
  const [copied, setCopied] = useState(false);

  if (!data) return null;

  const { roomCode, inviteUrl, gameTitle = "EzGame" } = data;
  const shareText = tNav("shareText", { game: gameTitle, code: roomCode });

  const handleCopyLink = async () => {
    try {
      await copyToClipboard(inviteUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `EzGame - ${gameTitle}`,
          text: shareText,
          url: inviteUrl,
        });
      } catch {
        // User cancelled share
      }
    } else {
      handleCopyLink();
    }
  };

  const handleShareMessenger = () => {
    const url = formatSocialShareUrl(SocialShareEnum.MESSENGER, {
      url: inviteUrl,
    });
    window.open(url, "_blank", "width=600,height=500");
  };

  const handleShareTelegram = () => {
    const url = formatSocialShareUrl(SocialShareEnum.TELEGRAM, {
      url: inviteUrl,
      text: shareText,
    });
    window.open(url, "_blank", "width=600,height=500");
  };

  const handleShareWhatsApp = () => {
    const url = formatSocialShareUrl(SocialShareEnum.WHATSAPP, {
      url: inviteUrl,
      text: shareText,
    });
    window.open(url, "_blank", "width=600,height=500");
  };

  const isNativeShareSupported =
    typeof navigator !== "undefined" && Boolean(navigator.share);

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <DialogContent className="sm:w-[440px] sm:max-w-[440px] select-none">
        <DialogHeader>
          <DialogTitle>
            {tNav("inviteFriendTitle", {
              defaultMessage: "Mời bạn bè vào phòng",
            })}
          </DialogTitle>
        </DialogHeader>

        <div className="flex flex-col items-center gap-5 pt-3">
          {transportKind === TransportKind.LOCAL && (
            <p className="w-full rounded-xl bg-muted/60 px-3.5 py-2.5 text-center text-xs font-medium text-muted-foreground">
              {tNav("localInviteNotice")}
            </p>
          )}
          {/* QR Code Container with Shared Tactile Card Frame and Center Brand Icon */}
          <div className="flex flex-col items-center gap-2.5">
            <Card
              variant="solid"
              className="p-4 bg-white dark:bg-white rounded-3xl flex items-center justify-center border border-neutral-200"
            >
              <QRCodeSVG
                value={inviteUrl}
                size={196}
                level="H"
                fgColor="#0f172a"
                bgColor="#ffffff"
                marginSize={1}
                imageSettings={{
                  src: "/logo.svg",
                  x: undefined,
                  y: undefined,
                  height: 38,
                  width: 38,
                  excavate: true,
                  opacity: 1,
                }}
                className="rounded-xl"
              />
            </Card>
            <span className="text-[12px] text-muted-foreground font-semibold text-center tracking-wide">
              {tNav("scanQrPrompt")}
            </span>
          </div>

          {/* Room Link Input with Copy Action */}
          <div className="w-full">
            <Input
              type="text"
              readOnly
              value={inviteUrl}
              className="text-xs font-mono text-muted-foreground pr-24 truncate focus:truncate-none scrollbar-none"
              title={inviteUrl}
              rightElement={
                <Button
                  variant={copied ? "default" : "secondary"}
                  size="sm"
                  onClick={handleCopyLink}
                  className="h-8 text-xs font-medium gap-1.5 px-3 shrink-0"
                >
                  {copied ? (
                    <>
                      <Icons name="check" size={13} className="text-white" />
                      <span>{tCommon("copied")}</span>
                    </>
                  ) : (
                    <>
                      <Icons name="copy" size={13} />
                      <span>{tCommon("copy")}</span>
                    </>
                  )}
                </Button>
              }
            />
          </div>

          {/* Social Quick Share Actions */}
          <div className="w-full flex flex-col gap-2.5 pt-1">
            <div className="flex items-center gap-2">
              <div className="h-px bg-border/40 flex-1" />
              <span className="text-[11px] font-semibold tracking-wider uppercase text-muted-foreground">
                {tNav("quickShareVia")}
              </span>
              <div className="h-px bg-border/40 flex-1" />
            </div>

            <div className="grid grid-cols-4 gap-2.5">
              {/* Native System Share */}
              <Button
                variant="subtle"
                onClick={handleNativeShare}
                className="flex-col h-auto py-2.5 px-1.5 gap-1.5 font-normal rounded-2xl"
                title={tCommon("systemShare")}
              >
                <div className="w-10 h-10 rounded-xl bg-blue-500 text-white flex items-center justify-center shrink-0 shadow-xs hover:scale-105 transition-transform">
                  <Icons
                    name={isNativeShareSupported ? "share" : "copy"}
                    size={18}
                  />
                </div>
                <span className="text-[11px] font-medium text-foreground">
                  {isNativeShareSupported ? tCommon("share") : tCommon("copy")}
                </span>
              </Button>

              {/* Messenger */}
              <Button
                variant="subtle"
                onClick={handleShareMessenger}
                className="flex-col h-auto py-2.5 px-1.5 gap-1.5 font-normal rounded-2xl"
                title="Facebook Messenger"
              >
                <div className="w-10 h-10 rounded-xl bg-[#0084FF] text-white flex items-center justify-center shrink-0 shadow-xs hover:scale-105 transition-transform">
                  <Icons name="messenger" size={19} />
                </div>
                <span className="text-[11px] font-medium text-foreground">
                  Messenger
                </span>
              </Button>

              {/* Telegram */}
              <Button
                variant="subtle"
                onClick={handleShareTelegram}
                className="flex-col h-auto py-2.5 px-1.5 gap-1.5 font-normal rounded-2xl"
                title="Telegram"
              >
                <div className="w-10 h-10 rounded-xl bg-[#24A1DE] text-white flex items-center justify-center shrink-0 shadow-xs hover:scale-105 transition-transform">
                  <Icons name="telegram" size={19} />
                </div>
                <span className="text-[11px] font-medium text-foreground">
                  Telegram
                </span>
              </Button>

              {/* WhatsApp */}
              <Button
                variant="subtle"
                onClick={handleShareWhatsApp}
                className="flex-col h-auto py-2.5 px-1.5 gap-1.5 font-normal rounded-2xl"
                title="WhatsApp"
              >
                <div className="w-10 h-10 rounded-xl bg-[#25D366] text-white flex items-center justify-center shrink-0 shadow-xs hover:scale-105 transition-transform">
                  <Icons name="whatsapp" size={19} />
                </div>
                <span className="text-[11px] font-medium text-foreground">
                  WhatsApp
                </span>
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
