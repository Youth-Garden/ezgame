"use client";

import { useRef, useEffect } from "react";
import { useTranslations } from "next-intl";
import { WordChainEntry } from "../types";
import { PlayerRole } from "@/shared/types/room";

interface WordChainTimelineProps {
  chainHistory: WordChainEntry[];
  currentWord: string;
  targetLetter: string;
  myRole: PlayerRole;
}

export function WordChainTimeline({
  chainHistory,
  currentWord,
  targetLetter,
  myRole,
}: WordChainTimelineProps) {
  const t = useTranslations("game");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chainHistory, currentWord]);

  return (
    <div className="w-full flex-1 flex flex-col items-center justify-between p-4 bg-card rounded-2xl select-none min-h-[300px] max-h-[460px] overflow-hidden">
      {/* Current Target Focus Showcase */}
      <div className="w-full flex flex-col items-center justify-center py-3 border-b border-border/40">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
          {t("nextWordMustStartWith")}
        </span>
        <div className="flex items-center gap-2 mt-2">
          <div className="w-12 h-12 rounded-xl bg-primary text-primary-foreground flex items-center justify-center text-2xl font-bold uppercase">
            {targetLetter}
          </div>
        </div>
      </div>

      {/* Word History Bubble Stream */}
      <div
        ref={scrollRef}
        className="w-full flex-1 overflow-y-auto space-y-2.5 py-4 px-2 scrollbar-thin scrollbar-thumb-muted-foreground/20"
      >
        {chainHistory.map((item) => {
          const isMine = item.player === myRole;
          return (
            <div
              key={item.id}
              className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[80%] px-4 py-2 rounded-2xl flex items-center gap-2 text-sm font-semibold tracking-wide ${
                  isMine
                    ? "bg-primary text-primary-foreground rounded-br-xs"
                    : "bg-secondary text-foreground rounded-bl-xs"
                }`}
              >
                <span className="uppercase">{item.word}</span>
                <span className="text-[10px] opacity-80 font-mono">
                  +{item.scoreGained}
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
