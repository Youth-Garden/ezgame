"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { useClickAway } from "@uidotdev/usehooks";
import { Icons } from "@/shared/icons";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Avatar } from "@/shared/components/ui/avatar";
import { Separator } from "@/shared/components/ui/separator";
import { Switch } from "@/shared/components/ui/switch";
import { usePlayerProfile } from "@/shared/hooks/use-player-profile";
import {
  useSyncLocale,
  useSyncTheme,
} from "@/shared/components/providers/updater/hooks";
import { usePortal } from "@/shared/components/portal";
import { ProfileDialog } from "./profile-dialog";
import { SUPPORTED_LANGUAGES } from "../constants/lobby-config";
import {
  PwaInstallDialog,
  type PwaInstallDialogData,
} from "@/shared/components/pwa-install-dialog";
import { usePwaInstall } from "@/shared/hooks/use-pwa-install";
import { dialogRouteDispatcher } from "@/shared/lib/dialog-route-dispatcher";
import { DialogRouteType } from "@/shared/types/dialog-route.types";

export function UserProfileMenu() {
  const t = useTranslations("profile");
  const { profile } = usePlayerProfile();
  const { currentLocale, changeLocale } = useSyncLocale();
  const { theme, setTheme } = useSyncTheme();
  const currentLang =
    SUPPORTED_LANGUAGES.find((item) => item.code === currentLocale) ||
    SUPPORTED_LANGUAGES[1];
  const {
    isInstalled,
    isIos,
    isSafari,
    isAndroid,
    recommendedPlatform,
    promptInstall,
  } = usePwaInstall();
  const [isOpen, setIsOpen] = useState(false);
  const [isLangOpen, setIsLangOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const menuRef = useClickAway<HTMLDivElement>(() => {
    setIsOpen(false);
  });

  const [presentProfileModal] = usePortal<void>(ProfileDialog, {
    onDismiss: () => dialogRouteDispatcher.clearUrl(),
  });
  const [presentPwaGuideModal] =
    usePortal<PwaInstallDialogData>(PwaInstallDialog);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Collapse the language list whenever the profile menu closes, so it
  // always starts collapsed the next time the menu opens.
  useEffect(() => {
    if (!isOpen) setIsLangOpen(false);
  }, [isOpen]);

  const handleOpenEdit = () => {
    setIsOpen(false);
    dialogRouteDispatcher.pushUrl({
      dialogType: DialogRouteType.PROFILE,
    });
    presentProfileModal();
  };

  const handleInstallClick = async () => {
    setIsOpen(false);
    const outcome = await promptInstall();
    if (outcome === "manual") {
      presentPwaGuideModal({ isIos, isSafari, isAndroid, recommendedPlatform });
    }
  };

  const displayName = mounted ? profile.name : "Player";
  const displayAvatar = mounted ? profile.avatarUrl : "";
  const displayId = mounted ? profile.id : "guest_player";
  const displayIsGuest = mounted ? profile.isGuest : true;

  return (
    <div className="relative" ref={menuRef}>
      {/* Trigger Button */}
      <Button
        variant="secondary"
        size="sm"
        onClick={() => setIsOpen((prev) => !prev)}
        className="gap-1.5 h-8 pl-1.5 pr-2.5 overflow-hidden"
        aria-expanded={isOpen}
        aria-label="User Profile Menu"
      >
        <Avatar
          size="sm"
          src={displayAvatar}
          fallback={<Icons name="user" size={12} className="text-foreground" />}
          className="!w-5 !h-5 rounded-full overflow-hidden shrink-0"
        />
        <span className="hidden md:inline text-xs font-semibold text-foreground truncate max-w-[85px] lg:max-w-[110px]">
          {displayName}
        </span>
        <Icons
          name="chevron-down"
          size={12}
          className={`text-muted-foreground transition-transform duration-200 ${
            isOpen ? "rotate-180" : "rotate-0"
          }`}
        />
      </Button>

      {/* Profile Dropdown Menu: Không shadow, không border */}
      <div
        className={`absolute right-0 mt-2 w-52 p-1.5 rounded-2xl bg-popover border-none text-popover-foreground shadow-none z-50 flex flex-col gap-1 transform origin-top-right transition-all duration-150 ease-out ${
          isOpen
            ? "opacity-100 scale-100 pointer-events-auto"
            : "opacity-0 scale-95 pointer-events-none"
        }`}
      >
        {/* Header Profile Identity */}
        <div className="p-2 rounded-xl bg-muted/60 flex items-center gap-2.5">
          <Avatar
            size="sm"
            src={displayAvatar}
            fallback={
              <Icons name="user" size={14} className="text-foreground" />
            }
            className="w-8 h-8 rounded-full bg-background"
          />
          <div className="flex flex-col min-w-0 flex-1">
            <div className="flex items-center justify-between gap-1">
              <span className="text-xs font-bold text-foreground truncate">
                {displayName}
              </span>
              <Badge
                variant="subtle"
                size="sm"
                className="text-[9px] px-1.5 py-0 h-4"
              >
                {displayIsGuest ? t("guest") : "PRO"}
              </Badge>
            </div>
            <span className="text-[10px] text-muted-foreground font-mono truncate">
              {displayId}
            </span>
          </div>
        </div>

        {/* Menu Options */}
        <div className="pt-0.5 flex flex-col gap-0.5">
          <button
            type="button"
            onClick={handleOpenEdit}
            className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-left rounded-xl text-foreground hover:bg-muted/60 transition-colors cursor-pointer select-none"
          >
            <Icons name="edit" size={14} className="text-muted-foreground" />
            <span className="font-medium">{t("editProfile")}</span>
          </button>
          {!isInstalled && (
            <button
              type="button"
              onClick={handleInstallClick}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-left rounded-xl text-foreground hover:bg-muted/60 transition-colors cursor-pointer select-none"
            >
              <Icons
                name="download"
                size={14}
                className="text-muted-foreground"
              />
              <span className="font-medium">{t("installApp")}</span>
            </button>
          )}
        </div>

        {/* Mobile-only settings: language + theme live here on small
            screens, since the header hides those controls below sm. */}
        <div className="sm:hidden flex flex-col gap-1">
          <Separator className="my-1" />
          <div className="px-2.5 pt-1 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
            {t("language")}
          </div>
          {/* Language list opens as a floating overlay on top of the
              profile menu, instead of stretching the menu taller. */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsLangOpen((prev) => !prev)}
              aria-expanded={isLangOpen}
              className="w-full flex items-center justify-between px-2.5 py-2 text-xs text-left rounded-xl text-foreground hover:bg-muted/60 transition-colors cursor-pointer select-none"
            >
              <span className="flex items-center gap-2.5">
                <span className="rounded-xs overflow-hidden flex items-center justify-center">
                  <Icons name={currentLang.flagIcon} size={16} />
                </span>
                <span className="text-[12px] font-medium">
                  {currentLang.label}
                </span>
              </span>
              <Icons
                name="chevron-down"
                size={12}
                className={`text-muted-foreground transition-transform duration-200 ${
                  isLangOpen ? "rotate-180" : "rotate-0"
                }`}
              />
            </button>
            <div
              className={`absolute inset-x-0 top-full mt-1 z-20 flex flex-col gap-0.5 rounded-xl border border-border bg-popover p-1 shadow-lg transition-all duration-150 ease-out origin-top ${
                isLangOpen
                  ? "max-h-44 overflow-y-auto opacity-100 scale-100"
                  : "max-h-0 overflow-hidden opacity-0 pointer-events-none scale-95"
              }`}
            >
              {SUPPORTED_LANGUAGES.map((item) => {
                const isSelected = currentLocale === item.code;
                return (
                  <button
                    key={item.code}
                    type="button"
                    onClick={() => {
                      changeLocale(item.code);
                      setIsOpen(false);
                    }}
                    className={`w-full flex items-center px-2.5 py-2 text-xs text-left transition-all cursor-pointer rounded-xl select-none ${
                      isSelected
                        ? "bg-secondary text-foreground font-bold"
                        : "text-text-secondary hover:bg-secondary/60 hover:text-foreground"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <span className="rounded-xs overflow-hidden flex items-center justify-center">
                        <Icons name={item.flagIcon} size={16} />
                      </span>
                      <span className="text-[12px]">{item.label}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
          <Separator className="my-1" />
          <div className="flex items-center justify-between gap-2 px-2.5 py-2">
            <span className="flex items-center gap-2.5 text-xs font-medium text-foreground">
              <Icons
                name={theme === "dark" ? "sun" : "moon"}
                size={14}
                className="text-muted-foreground"
              />
              {t("darkMode")}
            </span>
            <Switch
              size="sm"
              checked={theme === "dark"}
              onCheckedChange={(checked) =>
                setTheme(checked ? "dark" : "light")
              }
            />
          </div>
        </div>
      </div>
    </div>
  );
}
