import { TransportKind } from "./room-channel";

export interface TransportEnvironment {
  isSupabaseConfigured: boolean;
  hasBroadcastChannel: boolean;
}

/**
 * Decision D-22: the transport follows configuration only. A Supabase
 * failure never falls back to LOCAL, or two players could sit in different
 * rooms with the same code.
 */
export function selectTransport(
  environment: TransportEnvironment,
): TransportKind {
  if (environment.isSupabaseConfigured) return TransportKind.SUPABASE;
  if (environment.hasBroadcastChannel) return TransportKind.LOCAL;
  return TransportKind.NONE;
}
