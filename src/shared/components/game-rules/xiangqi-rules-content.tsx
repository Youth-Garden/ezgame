"use client";

import { useTranslations } from "next-intl";
import { XiangqiPieceComponent } from "@/features/xiangqi/components/xiangqi-piece";
import { XiangqiColor, XiangqiPieceType } from "@/features/xiangqi/types";

export function XiangqiRulesContent() {
  const tRules = useTranslations("rules");

  return (
    <>
      {/* Pieces & Movement */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-3">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("xiangqiPiecesTable")}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-background/60">
            <XiangqiPieceComponent
              type={XiangqiPieceType.GENERAL}
              color={XiangqiColor.RED}
              size="sm"
              interactive={false}
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-foreground block">
                {tRules("xiangqiGeneral")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("xiangqiGeneralDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-background/60">
            <XiangqiPieceComponent
              type={XiangqiPieceType.ADVISOR}
              color={XiangqiColor.RED}
              size="sm"
              interactive={false}
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-foreground block">
                {tRules("xiangqiAdvisor")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("xiangqiAdvisorDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-background/60">
            <XiangqiPieceComponent
              type={XiangqiPieceType.ELEPHANT}
              color={XiangqiColor.RED}
              size="sm"
              interactive={false}
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-foreground block">
                {tRules("xiangqiElephant")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("xiangqiElephantDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-background/60">
            <XiangqiPieceComponent
              type={XiangqiPieceType.HORSE}
              color={XiangqiColor.RED}
              size="sm"
              interactive={false}
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-foreground block">
                {tRules("xiangqiHorse")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("xiangqiHorseDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-background/60">
            <XiangqiPieceComponent
              type={XiangqiPieceType.CHARIOT}
              color={XiangqiColor.RED}
              size="sm"
              interactive={false}
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-foreground block">
                {tRules("xiangqiChariot")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("xiangqiChariotDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-background/60">
            <XiangqiPieceComponent
              type={XiangqiPieceType.CANNON}
              color={XiangqiColor.RED}
              size="sm"
              interactive={false}
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-foreground block">
                {tRules("xiangqiCannon")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("xiangqiCannonDesc")}
              </span>
            </div>
          </div>

          <div className="flex items-start gap-2.5 p-2 rounded-xl bg-background/60 col-span-1 sm:col-span-2">
            <XiangqiPieceComponent
              type={XiangqiPieceType.SOLDIER}
              color={XiangqiColor.RED}
              size="sm"
              interactive={false}
            />
            <div className="text-[11px] leading-snug">
              <strong className="text-foreground block">
                {tRules("xiangqiSoldier")}
              </strong>
              <span className="text-muted-foreground">
                {tRules("xiangqiSoldierDesc")}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Special Rules Card */}
      <div className="p-4 rounded-2xl bg-muted/50 space-y-2.5">
        <div className="font-black text-xs sm:text-sm text-foreground">
          {tRules("xiangqiWinLoss")}
        </div>
        <ul className="space-y-1.5 pl-4 list-disc text-xs text-muted-foreground leading-relaxed">
          <li>
            <strong className="text-foreground">
              {tRules("xiangqiCheckmateTitle")}
            </strong>{" "}
            {tRules("xiangqiCheckmateDesc")}
          </li>
          <li>
            <strong className="text-foreground">
              {tRules("xiangqiStalemateTitle")}
            </strong>{" "}
            {tRules("xiangqiStalemateDesc")}
          </li>
          <li>
            <strong className="text-foreground">
              {tRules("xiangqiFlyingTitle")}
            </strong>{" "}
            {tRules("xiangqiFlyingDesc")}
          </li>
        </ul>
      </div>
    </>
  );
}
