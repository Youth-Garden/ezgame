"use client";

import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import { Avatar } from "@/shared/components/ui/avatar";
import { cn } from "@/shared/lib/utils";
import {
  ChevronDown,
  ChevronUp,
  Lock,
  MessageCircle,
  Send,
} from "lucide-react";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { WerewolfPhase } from "../types";
import {
  isChatOpenPhase,
  MAX_CHAT_LENGTH,
  type WerewolfChatMessage,
} from "../utils/werewolf-chat";

interface WerewolfChatProps {
  messages: WerewolfChatMessage[];
  clientId: string;
  /** Room roster, used for sender avatars. */
  players: Array<{ id: string; avatarUrl: string }>;
  phase: WerewolfPhase | null;
  isAlive: boolean;
  isSpectator: boolean;
  canSend: boolean;
  onSend: (text: string) => void;
}

/** Stable per-sender name color so players are easy to tell apart. */
const SENDER_COLORS = [
  "text-rose-500",
  "text-amber-500",
  "text-emerald-500",
  "text-sky-500",
  "text-violet-500",
  "text-pink-500",
  "text-teal-500",
  "text-orange-500",
];

const senderColor = (senderId: string): string => {
  let hash = 0;
  for (let i = 0; i < senderId.length; i++) {
    hash = (hash * 31 + senderId.charCodeAt(i)) | 0;
  }
  return SENDER_COLORS[Math.abs(hash) % SENDER_COLORS.length];
};

/** Messages from the same sender within this window render as one group. */
const GROUP_WINDOW_MS = 120_000;

export const WerewolfChat: React.FC<WerewolfChatProps> = ({
  messages,
  clientId,
  players,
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
  const stickRef = useRef(true);

  useEffect(() => {
    if (open) {
      seenRef.current = messages.length;
      setUnread(0);
    } else {
      setUnread(Math.max(0, messages.length - seenRef.current));
    }
  }, [messages, open]);

  // Auto-scroll only while the reader is already at the bottom (or sent
  // the newest message themselves) so reading history is never yanked.
  useEffect(() => {
    const list = listRef.current;
    if (!open || !list) return;
    const lastMessage = messages[messages.length - 1];
    if (stickRef.current || lastMessage?.senderId === clientId) {
      list.scrollTop = list.scrollHeight;
    }
  }, [messages, open, clientId]);

  const handleListScroll = () => {
    const list = listRef.current;
    if (!list) return;
    stickRef.current =
      list.scrollHeight - list.scrollTop - list.clientHeight < 80;
  };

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

  const avatarOf = (senderId: string): string | undefined =>
    players.find((player) => player.id === senderId)?.avatarUrl;

  const formatTime = (timestamp: number): string =>
    new Date(timestamp).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });

  return (
    <div className="w-full rounded-b-2xl bg-card p-3 sm:p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-primary/10">
            <MessageCircle className="h-4 w-4 text-primary" />
          </span>
          <span className="text-sm font-semibold text-foreground">
            {t("chat.title")}
          </span>
          {!open && unread > 0 && (
            <span className="rounded-full bg-primary px-2 py-0.5 text-[11px] font-semibold text-primary-foreground">
              {unread}
            </span>
          )}
        </span>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={t("chat.title")}
        >
          {open ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </Button>
      </div>
      {open && (
        <>
          <div
            ref={listRef}
            onScroll={handleListScroll}
            className="mt-2 max-h-64 overflow-y-auto rounded-2xl bg-muted/40 p-3"
          >
            {messages.length === 0 ? (
              <div className="flex flex-col items-center gap-1.5 py-4 text-center">
                <MessageCircle className="h-5 w-5 text-muted-foreground/60" />
                <p className="text-xs text-muted-foreground">
                  {t("chat.empty")}
                </p>
              </div>
            ) : (
              <ul className="flex flex-col">
                {messages.map((message, index) => {
                  const previous = messages[index - 1];
                  const isGrouped =
                    previous !== undefined &&
                    previous.senderId === message.senderId &&
                    message.timestamp - previous.timestamp < GROUP_WINDOW_MS;
                  return (
                    <li
                      key={message.id}
                      className={cn(
                        "flex items-start gap-2",
                        isGrouped ? "mt-1" : "mt-3",
                      )}
                    >
                      {isGrouped ? (
                        <span className="w-7 shrink-0 sm:w-8" />
                      ) : (
                        <Avatar
                          size="sm"
                          src={avatarOf(message.senderId)}
                          alt={message.senderName}
                          fallback={message.senderName
                            .slice(0, 1)
                            .toUpperCase()}
                          className="shrink-0"
                        />
                      )}
                      <div className="min-w-0">
                        {!isGrouped && (
                          <p className="flex items-baseline gap-1.5 text-[11px]">
                            <span
                              className={cn(
                                "font-semibold",
                                senderColor(message.senderId),
                              )}
                            >
                              {message.senderName}
                            </span>
                            <span className="text-muted-foreground">
                              {formatTime(message.timestamp)}
                            </span>
                          </p>
                        )}
                        <p className="text-sm leading-snug break-words text-foreground">
                          {message.text}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
          {lockedNote ? (
            <p className="mx-auto mt-2 flex w-fit items-center gap-1.5 rounded-full bg-muted px-3 py-1 text-[11px] text-muted-foreground">
              <Lock className="h-3 w-3 shrink-0" />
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
                maxLength={MAX_CHAT_LENGTH}
                className="flex-1 rounded-full"
              />
              {draft.length >= MAX_CHAT_LENGTH - 50 && (
                <span className="shrink-0 text-[11px] text-muted-foreground">
                  {draft.length}/{MAX_CHAT_LENGTH}
                </span>
              )}
              <Button
                size="icon"
                onClick={handleSend}
                disabled={!canSend}
                aria-label={t("chat.send")}
                className="shrink-0 rounded-full"
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
};
