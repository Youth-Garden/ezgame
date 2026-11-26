# Plan: Apply Absolute-Centered Layout & Fix Scoreboard Responsive Overflow in English Games

## 1. Problem & Context

User observed:

- "sao mấy game tiếng anh chưa vậy phải xài chung layout chứ nhỉ và nó cũng bị lỗi responsive phần scoreboard chỉnh luôn cho các game tiêng anh đi"
- 3 English learning games:
  1. `Word Duel` (`word-duel-play-page.tsx`)
  2. `Word Grid` (`word-grid-play-page.tsx`)
  3. `Vocab Blitz` (`vocab-blitz-play-page.tsx`)
- In the screenshots:
  1. **Layout issue**:
     - The English games were still using the old `<main className="flex-1 flex flex-col items-center justify-start p-2 sm:p-6 w-full">` with static in-flow scoreboard (`<div className="mb-4 w-full">`), causing the game arena to NOT be centered and not sharing the unified layout standard!
  2. **Scoreboard responsive issue on mobile**:
     - `WordGridScoreboard`: Badge renders `{scores[myRoleKey] ?? 0} pts ({claimedCount[myRoleKey] ?? 0} tiles)` inside `<Badge>`. On mobile (~375px width), this long string + Player Name + Avatar causes badge or text overflow, truncating or wrapping clumsily in `GameScoreboard.Left` and `Right`!
     - `WordDuelScoreboard` & `VocabBlitzScoreboard`:
       - Missing `size="sm"` on `GameScoreboard.Left` and `Right`.
       - Score badge needs compact font size on mobile (`text-[10px] sm:text-xs px-1.5 sm:px-2`).
       - On `WordGridScoreboard`: Shorten badge on mobile:
         ```tsx
         {scores[myRoleKey] ?? 0} pts <span className="hidden sm:inline">({claimedCount[myRoleKey] ?? 0} tiles)</span>
         ```
         or `{scores[myRoleKey] ?? 0} pts · {claimedCount[myRoleKey] ?? 0}t` so it never overflows.
       - Max width truncation on player name in `player-avatar.tsx` or scoreboard slots.

## 2. Technical Architecture & File Changes

### A. Apply Standard Centered Layout to English Game Play Pages

In:

- `src/features/word-duel/pages/word-duel-play-page.tsx`
- `src/features/word-grid/pages/word-grid-play-page.tsx`
- `src/features/vocab-blitz/pages/vocab-blitz-play-page.tsx`

Update `<main>` structure to match the unified standard:

```tsx
<main className="flex-1 relative w-full overflow-hidden p-2 sm:p-4 flex items-center justify-center">
  <div className="relative w-full max-w-[540px] flex flex-col items-center justify-center">
    {/* Scoreboard HUD: Anchored directly above GameBoard without shifting board center */}
    <div className="absolute bottom-full mb-2 sm:mb-3 w-full left-0 right-0">
      <GameActionBar
        canSurrender={Boolean(isOpponentOnline && !winner)}
        onSurrender={promptSurrender}
        maxWidthClass="w-full"
        className="hidden sm:flex mb-2"
      />
      {/* Scoreboard Component */}
    </div>

    {/* Game Arena / GameBoard centered mathematically */}
    <GameBoard gameType={...}>
      ...
    </GameBoard>
  </div>
</main>
```

### B. Fix Scoreboard Responsive Overflow

1. `src/features/word-grid/components/word-grid-scoreboard.tsx`:
   - Pass `size="sm"` to `<GameScoreboard.Left size="sm">` and `<GameScoreboard.Right size="sm">`.
   - Update Badge text:
     ```tsx
     <Badge
       variant="subtle"
       size="sm"
       className="font-mono text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5"
     >
       {scores[myRoleKey] ?? 0} pts{" "}
       <span className="hidden sm:inline">
         ({claimedCount[myRoleKey] ?? 0} tiles)
       </span>
     </Badge>
     ```
2. `src/features/word-duel/components/word-duel-scoreboard.tsx`:
   - Pass `size="sm"` to `<GameScoreboard.Left size="sm">` and `<GameScoreboard.Right size="sm">`.
   - Badge font size: `text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5`.
3. `src/features/vocab-blitz/components/vocab-blitz-scoreboard.tsx`:
   - Pass `size="sm"` to `<GameScoreboard.Left size="sm">` and `<GameScoreboard.Right size="sm">`.
   - Badge font size: `text-[10px] sm:text-xs font-bold px-1.5 sm:px-2 py-0.5`.

## 3. Design System & Constraints

- Keep standard `<Button>` components.
- Zero mock elements or raw buttons.
- No git commits or pushes.

## 4. Instructions for Builder Agent

1. Call `aki__akidevrule_context` first.
2. Update the 3 scoreboard components to use `size="sm"` and compact responsive badge formatting.
3. Update `word-duel-play-page.tsx`, `word-grid-play-page.tsx`, `vocab-blitz-play-page.tsx` to the unified absolute-centered layout.
4. Test and verify build.
