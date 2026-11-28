import { WerewolfPhase } from "../types";

export interface WerewolfChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  text: string;
  timestamp: number;
}

export const MAX_CHAT_MESSAGES = 50;
export const MAX_CHAT_LENGTH = 200;

/** Day phases (+ game over, roles already revealed) where discussion is open. */
export function isChatOpenPhase(phase: WerewolfPhase): boolean {
  return (
    phase === WerewolfPhase.DAY_DAWN ||
    phase === WerewolfPhase.DAY_VOTE ||
    phase === WerewolfPhase.GAME_OVER
  );
}

export interface CanSendChatInput {
  isGameStarted: boolean;
  phase: WerewolfPhase | null;
  /** False for dead players and for late-joining spectators (no local player). */
  isAlive: boolean;
  /** True for test bot clients (bot_ ids) — bots never chat. */
  isBot: boolean;
}

/** Single gate for sending: a living human player, during an open phase. */
export function canSendChat(input: CanSendChatInput): boolean {
  if (!input.isGameStarted) return false;
  if (input.isBot) return false;
  if (!input.isAlive) return false;
  if (input.phase === null) return false;
  return isChatOpenPhase(input.phase);
}

/** Trim + cap raw input; null when nothing sendable remains. */
export function normalizeChatText(raw: string): string | null {
  const text = raw.trim().slice(0, MAX_CHAT_LENGTH);
  return text.length > 0 ? text : null;
}
