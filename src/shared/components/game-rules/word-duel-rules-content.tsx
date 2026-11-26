"use client";

import { useTranslations } from "next-intl";

export function WordDuelRulesContent() {
  const tRules = useTranslations("rules");

  return (
    <>
      {/* Visual Word Chain Flow Chart */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("wordDuelVisualTitle")}
        </div>

        <div className="p-3 rounded-xl bg-background/60 space-y-2">
          <span className="text-[10px] font-bold tracking-wider text-muted-foreground uppercase">
            {tRules("wordDuelVisualExample")}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary text-foreground text-xs font-bold font-mono">
              <span>{tRules("wordDuelStep1Word")}</span>
              <span className="text-primary font-black">T</span>
            </div>
            <span className="text-primary font-bold text-sm">→</span>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary text-primary-foreground text-xs font-bold font-mono">
              <span className="underline decoration-2">T</span>
              <span>IGE</span>
              <span className="text-amber-300 font-black">R</span>
            </div>
            <span className="text-primary font-bold text-sm">→</span>
            <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary text-foreground text-xs font-bold font-mono">
              <span className="text-amber-400 font-black underline decoration-2">
                R
              </span>
              <span>OCKET</span>
            </div>
          </div>
          <p className="text-[11px] text-muted-foreground leading-snug pt-1">
            {tRules("wordDuelRule2Desc")}
          </p>
        </div>
      </div>

      {/* Detailed Rules List */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("wordDuelRulesTitle")}
        </div>
        <ul className="space-y-2 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">
              {tRules("wordDuelRule1")}
            </strong>{" "}
            {tRules("wordDuelRule1Desc")}
          </li>
          <li>
            <strong className="text-primary">{tRules("wordDuelRule2")}</strong>{" "}
            {tRules("wordDuelRule2Desc")}
          </li>
          <li>
            <strong className="text-rose-500">{tRules("wordDuelRule3")}</strong>{" "}
            {tRules("wordDuelRule3Desc")}
          </li>
          <li>
            <strong className="text-amber-500">
              {tRules("wordDuelRule4")}
            </strong>{" "}
            {tRules("wordDuelRule4Desc")}
          </li>
          <li>
            <strong className="text-emerald-500">
              {tRules("wordDuelRule5")}
            </strong>{" "}
            {tRules("wordDuelRule5Desc")}
          </li>
        </ul>
      </div>
    </>
  );
}
