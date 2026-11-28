export enum RouteEnum {
  HOME = "/",
  ABOUT = "/about",
  CARO_PLAY = "/play/caro/[code]",
  WEREWOLF_PLAY = "/play/werewolf/[code]",
  CHESS_PLAY = "/play/chess/[code]",
  XIANGQI_PLAY = "/play/xiangqi/[code]",
  ANIMAL_CHESS_PLAY = "/play/animal-chess/[code]",
  BIDA_PLAY = "/play/bida/[code]",
  WORD_DUEL_PLAY = "/play/word-duel/[code]",
  WORD_GRID_PLAY = "/play/word-grid/[code]",
  VOCAB_BLITZ_PLAY = "/play/vocab-blitz/[code]",
}

export enum ApiRouteEnum {
  ROOMS = "/api/rooms",
}

export type PlayableGameSlug =
  | "caro"
  | "werewolf"
  | "chess"
  | "xiangqi"
  | "animal-chess"
  | "bida"
  | "word-duel"
  | "word-grid"
  | "vocab-blitz";

const GAME_ROUTE_MAP: Record<string, RouteEnum> = {
  caro: RouteEnum.CARO_PLAY,
  werewolf: RouteEnum.WEREWOLF_PLAY,
  chess: RouteEnum.CHESS_PLAY,
  xiangqi: RouteEnum.XIANGQI_PLAY,
  "animal-chess": RouteEnum.ANIMAL_CHESS_PLAY,
  bida: RouteEnum.BIDA_PLAY,
  "word-duel": RouteEnum.WORD_DUEL_PLAY,
  "word-grid": RouteEnum.WORD_GRID_PLAY,
  "vocab-blitz": RouteEnum.VOCAB_BLITZ_PLAY,
};

export function formatUrl(
  route: RouteEnum | string,
  params?: Record<string, string | number>,
): string {
  if (!params) {
    return route;
  }

  return Object.entries(params).reduce<string>((result, [key, value]) => {
    return result.replace(`[${key}]`, String(value));
  }, route);
}

export function getGamePlayRoute(gameType: string, roomCode: string): string {
  const normalized = gameType.toLowerCase();
  const route = GAME_ROUTE_MAP[normalized] ?? RouteEnum.CARO_PLAY;
  return formatUrl(route, { code: roomCode });
}

export function getAbsoluteUrl(path: string): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (typeof window !== "undefined" && window.location?.origin) {
    return `${window.location.origin}${normalizedPath}`;
  }
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
  return `${baseUrl.replace(/\/$/, "")}${normalizedPath}`;
}
