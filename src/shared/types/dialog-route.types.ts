export enum DialogRouteType {
  ROOM = "room",
  SEARCH = "search",
  PROFILE = "profile",
  RULES = "rules",
}

export enum DialogRouteQueryParam {
  DIALOG = "dialog",
  GAME = "game",
  TAB = "tab",
}

export interface DialogRouteContext {
  dialogType: DialogRouteType;
  gameId?: string;
  tab?: "create" | "join";
}
