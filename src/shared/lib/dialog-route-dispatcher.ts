import {
  DialogRouteType,
  DialogRouteQueryParam,
  DialogRouteContext,
} from "@/shared/types/dialog-route.types";

export type DialogRouteHandler = (context: DialogRouteContext) => void;

class DialogRouteDispatcher {
  private handlers = new Map<DialogRouteType, DialogRouteHandler>();

  /**
   * Register a dynamic handler for a specific dialog type
   */
  public register(
    type: DialogRouteType,
    handler: DialogRouteHandler,
  ): () => void {
    this.handlers.set(type, handler);
    return () => {
      this.handlers.delete(type);
    };
  }

  /**
   * Dispatch action based on the URL context using clean pattern matching
   */
  public dispatch(context: DialogRouteContext): boolean {
    const handler = this.handlers.get(context.dialogType);
    if (handler) {
      handler(context);
      return true;
    }
    return false;
  }

  /**
   * Parse current search params into typed DialogRouteContext
   */
  public parseUrl(
    searchParams: URLSearchParams | { get: (k: string) => string | null },
  ): DialogRouteContext | null {
    const dialog = searchParams.get(DialogRouteQueryParam.DIALOG);
    if (!dialog) return null;

    let dialogType: DialogRouteType;
    switch (dialog.toLowerCase()) {
      case DialogRouteType.ROOM:
        dialogType = DialogRouteType.ROOM;
        break;
      case DialogRouteType.SEARCH:
        dialogType = DialogRouteType.SEARCH;
        break;
      case DialogRouteType.PROFILE:
        dialogType = DialogRouteType.PROFILE;
        break;
      case DialogRouteType.RULES:
        dialogType = DialogRouteType.RULES;
        break;
      default:
        return null;
    }

    const gameId = searchParams.get(DialogRouteQueryParam.GAME) || undefined;
    const tabParam = searchParams.get(DialogRouteQueryParam.TAB);
    const tab =
      tabParam === "join"
        ? "join"
        : tabParam === "create"
          ? "create"
          : undefined;

    return {
      dialogType,
      gameId,
      tab,
    };
  }

  /**
   * Push dialog query parameters into the URL without page reload
   */
  public pushUrl(context: DialogRouteContext): void {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set(DialogRouteQueryParam.DIALOG, context.dialogType);

    if (context.gameId) {
      url.searchParams.set(DialogRouteQueryParam.GAME, context.gameId);
    } else {
      url.searchParams.delete(DialogRouteQueryParam.GAME);
    }

    if (context.tab) {
      url.searchParams.set(DialogRouteQueryParam.TAB, context.tab);
    } else {
      url.searchParams.delete(DialogRouteQueryParam.TAB);
    }

    window.history.pushState({}, "", url.toString());
  }

  /**
   * Cleanly remove dialog query parameters from the URL
   */
  public clearUrl(): void {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (url.searchParams.has(DialogRouteQueryParam.DIALOG)) {
      url.searchParams.delete(DialogRouteQueryParam.DIALOG);
      url.searchParams.delete(DialogRouteQueryParam.GAME);
      url.searchParams.delete(DialogRouteQueryParam.TAB);
      window.history.replaceState(
        {},
        "",
        url.pathname + (url.search ? url.search : ""),
      );
    }
  }
}

export const dialogRouteDispatcher = new DialogRouteDispatcher();
