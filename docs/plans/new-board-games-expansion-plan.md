# New Board Games Expansion Plan

## 1. Objective & Scope

Design a modular, realtime-capable, and UI-consistent expansion plan for adding new board games into EzGame (`D:\learn\ezgame`) in accordance with `AGENTS.md`, `CLAUDE.md`, `ba-workflow`, `be-game-workflow`, and `fe-workflow`.

Candidate board games suitable for EzGame's room/match architecture:

1. **Reversi (Othello)**: 8x8 disc-flipping strategy game with clean move validation, flip-chain resolution, and deterministic AI/realtime turn sync.
2. **Checkers (Draughts)**: 8x8 diagonal movement and multi-jump capture rules, king promotion, and turn state synchronization.
3. **Connect Four**: 7x6 column-drop disc alignment game with fast win detection and low-latency realtime moves.
4. **Ludo (Cờ Cá Ngựa / Pachisi-style)**: 4-player or 2-player track progression, dice/roll state events, capture/home-stretch rules, and room role assignment.

## 2. Architecture & Module Structure

Each new game follows Feature-Sliced Design under `src/features/[game-slug]/`:

- `types/`: Game state interfaces, TypeScript `enum` definitions (`[Game]Player`, `[Game]Phase`, `[Game]Move`, etc.), and shared scoreboard prop bindings (`BaseGameScoreboardProps`, `OpponentProfile`).
- `utils/`: Pure game engine rules (`[game]-rules.ts`), move validation, win/draw evaluation, and unit tests (`[game]-rules.test.ts` executed via `bun test`).
- `hooks/`: `use-[game]-game.ts` and realtime room synchronization (`useGameRoom` / `useRoomRealtime` integration) with clean state transitions and no raw string state unions.
- `components/`:
  - `[game]-board.tsx`: Interactive board surface with locked dimensions, zero layout shift, non-blocking decorative layers (`pointer-events-none`), and high-contrast pieces.
  - `[game]-scoreboard.tsx`: Inheriting `BaseGameScoreboardProps` and using `OpponentProfile`.
  - Game-specific piece or HUD components kept under the 300-line component limit.
- `pages/`: `[game]-play-page.tsx` orchestrating game room stage, scoreboard, and modals via `@/shared/components/portal` (`usePortal`).

Minimal App Router entry:

- `src/app/.../page.tsx` re-exports `[Game]PlayPage` directly without UI layouts or local modal state.

## 3. Shared Contracts, Routing, Icons & Localization

- **Enums**: Define finite game states, player roles, winners, and realtime events using TypeScript `enum` (and Prisma `enum` where persisted), avoiding raw strings or loose string unions.
- **Routing**: Register new routes in `RouteEnum` and navigate with `formatUrl` from `@/shared/constants/routes`.
- **Buttons & Portals**: Always use shared `<Button variant="..." size="..." />` without custom class overrides, and open dialogs/sheets via `usePortal` / `PortalProps<T>`.
- **Icons & Themes**: Register new custom SVGs in `@/shared/icons/svgs/`, export through `@/shared/icons/svgs/index.ts`, register in `iconRegistry` (`@/shared/icons/registry.ts`), and place standalone board themes under `@/public/board-themes/[game]/`.
- **i18n**: Add single-language strings in `src/messages/en.json`, `src/messages/vi.json`, and `src/messages/ja.json` using `useTranslations` without parenthetical dual-language labels or decorative emojis.

## 4. Implementation Phases & Verification

- **Phase 1 — Core Engine & Unit Tests**: Implement `types/` and `utils/[game]-rules.ts` plus `utils/[game]-rules.test.ts` covering legal moves, captures/flips, turn alternation, and win/draw conditions; run `bun test`.
- **Phase 2 — Realtime State & Hook Integration**: Build `hooks/use-[game]-game.ts` wired into room/realtime events and player roles.
- **Phase 3 — Board UI, Scoreboard & Lobby Integration**: Build `components/` and `pages/[game]-play-page.tsx`, hook routes via `RouteEnum`, register icons/themes, and add `en`/`vi`/`ja` translations.
- **Phase 4 — Docs Sync & Quality Checks**: Synchronize technical docs under `docs/` (`docs/architecture.md`, `docs/srs.md`, `docs/design-system.md`, `docs/games/[game].md`) and run `bunx tsc --noEmit` and `bun run lint` when requested or after major refactors.
