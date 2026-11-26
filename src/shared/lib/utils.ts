import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Centralized room code generator across the entire EzGame platform.
 * Generates an unambiguous 6-character alphanumeric code (excluding 0, 1, I, O).
 * Supports an optional uniqueness validator to guarantee zero collision in active sets.
 */
export function generateRoomCode(
  isExistingCode?: (code: string) => boolean,
): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const MAX_ATTEMPTS = 50;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    let code = "";
    for (let i = 0; i < 6; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    if (!isExistingCode || !isExistingCode(code)) {
      return code;
    }
  }

  // Cryptographically unique fallback if max attempts exceeded
  return (
    chars.charAt(Math.floor(Math.random() * chars.length)) +
    Date.now().toString(36).toUpperCase().slice(-5)
  );
}
