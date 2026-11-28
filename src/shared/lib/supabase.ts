import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SERVER_ENV } from "@/shared/constants/server";

let supabaseInstance: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient {
  if (supabaseInstance) return supabaseInstance;

  supabaseInstance = createClient(
    SERVER_ENV.SUPABASE_URL,
    SERVER_ENV.SUPABASE_ANON_KEY,
    {
      realtime: {
        params: {
          eventsPerSecond: 40,
        },
      },
    },
  );

  return supabaseInstance;
}

/**
 * A fresh Supabase client for one Werewolf test bot.
 *
 * Bots must not share the singleton: @supabase/realtime-js reuses a channel
 * object by topic per client, so a bot calling
 * `getSupabaseClient().channel("room-<CODE>", { presence: { key: botId } })`
 * silently gets the host's channel object — its presence-key config is
 * ignored and its `track()` never registers under its own id, so the bot
 * never appears in the waiting-room roster. A dedicated client per bot gives
 * each bot its own socket, channel and presence key, like a real separate
 * tab. Test-only; the client disconnects when its bot stops.
 */
export function createBotSupabaseClient(): SupabaseClient {
  return createClient(SERVER_ENV.SUPABASE_URL, SERVER_ENV.SUPABASE_ANON_KEY, {
    realtime: {
      params: {
        eventsPerSecond: 40,
      },
    },
  });
}

export function isSupabaseConfigured(): boolean {
  const url = SERVER_ENV.SUPABASE_URL;
  const key = SERVER_ENV.SUPABASE_ANON_KEY;
  return Boolean(
    url &&
    key &&
    !url.includes("example.supabase.co") &&
    !url.includes("placeholder") &&
    !key.includes("dummy_key"),
  );
}

export const supabase = getSupabaseClient();
