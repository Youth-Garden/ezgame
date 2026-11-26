# Shared Game Shell Plan

## Goal

Unify the play-page shell across ezgame so every game renders the same
PageTransition + RoomHeader + scoreboard HUD + GameBoard structure from shared
components, and remove the hand-rolled duplicates that drifted apart
(Chess / Animal Chess surrender row, Werewolf scoreboard).

## Current state (verified 2026-11-26, read-only audit)

Already shared and correct, do not touch:

- `RoomHeader`, `PageTransition`, `GameBoard` (+ `GAME_BOARD_MAX_WIDTH`) are
  used by all 9 play pages.
- `GameScoreboard` compound (Root / Left / Center / Right), `useTurnTimer`,
  and the result dialog (via `useGameRoom`) are shared by all 8 two-player
  games. The 8 per-game scoreboards are intentionally thin wrappers carrying
  game-specific trays (captured pieces, check indicator, balls); keep them.
- `GameActionBar` is used by 6 play pages (Caro, Xiangqi, Bida, Word Duel,
  Word Grid, Vocab Blitz).

Divergences found:

1. Chess (`src/features/chess/pages/chess-play-page.tsx`) and Animal Chess
   (`src/features/animal-chess/pages/animal-chess-play-page.tsx`) hand-roll
   the exact surrender-button row that `GameActionBar` already renders
   (destructive Button, flag icon, `t("surrender")`, desktop-only
   `hidden sm:flex h-8 justify-end mb-2`). `Button` and `Icons` are used
   nowhere else in those two pages.
2. Seven play pages (Caro, Xiangqi, Chess, Animal Chess, Vocab Blitz,
   Word Duel, Word Grid) repeat the identical shell: PageTransition
   (`variant="scale"`, `min-h-screen bg-background text-foreground flex
flex-col font-game`) + RoomHeader + `main` (`flex-1 relative w-full
overflow-hidden p-2 sm:p-4 flex items-center justify-center`) + wrapper
   div (`relative w-full max-w-[...] flex flex-col items-center
justify-center`, width equal to `GAME_BOARD_MAX_WIDTH[gameType]`) +
   HUD div (`absolute bottom-full mb-2 sm:mb-3 w-full left-0 right-0`)
   holding the action bar + scoreboard + `GameBoard`.
3. `WerewolfScoreboard` is fully custom instead of the shared scoreboard
   surface: own `rounded-2xl bg-card p-4 shadow-sm` card, props do not
   extend `BaseGameScoreboardProps`, and the restart control is a raw
   `<button>` (project rule: every interactive button must use the shared
   `<Button>`). Its `currentTurn`, `winner` and `opponentProfile` props are
   never used (winner is read from `matchState.winnerFaction`, the page
   never passes `opponentProfile`).
4. `werewolf-play-page.tsx` is the only play page that fetches
   `/api/rooms?code=` inline to validate the room; all other games get room
   state from `useGameRoom`.

## Step 1 - Chess and Animal Chess use GameActionBar

- In both pages, replace the hand-rolled surrender div with
  `<GameActionBar canSurrender={Boolean(isOpponentOnline && !winner)}
onSurrender={promptSurrender} maxWidthClass="w-full"
className="hidden sm:flex mb-2" />`, matching the Xiangqi / Vocab /
  Word Duel / Word Grid usage.
- Remove the now-unused `Button` and `Icons` imports from both pages.
- No visual change: same button, same placement, same visibility.

## Step 2 - Shared GameStage shell

New file `src/shared/components/game-stage.tsx`:

```tsx
export interface GameStageProps {
  gameType: GameType;
  gameTitle: string;
  roomCode: string;
  isOpponentOnline?: boolean;
  isGameActive?: boolean;
  onSurrender?: () => void;
  hud?: React.ReactNode; // action bar + scoreboard, anchored above the board
  boardClassName?: string; // e.g. "gap-3" for word games
  transitionClassName?: string; // e.g. "select-none" for word games
  mainClassName?: string; // default centers; Xiangqi passes "max-w-[1440px] mx-auto"
  children: React.ReactNode; // board content, rendered inside GameBoard
}
```

It renders exactly the shell from divergence 2, deriving the wrapper width
from `GAME_BOARD_MAX_WIDTH[gameType]` (single source of truth) and rendering
the HUD div only when `hud` is provided.

Migrate these 7 pages to it, keeping every prop value identical
(`isGameActive`, `boardClassName`, `transitionClassName`,
`mainClassName`, HUD contents, board children): Caro, Xiangqi, Chess,
Animal Chess, Vocab Blitz, Word Duel, Word Grid. Remove the now-unused
`PageTransition`, `RoomHeader` and `GameBoard` imports from each migrated
page; add the `GameStage` import.

Explicitly not migrated:

- Bida: different layout (top-aligned `main`, in-flow scoreboard at
  `max-w-[1360px]`, orientation toggle in the action bar `leftContent`).
- Werewolf: waiting-room / syncing states replace the board, and it has no
  surrender action bar. Its shell already uses the shared RoomHeader,
  PageTransition and GameBoard.

## Step 3 - Shared multiplayer scoreboard surface

- New shared component `src/shared/components/multiplayer-scoreboard.tsx`
  rendering the two-stat layout (label + value on each side) on the same
  `Card variant="solid"` surface as `GameScoreboard.Root`
  (`rounded-2xl`, `min-h-[46px] sm:min-h-[58px]`), with an optional winner
  banner and a restart control built on the shared `<Button>`.
- `WerewolfScoreboard` becomes a thin wrapper over it (role / alive stats,
  winner banner, restart), and drops the unused `currentTurn`, `winner`
  and `opponentProfile` props; update the call site in
  `werewolf-play-page.tsx` accordingly.
- No visual change beyond aligning the card surface with the other
  scoreboards.

## Step 4 - Room validation into useWerewolfRoom

- Move the `/api/rooms?code=` fetch effect out of
  `werewolf-play-page.tsx` into `useWerewolfRoom`: the hook fetches the
  room config itself and exposes a room error code
  (`roomNotFound | roomNotWerewolf | roomUnverified | null`); the page
  keeps only the translation of that code into the notice text.
- Remove the `ApiRouteEnum` import from the play page. No behaviour change.

## Non-goals

- No visual changes anywhere: same classes, widths, and layout.
- No changes to Bida layout, Werewolf waiting room, per-game scoreboards,
  game rules, realtime events, or i18n keys.
- No git commit or push.

## Verification

- Read back every edited file and confirm the diff matches this plan.
- The assistant cannot run the build or tests on the user machine; the user
  runs `bun run build` and `bun test` after the change.
- Update `docs/codegraph.md` section 2 with `GameStage` and
  `MultiplayerScoreboard` when the refactor lands.
