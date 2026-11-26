"use client";

import { useTranslations } from "next-intl";

export function WordGridRulesContent() {
  const tRules = useTranslations("rules");

  return (
    <>
      {/* Visual Grid Example */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("wordGridVisualTitle")}
        </div>
        <div className="p-3 rounded-xl bg-background/60 flex items-center gap-3">
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-secondary shrink-0">
            <div className="w-6 h-6 rounded bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              C
            </div>
            <div className="w-6 h-6 rounded bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              A
            </div>
            <div className="w-6 h-6 rounded bg-primary text-primary-foreground text-[10px] font-bold flex items-center justify-center">
              T
            </div>
            <div className="w-6 h-6 rounded bg-card text-muted-foreground text-[10px] font-bold flex items-center justify-center">
              E
            </div>
            <div className="w-6 h-6 rounded bg-card text-muted-foreground text-[10px] font-bold flex items-center justify-center">
              R
            </div>
            <div className="w-6 h-6 rounded bg-card text-muted-foreground text-[10px] font-bold flex items-center justify-center">
              O
            </div>
          </div>
          <div className="text-[11px] text-muted-foreground leading-snug">
            <strong className="text-foreground block">Nối 8 hướng tự do</strong>
            <span>
              Chạm và kéo qua các ô chữ kế cận để chiếm đất thành màu của đội
              mình.
            </span>
          </div>
        </div>
      </div>

      {/* Rules List */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("wordGridRulesTitle")}
        </div>
        <ul className="space-y-2 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">
              {tRules("wordGridRule1")}
            </strong>{" "}
            {tRules("wordGridRule1Desc")}
          </li>
          <li>
            <strong className="text-amber-500">
              {tRules("wordGridRule2")}
            </strong>{" "}
            {tRules("wordGridRule2Desc")}
          </li>
          <li>
            <strong className="text-emerald-500">
              {tRules("wordGridRule3")}
            </strong>{" "}
            {tRules("wordGridRule3Desc")}
          </li>
        </ul>
      </div>
    </>
  );
}
