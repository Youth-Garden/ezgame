# EzGame CodeGraph Architecture & Module Map

This document serves as the high-speed architectural index ("CodeGraph") for the EzGame codebase.
Whenever editing, creating features, or debugging, consult this map to locate the exact module, hook, component, or rule without reading unnecessary files.

```
                           +------------------------+
                           |   Root Layout & App    |
                           |  (src/app/layout.tsx)  |
                           +-----------+------------+
                                       |
          +----------------------------+----------------------------+
          |                                                         |
+---------v----------+                                   +----------v----------+
|  Global Providers  |                                   |     App Routing     |
| (Updater, Portal,  |                                   |  (src/app/play/...) |
|  NextIntlClient)   |                                   |  * Minimal 4-lines  |
+---------+----------+                                   +----------+----------+
          |                                                         |
          +----------------------------+----------------------------+
                                       |
+--------------------------------------v--------------------------------------+
|                     Feature-Sliced Architecture (`src/features/`)           |
|                                                                             |
|  [caro/]            [xiangqi/]            [bida/]            [lobby/]       |
|  - components/      - components/         - components/      - components/  |
|  - hooks/           - hooks/              - hooks/           - hooks/       |
|  - utils/           - utils/              - utils/           - pages/       |
|  - pages/           - pages/              - pages/           - types/       |
|  - *.test.ts        - *.test.ts           - *.test.ts                       |
+--------------------------------------+--------------------------------------+
                                       |
+--------------------------------------v--------------------------------------+
|                  Shared Core & Cross-Cutting Layer (`src/shared/`)          |
|                                                                             |
|  - components/      : Portal Dialogs, GameScoreboard, PlayerAvatar,         |
|                       GameActionBar, GameRulesDialog, RoomHeader, UI Primitives |
|  - hooks/           : useGameRoom, useRoomRealtime, useTurnTimer, usePlayerProfile |
|  - store/           : usePlayerStore (player_profile in localStorage)       |
|  - lib/             : sound-effects, supabase, avatar                       |
|  - constants/       : RouteEnum, routes config                              |
|  - types/           : Room, PlayerRole, RealtimeEventType, PortalTypes     |
+-----------------------------------------------------------------------------+
```

---

## 1. Module Quick Lookup & Dependency Matrix

| Module                      | Core Logic & Rules (`utils/`)                                                                | State Hook (`hooks/`) | Play Page (`pages/`)    | Key Reusable Units (`components/`)                                    | Unit Tests                        |
| :-------------------------- | :------------------------------------------------------------------------------------------- | :-------------------- | :---------------------- | :-------------------------------------------------------------------- | :-------------------------------- |
| **Caro (15x15)**            | `check-win.ts`                                                                               | `use-caro-game.ts`    | `caro-play-page.tsx`    | `CaroBoard`, `CaroCell`, `CaroPieceMark`, `CaroScoreboard`            | `check-win.test.ts` (7 tests)     |
| **Xiangqi (Chinese Chess)** | `xiangqi-rules.ts`, `xiangqi-display.ts`                                                     | `use-xiangqi-game.ts` | `xiangqi-play-page.tsx` | `XiangqiBoard`, `XiangqiPieceComponent`, `XiangqiScoreboard`          | `xiangqi-rules.test.ts` (9 tests) |
| **Bida (8-Ball)**           | `match/match-machine.ts`, `match/match-driver.ts`, `bida-engine.ts`, `bida-aim.ts`, `bida-2d-render.ts` | `use-bida-match.ts`, `use-bida-online-match.ts` | `bida-play-page.tsx`    | `BidaTable2D`, `BidaMatchStatus`, `BidaBallItem`, `BidaScoreboard`, `BidaSpinDialog` | `match/*.test.ts`, `bida-*.test.ts` |
| **Lobby**                   | `lobby-config.ts`                                                                            | -                     | `lobby-page.tsx`        | `GameCard`, `RoomSelectionDialog`, `UserProfileMenu`, `ProfileDialog` | -                                 |

---

## 2. Shared Core Components Map (`src/shared/components/`)

- **`game-scoreboard.tsx`**: Compound pattern (`GameScoreboard.Root`, `.Left`, `.Center`, `.Right`). Fills the 72px slot of the shell in Stack and becomes three stacked rows in Side; contains turn badge, start button, timer.
- **`multiplayer-scoreboard.tsx`**: Shared two-stat status bar (`MultiplayerScoreboard`) for N-player games on the same `Card variant="solid"` surface as `GameScoreboard.Root`; used by `WerewolfScoreboard`.
- **`multiplayer-waiting-room.tsx`**: Shared N-player lobby roster (`MultiplayerWaitingRoom`): player tiles (Avatar + name + Host badge) and same-structure empty slots, host Start button, connection notices; takes plain-string `labels`, no `useTranslations` inside. Used by `WerewolfWaitingRoom` (thin wrapper); Vocab Blitz keeps its icon-only pending card.
- **`game-action-bar.tsx`**: Unified top control bar (44px row, hidden on phones and in Side) holding Surrender button and game tools (e.g. table orientation toggle).
- **`game-stage.tsx`**: Shared play-page shell (`GameStage`): PageTransition + RoomHeader + GameActionBar + `scoreboard` slot + board + optional `tray`. One DOM tree with the Stack and Side arrangements from `globals.css`; board sized from its container by `boardGrid` and `GAME_BOARD_MAX_WIDTH`. See `DESIGN_SYSTEM.md` section 4. Used by the 7 two-player HUD pages; Bida and Werewolf keep custom layouts.
- **`game-option-row.tsx`**: Shared config row (`GameOptionRow`) for the Create Room card: semibold foreground label with optional icon on the left, bold mono value on the right, option buttons below. Used by all option rows, including Werewolf (player count, night/day timeouts).
- **`spread-ping.tsx`**: Shared radar/ping animation component (`SpreadPing`) with `variant` (`primary`, `emerald`, `amber`, `rose`, `sky`) and `size` (`xs`, `sm`, `md`, `lg`) presets for pending rematch, match connection, and host waiting states.
- **`game-rules-dialog.tsx`**: Portal dialog displaying visual rules with game units (no generic icons, surface cards without borders).
- **`player-avatar.tsx`**: Responsive player pod with circular SVG countdown ring around avatar, name truncation, role badge, and captured piece tray (`h-5` row).
- **`room-header.tsx`**: 56px top navigation bar (with `room-code-button.tsx` and `room-header-actions.tsx`; `isInShell` inside `GameStage`) with room code copy, invite link, fullscreen toggle, sound toggle, rules dialog trigger.
- **`result-dialog.tsx`**: End-game celebration / defeat dialog with confetti, rematch requests, and return to lobby.
- **`portal/`**: Global overlay stack (`usePortal`, `<PortalRenderer />`) for Modals, Sheets, Dialogs.

---

## 3. Realtime & Network Protocol (`src/shared/`)

- **Hook**: `useGameRoom({ gameTitle, gameType, onEventReceived, onSurrenderConfirmed })`
  - Encapsulates `myRole` (PlayerRole.X, O, SPECTATOR).
  - Synchronizes session state (`role_${roomCode}`, `client_id`).
  - Triggers rematch, surrender, auto-win on opponent disconnect.
- **Broadcaster**: `useRoomRealtime` via Supabase Realtime Broadcast.
- **Event Enum**: `RealtimeEventType`
  - `GAME_START`: Host launches the game.
  - `GAME_MOVE`: Board movement coords.
  - `GAME_RESET`: Resets board.
  - `REMATCH_REQUEST` & `REMATCH_ACCEPT`.
  - `PLAYER_SURRENDER`.
  - `GAME_TIMEOUT_PASS_TURN`.
  - `REQUEST_ROOM_SYNC`.
  - Werewolf events (`room.ts`): `WEREWOLF_GAME_START / ACTION / STATE_SYNC / REQUEST_SYNC / PLAYER_LEFT / PRIVATE_REVEAL` (private reveal is targeted by `forPlayerId`); `STATE_SYNC` carries `seq` + `serverTime`, roster sent once in `GAME_START` (P1).

---

## 4. Internationalization & Storage Convention

- **i18n Translation Files**:
  - `src/messages/vi.json` (Vietnamese - Default)
  - `src/messages/en.json` (English)
  - `src/messages/ja.json` (Japanese)
  - Namespaces: `app`, `nav`, `lobby`, `games`, `game`, `dialog`, `result`, `error`, `common`, `profile`.
- **Storage Keys (Strict No-Prefix Policy)**:
  - LocalStorage: `player_profile`, `locale`
  - SessionStorage: `client_id`, `role_${roomCode}`
  - Cookies: `theme`, `NEXT_LOCALE`

---

## 5. Architectural Verification & Testing Commands

- **Run all unit tests**: `bun test`
- **Run specific game test**: `bun test src/features/<game>/utils/<game>-rules.test.ts`
- **Visualize Architecture Graph**: `bun run graph` (opens interactive web UI via `skott`)
- **Typecheck & Build**: `bun run build`
