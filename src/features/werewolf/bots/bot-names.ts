/**
 * Test-bot identities (Werewolf bots, test-only — plan §8).
 *
 * A bot is unmistakable as a bot to every human by two prefixes that travel
 * together: the display name starts with `[BOT]` and the client id starts
 * with `bot_` (never `client_`, so it can never collide with a human id).
 * Both prefixes are also the fallback signals the game-start guard (G-1)
 * and host candidacy (G-4) use when a presence entry carries no `isBot`.
 */

/** Human-visible bot prefix, part of every bot display name. */
export const BOT_NAME_PREFIX = "[BOT]";

/** Client-id prefix for bots; human ids use `client_` (getOrCreateClientId). */
export const BOT_CLIENT_ID_PREFIX = "bot_";

/**
 * Fixed pool of Vietnamese first names, one per bot. Distinct per bot while
 * the pool lasts; numbered `Bot-<n>` after that (§8.4).
 */
export const BOT_NAMES: readonly string[] = [
  "An",
  "Bình",
  "Chi",
  "Dũng",
  "Hà",
  "Khang",
  "Lan",
  "Minh",
  "Ngọc",
  "Phúc",
  "Quân",
  "Thảo",
  "Tuấn",
  "Vy",
  "Long",
  "Mai",
  "Nam",
  "Hương",
  "Đức",
  "Linh",
];

/** `bot_<7 random base36 chars>` — same shape as the human `client_` ids. */
export function createBotClientId(random: () => number = Math.random): string {
  return `${BOT_CLIENT_ID_PREFIX}${random().toString(36).substring(2, 9)}`;
}

/**
 * First unused pool name for a new bot, as a display name (`[BOT] An`).
 * `takenNames` are the display names already in the room (humans + bots),
 * so a bot never shares a visible name with anyone present.
 */
export function createBotDisplayName(takenNames: readonly string[]): string {
  const taken = new Set(takenNames);
  for (const name of BOT_NAMES) {
    const displayName = `${BOT_NAME_PREFIX} ${name}`;
    if (!taken.has(displayName)) return displayName;
  }
  let suffix = taken.size + 1;
  while (taken.has(`${BOT_NAME_PREFIX} Bot-${suffix}`)) suffix += 1;
  return `${BOT_NAME_PREFIX} Bot-${suffix}`;
}

/** True when the client id belongs to a bot (`bot_...`). */
export function isBotClientId(clientId: string): boolean {
  return clientId.startsWith(BOT_CLIENT_ID_PREFIX);
}

/** True when the display name carries the bot prefix (`[BOT] ...`). */
export function isBotDisplayName(name: string): boolean {
  return name.startsWith(BOT_NAME_PREFIX);
}
