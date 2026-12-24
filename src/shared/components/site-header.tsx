"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { useClickAway } from "@uidotdev/usehooks";
import { Icons } from "@/shared/icons";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";
import { RouteEnum } from "@/shared/constants/routes";
import {
  useSyncLocale,
  useSyncTheme,
} from "@/shared/components/providers/updater/hooks";
import { UserProfileMenu } from "@/features/lobby/components/user-profile-menu";
import { HeaderSearchButton } from "@/shared/components/header-search-button";
import { SUPPORTED_LANGUAGES } from "@/features/lobby/constants/lobby-config";

export function SiteHeader() {
  const tLobby = useTranslations("lobby");

  const { currentLocale, changeLocale } = useSyncLocale();
  const currentLang =
    SUPPORTED_LANGUAGES.find((item) => item.code === currentLocale) ||
    SUPPORTED_LANGUAGES[1];
  const { theme, toggleTheme } = useSyncTheme();

  const [isLangOpen, setIsLangOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const langDropdownRef = useClickAway<HTMLDivElement>(() => {
    setIsLangOpen(false);
  });

  useEffect(() => {
    const onScroll = () => setIsScrolled(window.scrollY > 0);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={cn(
        "w-full sticky top-0 z-30 px-3 sm:px-6 py-2.5 sm:py-3.5 transition-colors duration-200",
        isScrolled ? "bg-background/70 backdrop-blur-md" : "bg-transparent",
      )}
    >
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-2">
        <Link
          href={RouteEnum.HOME}
          className="flex items-center gap-2 sm:gap-3 min-w-0 pointer-coarse:min-h-11 hover:opacity-80 transition-opacity"
        >
          <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg overflow-hidden flex items-center justify-center shrink-0">
            <Icons name="logo" size={28} className="sm:hidden" />
            <Icons name="logo" size={32} className="hidden sm:block" />
          </div>
          <div className="flex items-baseline gap-1.5 sm:gap-2 truncate">
            <span className="text-sm sm:text-base font-bold tracking-tight text-foreground uppercase truncate">
              EzGame
            </span>
            <span className="text-[11px] sm:text-xs text-text-secondary hidden md:inline font-medium truncate">
              {tLobby("tagline")}
            </span>
          </div>
        </Link>

        {/* Right Actions: Language Dropdown, Theme Toggle & User Profile */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <HeaderSearchButton />

          {/* Language Select Dropdown (desktop only: on mobile it lives
              inside the profile menu) */}
          <div className="relative hidden sm:block" ref={langDropdownRef}>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsLangOpen((prev) => !prev)}
              className="gap-1 sm:gap-1.5 h-8 px-2 sm:px-3"
              aria-expanded={isLangOpen}
            >
              <span className="rounded-xs overflow-hidden flex items-center justify-center">
                <Icons name={currentLang.flagIcon} size={16} />
              </span>
              <Icons
                name="chevron-down"
                size={12}
                className={`text-muted-foreground transition-transform duration-200 ${
                  isLangOpen ? "rotate-180" : "rotate-0"
                }`}
              />
            </Button>

            {/* Language Menu */}
            <div
              className={`absolute right-0 mt-2 w-44 p-1.5 rounded-2xl bg-popover border-none text-popover-foreground shadow-none z-50 flex flex-col gap-1 transform origin-top-right transition-all duration-150 ease-out ${
                isLangOpen
                  ? "opacity-100 scale-100 pointer-events-auto"
                  : "opacity-0 scale-95 pointer-events-none"
              }`}
            >
              <div className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-text-secondary">
                Language
              </div>

              {SUPPORTED_LANGUAGES.map((item) => {
                const isSelected = currentLocale === item.code;
                return (
                  <Button
                    key={item.code}
                    type="button"
                    variant={isSelected ? "secondary" : "ghost"}
                    size="sm"
                    onClick={() => {
                      changeLocale(item.code);
                      setIsLangOpen(false);
                    }}
                    className={`group w-full justify-start px-2.5 text-xs rounded-xl ${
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
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Theme Toggle Button (desktop only: on mobile it lives
              inside the profile menu) */}
          <Button
            variant="secondary"
            size="icon-sm"
            className="hidden sm:inline-flex"
            onClick={(e) => toggleTheme(e)}
            aria-label="Toggle Theme"
            title={
              theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"
            }
          >
            {theme === "dark" ? (
              <Icons name="sun" size={15} className="text-foreground" />
            ) : (
              <Icons name="moon" size={15} className="text-foreground" />
            )}
          </Button>

          {/* User Profile Avatar Dropdown */}
          <UserProfileMenu />
        </div>
      </div>
    </header>
  );
}
