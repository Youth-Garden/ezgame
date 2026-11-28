"use client";

import { useTranslations } from "next-intl";

export function VocabBlitzRulesContent() {
  const tRules = useTranslations("rules");

  return (
    <>
      {/* Visual Format */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("vocabBlitzVisualTitle")}
        </div>
        <div className="p-3 rounded-xl bg-background/60 flex items-center justify-between text-xs font-bold">
          <div className="flex min-w-0 items-center gap-2">
            <span className="w-6 h-6 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-[11px]">
              8
            </span>
            <span className="min-w-0 text-foreground">
              Vòng Đấu Trắc Nghiệm
            </span>
          </div>
          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap font-mono text-amber-500">
            <span>⚡ 10 Giây / Câu</span>
          </div>
        </div>
      </div>

      {/* Rules List */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("vocabBlitzRulesTitle")}
        </div>
        <ul className="space-y-2 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">
              {tRules("vocabBlitzRule1")}
            </strong>{" "}
            {tRules("vocabBlitzRule1Desc")}
          </li>
          <li>
            <strong className="text-amber-500">
              {tRules("vocabBlitzRule2")}
            </strong>{" "}
            {tRules("vocabBlitzRule2Desc")}
          </li>
          <li>
            <strong className="text-emerald-500">
              {tRules("vocabBlitzRule3")}
            </strong>{" "}
            {tRules("vocabBlitzRule3Desc")}
          </li>
        </ul>
      </div>
    </>
  );
}
