# Refactoring Plan: Extract Boilerplate & Modularize Long Custom Hooks

## 1. Context & Objectives

- **Problem**: `use-game-room.ts` is 332 lines, exceeding the 300-line guideline. It mixes URL/Session role resolution, game lifecycle/rematch orchestration, match VS dialog trigger logic, and disconnect/surrender dialog handling.
- **Rules & Constraints**:
  - Enforce the 300-line limit for React hooks and components.
  - Extract reusable pure helper functions into utilities (`src/shared/utils/room-role.ts`).
  - Modularize lifecycle sub-hooks into dedicated files (`src/shared/hooks/game-room/`).
  - Keep gameType as `GameType` enum (no raw string fallbacks).
  - All documentation and plans in English, strictly zero decorative emojis.

## 2. Identified Refactoring Targets

1. **`src/shared/hooks/use-game-room.ts`** (332 lines -> ~110 lines):
   - Extract `resolveInitialRoomRole(roleParam, roomCode)` & `persistRoomRole(roomCode, role)` into `src/shared/utils/room-role.ts`.
   - Extract `useMatchVsTrigger` into `src/shared/hooks/game-room/use-match-vs-trigger.ts` (manages `presentVsDialog`, tracking whether VS fanfare has shown, auto-triggering on first join).
   - Extract `useOpponentDisconnectHandler` into `src/shared/hooks/game-room/use-opponent-disconnect.ts` (awards victory when opponent leaves during active match).
   - Enforce `gameType: GameType` in `UseGameRoomParams`.

2. **`src/features/bida/hooks/use-bida-game.ts`** (276 lines):
   - Clean and ensure helper calculations are separated in `features/bida/utils/`.

3. **`src/features/chess/hooks/use-chess-game.ts`** (260 lines):
   - Ensure pure move validation and engine dispatch helpers remain isolated in `features/chess/utils/`.

## 3. Detailed Step-by-Step Execution Plan

### Step 1: Utility Extraction for Room Roles

- Create `src/shared/utils/room-role.ts`:
  - `resolveInitialRoomRole(roleParam: string | null | undefined, roomCode: string): PlayerRole`
  - `persistRoomRole(roomCode: string, role: PlayerRole): void`
- Unit test coverage for `resolveInitialRoomRole` and `persistRoomRole`.

### Step 2: Extract Match VS Dialog Sub-Hook

- Create `src/shared/hooks/game-room/use-match-vs-trigger.ts`:
  - Handles `hasShownVsModalRef`, `presentVsDialog`, profile resolution (player X vs O), and `onFinish` callback to start game.

### Step 3: Extract Opponent Disconnect Sub-Hook

- Create `src/shared/hooks/game-room/use-opponent-disconnect.ts`:
  - Listens to `isOpponentOnline`, `isGameStarted`, `isGameOverRef`.
  - Pops `showResultDialog(..., "opponent_left")` when an active opponent drops connection.

### Step 4: Streamline `use-game-room.ts`

- Assemble the modularized hooks and utilities in `use-game-room.ts`.
- Ensure clean exports and type safety (`GameType` enum).
- Total lines reduced from 332 to < 120 lines.

### Step 5: Verification & Quality Assurance

- Run `bunx tsc --noEmit` to verify type safety.
- Run `bun test` to guarantee 100% test pass rate across all suites.
