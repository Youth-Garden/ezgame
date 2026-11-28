"use client";

import { useTranslations } from "next-intl";
import { CaroPieceMark } from "@/features/caro/components/caro-piece-mark";
import { CaroPlayer } from "@/features/caro/types";

export function CaroRulesContent() {
  const tRules = useTranslations("rules");

  return (
    <>
      {/* Visual Piece Card with authentic wood board cell styling */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("caroSymbols")}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-background/60">
            <div
              className="w-10 h-10 rounded-none border border-[#A67848]/60 flex items-center justify-center shrink-0 shadow-xs"
              style={{
                backgroundImage: "url('/textures/wood-birch.png')",
                backgroundSize: "cover",
              }}
            >
              <CaroPieceMark value={CaroPlayer.X} size="md" />
            </div>
            <div>
              <strong className="text-xs text-foreground block">
                {tRules("caroPlayerX")}
              </strong>
              <span className="text-[11px] text-muted-foreground">
                {tRules("caroPlayerXDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 p-3 rounded-xl bg-background/60">
            <div
              className="w-10 h-10 rounded-none border border-[#A67848]/60 flex items-center justify-center shrink-0 shadow-xs"
              style={{
                backgroundImage: "url('/textures/wood-birch.png')",
                backgroundSize: "cover",
              }}
            >
              <CaroPieceMark value={CaroPlayer.O} size="md" />
            </div>
            <div>
              <strong className="text-xs text-foreground block">
                {tRules("caroPlayerO")}
              </strong>
              <span className="text-[11px] text-muted-foreground">
                {tRules("caroPlayerODesc")}
              </span>
            </div>
          </div>
        </div>

        {/* Tactile Mini Board Showcase with Winning 5-in-a-row */}
        <div className="p-3.5 rounded-xl bg-background/60 flex flex-col items-center gap-2">
          <div className="w-full flex items-center justify-between text-[11px] font-bold text-muted-foreground uppercase tracking-wide">
            <span className="min-w-0">{tRules("caroWinningShowcase")}</span>
            <span className="shrink-0 whitespace-nowrap text-emerald-500 font-black">
              {tRules("caroWinnerLabel")}
            </span>
          </div>
          <div
            className="p-1 rounded-2xl border-4 border-[#C89B6D] shadow-sm flex items-center justify-center overflow-hidden"
            style={{
              backgroundImage: "url('/textures/wood-birch.png')",
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          >
            <div className="flex items-center border-l border-t border-[#A67848]/50 overflow-hidden">
              {[0, 1, 2, 3, 4].map((index) => (
                <div
                  key={`win-x-${index}`}
                  className="w-8 h-8 sm:w-9 sm:h-9 border-r border-b border-[#A67848]/50 bg-emerald-500/20 flex items-center justify-center rounded-none"
                >
                  <CaroPieceMark value={CaroPlayer.X} size="sm" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Rules Card */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("caroWinRules")}
        </div>
        <ul className="space-y-1.5 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">
              {tRules("caroFiveInRow")}
            </strong>{" "}
            {tRules("caroFiveInRowDesc")}
          </li>
          <li>
            <strong className="text-foreground">
              {tRules("caroBlockBothEnds")}
            </strong>{" "}
            {tRules("caroBlockBothEndsDesc")}
          </li>
          <li>
            <strong className="text-foreground">{tRules("caroDraw")}</strong>{" "}
            {tRules("caroDrawDesc")}
          </li>
        </ul>
      </div>
    </>
  );
}
