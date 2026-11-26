"use client";

import { useTranslations } from "next-intl";
import { BidaBallItem } from "@/features/bida/components/bida-ball-item";

export function BidaRulesContent() {
  const tRules = useTranslations("rules");

  return (
    <>
      {/* Ball Groups Visual */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("bidaBallGroups")}
        </div>
        <div className="space-y-2">
          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-background/60">
            <div className="flex items-center gap-1 shrink-0">
              <BidaBallItem id={1} size="sm" />
              <BidaBallItem id={3} size="sm" />
              <BidaBallItem id={7} size="sm" />
            </div>
            <div className="text-[11px]">
              <strong className="text-foreground block">
                {tRules("bidaSolids")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("bidaSolidsDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-background/60">
            <div className="flex items-center gap-1 shrink-0">
              <BidaBallItem id={9} size="sm" />
              <BidaBallItem id={11} size="sm" />
              <BidaBallItem id={15} size="sm" />
            </div>
            <div className="text-[11px]">
              <strong className="text-foreground block">
                {tRules("bidaStripes")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("bidaStripesDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 p-2.5 rounded-xl bg-background/60">
            <BidaBallItem id={8} size="sm" className="shrink-0" />
            <div className="text-[11px]">
              <strong className="text-foreground block">
                {tRules("bidaEightBall")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("bidaEightBallDesc")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Foul and 8-Ball Rules */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("bidaWinLoss")}
        </div>
        <ul className="space-y-1.5 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">{tRules("bidaScratch")}</strong>{" "}
            {tRules("bidaScratchDesc")}
          </li>
          <li>
            <strong className="text-rose-500">
              {tRules("bidaPremature8")}
            </strong>{" "}
            {tRules("bidaPremature8Desc")}
          </li>
          <li>
            <strong className="text-rose-500">{tRules("bidaScratch8")}</strong>{" "}
            {tRules("bidaScratch8Desc")}
          </li>
          <li>
            <strong className="text-emerald-500">
              {tRules("bidaVictory")}
            </strong>{" "}
            {tRules("bidaVictoryDesc")}
          </li>
        </ul>
      </div>
    </>
  );
}
