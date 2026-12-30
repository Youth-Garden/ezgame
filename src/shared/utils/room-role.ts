import { PlayerRole } from "@/shared/types/room";

/**
 * Resolves initial player role from search parameters or sessionStorage.
 * Falls back to 50/50 Host or Guest assignment.
 */
export function resolveInitialRoomRole(
  roleParam: string | null | undefined,
  roomCode: string,
): PlayerRole {
  const normalized = roleParam?.toUpperCase();
  if (normalized === "GUEST" || normalized === "O") return PlayerRole.GUEST;
  if (normalized === "HOST" || normalized === "X") return PlayerRole.HOST;
  if (normalized === "SPECTATOR") return PlayerRole.SPECTATOR;

  if (typeof window !== "undefined") {
    const savedRole = window.sessionStorage.getItem(`role_${roomCode}`);
    if (savedRole === PlayerRole.HOST || savedRole === PlayerRole.GUEST) {
      return savedRole as PlayerRole;
    }
  }

  return Math.random() < 0.5 ? PlayerRole.HOST : PlayerRole.GUEST;
}

/**
 * Persists selected room role into sessionStorage to survive page refresh.
 */
export function persistRoomRole(roomCode: string, role: PlayerRole): void {
  if (typeof window === "undefined") return;
  if (role === PlayerRole.HOST || role === PlayerRole.GUEST) {
    window.sessionStorage.setItem(`role_${roomCode}`, role);
  }
}

export function clearRoomRole(roomCode: string): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(`role_${roomCode}`);
}
