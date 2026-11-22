import { GameType } from "@/shared/types/room";

/**
 * Centralized Route Enumeration for all frontend pages in EzGame
 */
export enum RouteEnum {
  LOBBY = "/",
  GAME_PLAY = "/play/:game/:code",
  CARO_PLAY = "/play/caro/:code",
  BIDA_PLAY = "/play/bida/:code",
  XIANGQI_PLAY = "/play/xiangqi/:code",
  CHESS_PLAY = "/play/chess/:code",
  ANIMAL_CHESS_PLAY = "/play/animal-chess/:code",
  WORD_DUEL_PLAY = "/play/word-duel/:code",
  WORD_GRID_PLAY = "/play/word-grid/:code",
  VOCAB_BLITZ_PLAY = "/play/vocab-blitz/:code",
}

/**
 * Centralized API Route Enumeration for backend endpoints
 */
export enum ApiRouteEnum {
  ROOMS = "/api/rooms",
}

/**
 * Dynamic helper to generate the specific Game Play route by GameType
 */
export function getGamePlayRoute(gameType: GameType | string): RouteEnum {
  switch (gameType) {
    case GameType.BIDA:
      return RouteEnum.BIDA_PLAY;
    case GameType.XIANGQI:
      return RouteEnum.XIANGQI_PLAY;
    case GameType.CHESS:
      return RouteEnum.CHESS_PLAY;
    case GameType.ANIMAL_CHESS:
      return RouteEnum.ANIMAL_CHESS_PLAY;
    case GameType.WORD_DUEL:
      return RouteEnum.WORD_DUEL_PLAY;
    case GameType.WORD_GRID:
      return RouteEnum.WORD_GRID_PLAY;
    case GameType.VOCAB_BLITZ:
      return RouteEnum.VOCAB_BLITZ_PLAY;
    case GameType.CARO:
    default:
      return RouteEnum.CARO_PLAY;
  }
}

/**
 * Formats a route template by replacing path parameters and appending query strings.
 *
 * @param route The base route pattern from RouteEnum (e.g. RouteEnum.CARO_PLAY)
 * @param params Dynamic path variables to replace (e.g. { code: "6JUZ4J" })
 * @param queryParams Optional query string params (e.g. { lang: "ja" })
 */
export function formatUrl(
  route: RouteEnum | ApiRouteEnum | string,
  params: Record<string, string | number> = {},
  queryParams: Record<string, string | number | undefined> = {}
): string {
  let url: string = route;

  // Replace route params :key
  Object.entries(params).forEach(([key, value]) => {
    url = url.replace(`:${key}`, encodeURIComponent(String(value)));
  });

  // Append query params ?key=value
  const queryEntries = Object.entries(queryParams).filter(
    ([, value]) => value !== undefined
  );

  if (queryEntries.length > 0) {
    const searchParams = new URLSearchParams();
    queryEntries.forEach(([key, value]) => {
      searchParams.set(key, String(value));
    });
    url += `?${searchParams.toString()}`;
  }

  return url;
}

/**
 * Generates an absolute URL for sharing or invites (e.g. https://domain.com/play/caro/XYZ123)
 */
export function getAbsoluteUrl(path: string): string {
  if (typeof window !== "undefined") {
    return `${window.location.origin}${path}`;
  }
  return path;
}
