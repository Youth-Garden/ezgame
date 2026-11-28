"use client";

import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { cn } from "@/shared/lib/utils";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { WerewolfPhase } from "../types";
import {
  isChatOpenPhase,
  type WerewolfChatMessage,
} from "../utils/werewolf-chat";

interface WerewolfChatProps {
  messages: WerewolfChatMessage[];
  clientId: string;
  phase: WerewolfPhase | null;
  isAlive: boolean;
  isSpectator: boolean;
  canSend: boolean;
  onSend: (text: string) => void;
}

export const WerewolfChat: React.FC<WerewolfChatProps> = ({
  messages,
  clientId,
  phase,
  isAlive,
  isSpectator,
  canSend,
  onSend,
}) => {
  const t = useTranslations("werewolf");
  const [open, setOpen] = useState(true);
  const [draft, setDraft] = useState("");
  const [unread, setUnread] = useState(0);
  const seenRef = useRef(0);
  const listRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      seenRef.current = messages.length;
      setUnread(0);
    } else {
      setUnread(Math.max(0, messages.length - seenRef.current));
    }
  }, [messages, open]);

  useEffect(() => {
    if (open && listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const lockedNote = isSpectator
    ? t("chat.spectatorNote")
    : !isAlive
      ? t("chat.deadNote")
      : phase !== null && !isChatOpenPhase(phase)
        ? t("chat.nightNote")
        : null;

  const handleSend = () => {
    const text = draft.trim();
    if (!text || !canSend) return;
    onSend(text);
    setDraft("");
  };

  return (
    <div className="mt-3 w-full rounded-2xl bg-card p-3 shadow-sm sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold text-foreground">
          {t("chat.title")}
        </span>
        <span className="flex items-center gap-2">
          {!open && unread > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
              {unread}
            </span>
          )}
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setOpen((prev) => !prev)}
            aria-expanded={open}
          >
            {open ? "−" : "+"}
          </Button>
        </span>
      </div>
      {open && (
        <>
          <div
            ref={listRef}
            className="mt-2 max-h-56 overflow-y-auto rounded-xl bg-muted/40 p-2"
          >
            {messages.length === 0 ? (
              <p className="px-1 py-2 text-xs text-muted-foreground">
                {t("chat.empty")}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {messages.map((message) => {
                  const isOwn = message.senderId === clientId;
                  return (
                    <li
                      key={message.id}
                      className={cn(
                        "max-w-[85%] rounded-xl px-2.5 py-1.5",
                        isOwn
                          ? "self-end bg-primary/15 text-right"
                          : "self-start bg-card",
                      )}
                    >
                      {!isOwn && (
                        <p className="text-[11px] font-semibold text-foreground">
                          {message.senderName}
                        </p>
                      )}
                      <p className="text-sm text-foreground">{message.text}</p>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {lockedNote ? (
            <p className="mt-2 px-1 text-xs text-muted-foreground">
              {lockedNote}
            </p>
          ) : (
            <div className="mt-2 flex items-center gap-2">
              <Input
                inputSize="sm"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") handleSend();
                }}
                placeholder={t("chat.placeholder")}
                aria-label={t("chat.title")}
              />
              <Button size="sm" onClick={handleSend} disabled={!canSend}>
                {t("chat.send")}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
