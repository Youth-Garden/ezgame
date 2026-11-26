# Refactoring Plan: Modular Game Rules Sub-components and Component Size Enforce

## 1. Context & Objectives

- **Problem**: `src/shared/components/game-rules-dialog.tsx` reached ~650 lines because it bundles rule descriptions, piece showcases, visual diagrams, and translations for all 7 games (Xiangqi, Caro, Bida, Animal Chess, Chess, Word Duel, Word Grid Clash, Vocab Blitz) inside a single component with inline conditional rendering.
- **Rules & Constraints**:
  - Enforce the 300-line limit for React components (from declaration to end).
  - Decompose monoliths into cohesive, domain-specific sub-components using switch/case or registry dispatch.
  - Zero decorative emojis in plans and documentation. All plans in English.
  - No changes without user review when planning a refactoring phase.

## 2. Identified Files for Refactoring

1. **`src/shared/components/game-rules-dialog.tsx`** (650 lines -> ~80 lines)
   - Split out game-specific rules into dedicated sub-components under `src/shared/components/game-rules/`:
     - `xiangqi-rules-content.tsx`
     - `caro-rules-content.tsx`
     - `bida-rules-content.tsx`
     - `animal-chess-rules-content.tsx`
     - `chess-rules-content.tsx`
     - `word-duel-rules-content.tsx`
     - `word-grid-rules-content.tsx`
     - `vocab-blitz-rules-content.tsx`
     - `index.ts` (registry mapping GameType to the respective content component via switch/case or map lookup).
2. **`src/features/lobby/components/room-selection-dialog.tsx`** (460 lines -> sub-components for create-room tab and join-room tab)
   - Extract `create-room-view.tsx` and `join-room-view.tsx` into `features/lobby/components/room-selection/`.
3. **`src/features/lobby/components/game-search-dialog.tsx`** (357 lines)
   - Extract search item rows or sections (`search-game-item.tsx`, `search-profile-item.tsx`).
4. **`src/features/bida/components/bida-table.tsx`** (437 lines)
   - Separate canvas overlay controls / cue stick renderer from table rail physics renderer.

## 3. Detailed Step-by-Step Execution Plan

### Step 1: Game Rules Dialog Decomposition

- Create directory `src/shared/components/game-rules/`.
- Extract individual rule view components:
  - `XiangqiRulesContent`: Palace rules, piece movement list, flying general, checkmate/stalemate.
  - `CaroRulesContent`: Wood birch cell preview, 5-in-a-row winning showcase, blocking rules.
  - `BidaRulesContent`: Solid/stripe ball groups using `BidaBallItem`, 8-ball and scratch rules.
  - `AnimalChessRulesContent`: 8-tier animal hierarchy with `AnimalPieceView`, river/trap/den cards.
  - `ChessRulesContent`: 6 chess pieces with wooden square frame, castling/promotion/en passant.
  - `WordDuelRulesContent`: Visual word chain arrow layout, dictionary validation rules.
  - `WordGridRulesContent`: 3x3 interactive-style letter matrix, 8-direction drag rules.
  - `VocabBlitzRulesContent`: Fast-paced quiz timing and scoring mechanics.
- In `game-rules-dialog.tsx`:
  - Retain only dialog shell (`Dialog`, `DialogContent`, `DialogHeader`, `DialogTitle`, footer close button).
  - Render content using a clean switch statement or component map:
    ```tsx
    function renderRulesContent(gameType: GameType | string) {
      switch (gameType) {
        case GameType.XIANGQI:
        case "xiangqi":
          return <XiangqiRulesContent />;
        case GameType.CARO:
        case "caro":
          return <CaroRulesContent />;
        ...
      }
    }
    ```
  - Total line count drops from 650 to ~80 lines.

### Step 2: Room Selection Dialog Decomposition

- Split `src/features/lobby/components/room-selection-dialog.tsx` (460 lines):
  - Extract `RoomCreateTabContent` (room name, password input, max players, game mode switches).
  - Extract `RoomJoinTabContent` (6-digit room code input keypad/grid).
  - Keep `RoomSelectionDialog` as the orchestrator under 150 lines.

### Step 3: Game Search Dialog Refactoring

- In `src/features/lobby/components/game-search-dialog.tsx` (357 lines):
  - Extract keyboard navigation & list item rendering into `search-results-list.tsx`.

### Step 4: Verification & Quality Assurance

- Run `bun test` to guarantee 0 regressions across all 50 unit tests.
- Verify line counts across all affected files to ensure every component is well under 300 lines.
