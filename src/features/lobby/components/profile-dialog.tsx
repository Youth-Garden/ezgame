"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Card } from "@/shared/components/ui/card";
import { Badge } from "@/shared/components/ui/badge";
import { Icons } from "@/shared/icons";
import { Avatar } from "@/shared/components/ui/avatar";
import { usePlayerProfile } from "@/shared/hooks/use-player-profile";
import { useAutoFocus } from "@/shared/hooks/use-auto-focus";
import {
  AvatarStyles,
  type AvatarStyle,
  generateRandomName,
  generateRandomSeed,
  getAvatarUrl,
} from "@/shared/lib/avatar";
import type { PortalProps } from "@/shared/types/portal.types";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

export function ProfileDialog({ isOpen, onDismiss }: PortalProps<void>) {
  const t = useTranslations("profile");
  const { profile, updateProfile } = usePlayerProfile();

  const [name, setDraftName] = useState(profile.name);
  const [style, setDraftStyle] = useState<AvatarStyle>(profile.avatarStyle);
  const [seed, setDraftSeed] = useState(profile.avatarSeed);
  const nameInputRef = useAutoFocus<HTMLInputElement>(Boolean(isOpen), {
    delayMs: 50,
    selectText: true,
  });

  const previewAvatarUrl = getAvatarUrl(style, seed);

  const handleRandomizeName = () => {
    setDraftName(generateRandomName());
  };

  const handleRandomizeSeed = () => {
    setDraftSeed(generateRandomSeed());
  };

  const handleSave = () => {
    updateProfile({
      name,
      avatarStyle: style,
      avatarSeed: seed,
    });
    onDismiss?.();
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onDismiss?.()}>
      <DialogContent sheetType="fullScreen" className="sm:max-w-md">
        <DialogHeader className="mb-2 sm:mb-4 text-center items-center">
          <div className="flex items-center gap-2">
            <DialogTitle className="text-base sm:text-xl font-bold text-foreground tracking-tight">
              {t("title")}
            </DialogTitle>
            <Badge
              variant="subtle"
              size="sm"
              className="text-[11px] px-2 py-0.5"
            >
              {profile.isGuest ? t("guest") : "Member"}
            </Badge>
          </div>
          <p className="text-[11px] sm:text-xs text-muted-foreground mt-0.5">
            {profile.isGuest ? t("guestDesc") : ""}
          </p>
        </DialogHeader>

        <div className="flex-1 space-y-2.5 sm:space-y-4 overflow-y-auto px-0.5 py-1">
          {/* Avatar Preview Card */}
          <Card
            variant="subtle"
            className="flex items-center p-2 sm:p-2.5 gap-2.5 rounded-2xl"
          >
            <Avatar
              size="lg"
              src={previewAvatarUrl}
              fallback={name?.[0] || "P"}
              className="w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-background shrink-0"
            />
            <div className="flex flex-col min-w-0 flex-1">
              <span className="text-sm font-bold text-foreground truncate">
                {name || profile.name}
              </span>
              <span className="text-[11px] sm:text-xs text-muted-foreground font-mono mt-0.5 truncate">
                {t("playerId")}: {profile.id}
              </span>
            </div>
          </Card>

          {/* Nickname Input - Nền secondary, bo góc rounded-2xl đồng bộ Card */}
          <Input
            ref={nameInputRef}
            label={t("nickname")}
            value={name}
            onChange={(event) => setDraftName(event.target.value)}
            placeholder={t("nicknamePlaceholder")}
            maxLength={24}
            className="text-xs sm:text-sm"
            rightElement={
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleRandomizeName}
                title={t("randomName")}
                aria-label={t("randomName")}
              >
                <Icons name="dices" size={16} />
              </Button>
            }
          />

          {/* Avatar Style Grid */}
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-foreground tracking-tight select-none">
              {t("avatarStyle")}
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 sm:gap-3">
              {AvatarStyles.map((itemStyle) => {
                const isSelected = style === itemStyle;
                const sampleUrl = getAvatarUrl(itemStyle, seed);
                return (
                  <Card
                    key={itemStyle}
                    variant={isSelected ? "primary" : "subtle"}
                    onClick={() => setDraftStyle(itemStyle)}
                    className="relative flex flex-col items-center justify-center p-1.5 sm:p-2.5 aspect-square rounded-xl sm:rounded-2xl transition-all cursor-pointer select-none"
                  >
                    <Avatar
                      size="lg"
                      src={sampleUrl}
                      fallback={itemStyle[0]}
                      className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-background/80 shadow-xs mb-1 sm:mb-1.5 pointer-events-none shrink-0"
                    />
                    <span className="text-[9px] sm:text-[11px] font-medium leading-tight truncate w-full text-center capitalize pointer-events-none px-1">
                      {itemStyle.replace("-", " ")}
                    </span>
                  </Card>
                );
              })}
            </div>
          </div>

          {/* Avatar Seed Input - Nền secondary, bo góc rounded-2xl đồng bộ Card */}
          <Input
            label={t("avatarSeed")}
            value={seed}
            onChange={(event) => setDraftSeed(event.target.value)}
            placeholder={t("avatarSeedPlaceholder")}
            className="font-mono text-xs sm:text-sm"
            rightElement={
              <Button
                variant="ghost"
                size="icon-sm"
                onClick={handleRandomizeSeed}
                title={t("randomSeed")}
                aria-label={t("randomSeed")}
              >
                <Icons name="refresh" size={15} />
              </Button>
            }
          />
        </div>

        {/* Modal Actions (Fixed at bottom) */}
        <DialogFooter className="mt-4">
          <Button
            variant="default"
            size="default"
            onClick={handleSave}
            className="w-full sm:w-auto px-6 font-medium"
          >
            {t("save")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
