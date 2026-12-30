# Coding Standards & Quality Guidelines

## 1. Core Principles

- English Only: All variable names, function names, types, comments, and commit messages must be written in English.
- No Decorative Emojis: Strictly avoid emojis in code comments, log messages, and documentation.
- Strict Type Safety: Absolutely no `any`. Use strict interfaces, explicit enums, or `unknown` where polymorphic data handling is needed.

---

## 2. Mandatory Enum Policy

All fields or variables that represent a finite set of discrete states MUST be declared as TypeScript enums:

```typescript
// Correct
export enum PlayerRole {
  X = "X",
  O = "O",
  SPECTATOR = "SPECTATOR",
}

// Prohibited
export type PlayerRole = "X" | "O" | "SPECTATOR";
```

---

## 3. Component and File Conventions

1. Casing:
   - Filenames: Strictly `kebab-case.tsx` or `kebab-case.ts`.
   - Components & Types: Strictly `PascalCase`.
   - Hooks: Strictly `use-[feature].ts`.
2. Line Count Limit:
   - UI Components and Page files must not exceed 300 lines of code.
   - Files exceeding 300 lines must be decomposed into sub-components or extracted custom hooks.
3. Descriptive Naming:
   - Avoid single-letter variables (`q`, `p`, `m`, `e`).
   - Use explicit identifiers (`event`, `player`, `position`, `index`, `result`).
4. Button Usage:
   - Never override button visual tokens manually with custom classes.
   - Always supply standard `variant` (`default`, `secondary`, `outline`, `ghost`, `subtle`, `destructive`) and `size` (`default`, `sm`, `lg`, `icon`, `icon-sm`; `cell` for board cells only).

---

## 4. Architectural Protocol: Adding a New Game to EzGame

Whenever a new game is introduced into EzGame, the following 8 architectural touchpoints must be implemented in sequence to guarantee zero routing mismatch, full internationalization, and strict TypeScript compliance:

1. **Enum Registry** (`@/shared/types/room.ts`):
   - Add the game enum value to `export enum GameType` (e.g., `WORD_DUEL = "word-duel"`).
   - Add the maximum board width in px to `GAME_BOARD_MAX_WIDTH` (`@/shared/components/game-board.tsx`, the only width table) and a `BoardGrid` in the game's `config/`.

2. **Route Definitions** (`@/shared/constants/routes.ts`):
   - Add the route constant to `RouteEnum` (e.g., `WORD_DUEL_PLAY = "/play/word-duel/:code"`).
   - Register the mapping inside `getGamePlayRoute(gameType: GameType | string)` switch statement. Failure to map will default the route to Caro!

3. **Backend Room Controller** (`@/app/api/rooms/route.ts`):
   - Add the game identifier to `parseGameType(raw: string | undefined)`.
   - Never let an unhandled game identifier fall through to Caro; otherwise, created rooms will register as Caro in memory, causing shared invite links (`inviteUrl`) to navigate to `/play/caro/[code]`.

4. **App Play Route Entrypoint** (`@/app/play/[game-name]/[code]/page.tsx`):
   - Create a minimal server-side page file conforming to the rule: minimal layout, imports the client page directly from `src/features/[game-name]/pages/[game-name]-play-page.tsx`.

5. **Feature Sliced Design Slice** (`@/features/[game-name]/`):
   - `components/`: UI components (board, scoreboard, action items). Each component must not exceed 300 lines. Scoreboards must inherit base contracts from `@/shared/types/scoreboard.ts`.
   - `hooks/`: Game state and engine hook (e.g., `use-[game]-game.ts`).
   - `pages/`: Page component with the `-page.tsx` suffix (e.g., `word-duel-play-page.tsx`). Must render `<GameStage>` with the exact `gameType`, `scoreboard` and `boardGrid`; it includes the header and the action bar.
   - `types/`: Domain-specific types and event enums.
   - `config/`: Constants and default time configurations.

6. **Lobby Catalog Configuration** (`@/features/lobby/constants/lobby-config.ts`):
   - Register the game in `GAME_CATALOG_CONFIGS` with `id`, `gameType`, default options, banner assets (`/board-themes/...`), and translation keys.

7. **Lobby Room Selection Dialog** (`@/features/lobby/components/room-selection-dialog.tsx`):
   - Handle game-specific format and settings cards (e.g. `isWordDuel`, `turnTimeLimitOptions`). Ensure game-specific rules are shown and default parameters like "16 balls" or board size are not inadvertently rendered.

8. **Internationalization & Localization Dictionaries** (`src/messages/{en,vi,ja}.json`):
   - Register game title, description, and tags under `games.[gameName]`.
   - Register modal format cards under `modal.[gameName]Format` and rules under `modal.rule[GameName]`.
   - Ensure strict single-language policy: never put mixed language labels or parentheses in localized strings.

---

## 5. Shared Interfaces & Type Inheritance Guidelines

To prevent boilerplate and duplicate definitions across game modules, follow the hierarchical base contracts:

1. **Board Coordinates and Pieces** (`@/shared/types/board.ts`):
   - `BoardPosition`: Standard 2D coordinate `{ row: number; col: number; }`. Game position types (such as `XiangqiPosition`, `AnimalPosition`) extend this base.
   - `BasePiece<TColor, TType>`: Standard piece structure holding `{ id: string; type: TType; color: TColor; }`.
   - `BaseBoardMove<TPos, TPiece>`: Universal move interface containing `{ from: TPos; to: TPos; piece?: TPiece; captured?: TPiece | null; }`.
   - `BaseGameBoardProps<TBoard, TMove>`: Universal props contract for board renderers.

2. **Game Engine Parameters** (`@/shared/types/engine.ts`):
   - `UseGameEngineParams<TWinner>`: Shared hook input contract declaring `{ myRole: PlayerRole; sendEvent: (event: RealtimeEvent) => Promise<boolean>; onShowResultDialog?: (winner: TWinner) => void; onDismissResultDialog?: () => void; }`.

3. **Scoreboard Base Contract** (`@/shared/types/scoreboard.ts`):
   - `BaseGameScoreboardProps<TTurn, TWinner>`: Centralizes timer state, online presence, current player turn, winner status, and user profiles (`myProfile`, `opponentProfile`).

4. **Game Configuration Inheritance** (`BaseGameConfig`):
   - All game config interfaces extend `BaseGameConfig` (`turnTimeLimitSeconds`, `warningThresholdSeconds`, `defaultRoomCode`). Avoid fragmented naming like `turnTimeoutSeconds`.
