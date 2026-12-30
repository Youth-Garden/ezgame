const CLIENT_ID_KEY = "client_id";

function generateClientId(): string {
  return `client_${Math.random().toString(36).substring(2, 9)}`;
}

/** One ID per tab, kept in sessionStorage so it survives a reload. */
export function getOrCreateClientId(): string {
  if (typeof window === "undefined") return "client_ssr";
  const existing = window.sessionStorage.getItem(CLIENT_ID_KEY);
  if (existing) return existing;
  return renewClientId();
}

/** For a duplicated tab, which starts with a copy of another tab's ID. */
export function renewClientId(): string {
  const clientId = generateClientId();
  if (typeof window !== "undefined") {
    window.sessionStorage.setItem(CLIENT_ID_KEY, clientId);
  }
  return clientId;
}
