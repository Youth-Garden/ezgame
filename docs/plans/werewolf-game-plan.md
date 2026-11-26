# Werewolf (Ma Soi) Implementation Plan

## 1. Objective & MVP Scope

Implement a modular, realtime multiplayer and AI-assisted **Werewolf (Ma Soi)** game mode inside EzGame (`D:\learn\ezgame`), adhering to `AGENTS.md`, `CLAUDE.md`, `ba-workflow`, `be-game-workflow`, and `fe-workflow`.

Core MVP gameplay loop:

- **Roles**: `Werewolf` (Ma Soi), `Villager` (Dan Lang), `Seer` (Tien Tri), `Doctor` (Bao Ve), and optional `Hunter` (Tho San) for larger lobbies.
- **Game Loop**: Night action resolution (Werewolf kill target/vote, Seer alignment check, Doctor protection) -> Dawn reveal -> Day discussion/accusation -> Day elimination vote -> Win/loss evaluation (`Villagers` win when all Werewolves are eliminated; `Werewolves` win when Werewolves equal or outnumber alive non-Werewolf players).

## 2. Enums, State Model & Realtime Events

All finite states, roles, phases, and actions must use TypeScript `enum` definitions in `src/features/werewolf/types/` (never raw strings or loose string unions):

- `WerewolfRole`: `WEREWOLF`, `VILLAGER`, `SEER`, `DOCTOR`, `HUNTER`
- `WerewolfFaction`: `VILLAGE`, `WEREWOLF`
- `WerewolfPhase`: `LOBBY`, `NIGHT_DOCTOR`, `NIGHT_WEREWOLF`, `NIGHT_SEER`, `DAY_DAWN`, `DAY_VOTE`, `GAME_OVER`
- `WerewolfWinReason`: `ALL_WEREWOLVES_ELIMINATED`, `WEREWOLVES_DOMINATE`
- `WerewolfActionType`: `PROTECT`, `KILL_VOTE`, `INSPECT`, `ELIMINATE_VOTE`, `SKIP`

Player and room state structures:

- `WerewolfPlayerState`: `{ id, name, avatarUrl, role, isAlive, isBot, votedTargetId, protectedCount }`
- `WerewolfMatchState`: `{ phase, round, players, nightKillTargetId, nightSavedPlayerId, lastEliminatedId, winnerFaction, winReason, actionLog }`
- Realtime synchronization integrates with `useGameRoom` / `useRoomRealtime` while keeping private role & inspection information scoped per player.

## 3. Feature-Sliced Module Layout (`src/features/werewolf/`)

- `types/`: Enums, state interfaces, action payloads, and bindings for `BaseGameScoreboardProps` and `OpponentProfile`.
- `utils/`:
  - `werewolf-rules.ts`: Pure state machine and rule engine (role assignment, night resolution order, vote tallying, tie handling, win condition checks).
  - `werewolf-rules.test.ts`: Unit tests covering night protection/kill interactions, Seer checks, day voting, tie/no-elimination cases, and win conditions (`bun test`).
- `hooks/`:
  - `use-werewolf-game.ts`: Phase timers/step orchestration, bot turn actions, local/realtime state dispatch, and player action handlers.
- `components/`:
  - `werewolf-board.tsx` (or `werewolf-village-stage.tsx`): Village player ring/grid, phase indicator, action panel, and non-blocking thematic layers (`pointer-events-none`), kept under 300 lines.
  - `werewolf-scoreboard.tsx`: Alive/eliminated counts, round/phase status, and opponent/player list typed with `BaseGameScoreboardProps` and `OpponentProfile`.
  - `werewolf-role-dialog.tsx`: Role reveal & rules dialog implementing `PortalProps<T>` and opened via `usePortal`.
- `pages/`:
  - `werewolf-play-page.tsx`: Page entry component (`WerewolfPlayPage`) orchestrating stage, scoreboard, and portal modals.

## 4. Routing, Shared UI, Assets & i18n

- **App Router**: Minimal `src/app/.../page.tsx` importing and re-exporting `WerewolfPlayPage` directly.
- **Navigation**: Register route in `RouteEnum` and navigate via `formatUrl` (`@/shared/constants/routes`).
- **UI & Icons**: Use `<Button variant="..." size="..." />` without custom class overrides; register any custom SVGs in `@/shared/icons/svgs/`, export via `@/shared/icons/svgs/index.ts`, register in `iconRegistry` (`@/shared/icons/registry.ts`), and render with `<Icons name="..." />`.
- **Localization**: Add single-language keys under `src/messages/en.json`, `src/messages/vi.json`, and `src/messages/ja.json` using `useTranslations` without parenthetical dual-language labels or decorative emojis.

## 5. Phased Delivery & Verification

1. **Phase 1 — Core Engine & Unit Tests**: Create `types/` and `utils/werewolf-rules.ts` + `utils/werewolf-rules.test.ts`, then run `bun test`.
2. **Phase 2 — State & Realtime Hook**: Implement `hooks/use-werewolf-game.ts` with room/realtime sync and bot fallback support.
3. **Phase 3 — Village Stage, Scoreboard & Route Wiring**: Implement `components/` and `pages/werewolf-play-page.tsx`, register `RouteEnum`, add icons/themes, and add `en`/`vi`/`ja` translations.
4. **Phase 4 — Docs Sync & Checks**: Update `docs/architecture.md`, `docs/srs.md`, `docs/design-system.md`, and `docs/games/werewolf.md`, and run `bunx tsc --noEmit` / `bun run lint` when requested or after major refactors.
