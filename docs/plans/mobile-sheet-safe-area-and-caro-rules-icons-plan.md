# Implementation Plan: Fix Mobile Bottom Sheet Clipping & Restore Authentic 2D/3D Caro Mark Tokens in Rules Guide

## 1. Overview & Analysis of Issues

Based on the screenshot (`uploaded_media_1795520148353.png`):

1. **Mobile Bottom Sheet Bottom-Clipping (`Understand` button cutoff)**:
   - In `GameRulesDialog` (`src/shared/components/game-rules-dialog.tsx`), `<DialogContent className="sm:max-w-xl max-h-[85vh] overflow-y-auto">` is used.
   - On mobile, `DialogContent` defaults to bottom-sheet style (`rounded-t-3xl rounded-b-none max-h-[92vh]`).
   - However, because the primary action button (`Understand`) is positioned at the bottom of the scroll container without safe-area padding (`env(safe-area-inset-bottom)`) or bottom padding offset, the button collides with the device home indicator bar / screen edge and gets truncated/obscured (`pb-8 sm:pb-6` is disabled when custom padding or max-h is passed).
   - In `portal-renderer.tsx`, mobile positioning uses `items-end sm:items-center`. The bottom sheet needs `pb-[max(1.5rem,env(safe-area-inset-bottom))]` and a sticky or clearly padded footer so action buttons are never cut off.

2. **Weird / Missing Caro Piece Icons in Game Rules**:
   - In `CaroRulesContent` (`src/shared/components/game-rules/caro-rules-content.tsx`), `CaroPieceMark` uses tiny fixed sizes (`size="md"` / `size="sm"`), but the container div has fixed dimensions `w-10 h-10` with a dark wood background.
   - In the image, the piece markers appear as tiny, distorted, or missing wood blocks with a faint blue cross and pink dot, which does not look like clean, authentic Caro pieces (Blue X / Red O).
   - `CaroPieceMark` should render high-fidelity, crisp, centered X and O marks (using crisp 2.5D vectors or clear typography / SVG tokens) with proper dimensions and contrast so Player X and Player O are immediately recognizable.

---

## 2. Target Files & Proposed Architectural Solutions

### A. Shared Dialog/Sheet Mobile Bottom Safety (`src/shared/components/ui/dialog.tsx` & `game-rules-dialog.tsx`)

- In `DialogContent`:
  - Add native safe area padding support on mobile bottom sheets: `pb-[max(1.5rem,env(safe-area-inset-bottom))]`.
  - In `GameRulesDialog`:
    - Ensure the scrollable body is separated from the footer action button:
      - DialogHeader (Sticky or top padded)
      - Scrollable body (`flex-1 overflow-y-auto pr-1`)
      - DialogFooter (`pt-3 pb-2 shrink-0 border-t border-border/40 sm:border-none flex justify-end`)
    - This guarantees the **Understand** button is ALWAYS 100% visible, fully reachable, and never clipped by the bottom of the phone screen or iOS home bar.

### B. High-Contrast Caro Piece Marks in Rules Guide (`src/shared/components/game-rules/caro-rules-content.tsx`)

- In `caro-rules-content.tsx`:
  - Enhance the piece display boxes:
    - Instead of dark Birch wood where small icons disappear, use a dedicated clean tactile tile:
      - Player X: Clear vibrant Cyan-Blue X piece (`<CaroPieceMark value={CaroPlayer.X} size="lg" />` or sharp SVG `<CaroXIcon size={28} className="text-sky-500 stroke-[3]" />`).
      - Player O: Clear vibrant Coral-Rose O piece (`<CaroPieceMark value={CaroPlayer.O} size="lg" />` or sharp SVG `<CaroOIcon size={28} className="text-rose-500 stroke-[3]" />`).
  - In the 5-in-a-row winning showcase:
    - Ensure the 5 winning cells show prominent, centered, recognizable X pieces that stand out distinctly on the wooden showcase strip.

---

## 3. Strict Rules & Constraints

- Component line limits: All files must stay strictly under 300 lines.
- Design System: Use standard `<Button>` variants; no arbitrary inline styling or button class overrides.
- Single Language: Keep translations strictly single language without parenthetical English or emojis.
- Call `aki__akidevrule_context` before modifying files.

## 4. Verification

- `bun test` passes 100% (50/50 unit tests).
- `bunx tsc --noEmit` returns 0 errors.
