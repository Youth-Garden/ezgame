# QA Report: FND-03 (Responsive Play-Page Shell and Touch Targets)

Commit `e4d2228` on `Kaitou/ez-fe` (verified in separate worktree `ez-qa-fnd03` at `e4d2228`, 2026-12-30 by independent QA). Production build served on `http://127.0.0.1:3110` against `tests/support/fake-realtime-server.mjs` (`3111`) and `tests/support/scripted-opponent.mjs` (`3112`). Browser checks ran via `aside repl` with touch emulation (`page.emulate({ viewport, hasTouch: true })`).

**Verdict: Partial (Fail on FND-AC-07 and FND-AC-69 for `Switch` controls).**

- **Q-01 (Caro grid and square cells)**: Pass.
- **Q-08 (Scoreboard visibility and responsive shell across all 7 viewports)**: Pass.
- **Q-09 (44 px touch targets on coarse pointers, FND-AC-07 and FND-AC-69)**: Fail (major on touch) because `Switch` (`role="switch"`) remains `34x20 px` in both the in-game menu sheet (`Toggle Sound`) and the room-create dialog.

## 1. Gate Results (`e4d2228`)

| Check | Result | Details |
| --- | --- | --- |
| `bunx tsc --noEmit` | Pass (exit 0) | 0 type errors |
| `bun test` | Pass (exit 0) | 185 pass, 0 fail across 20 files (5,028 assertions), including `game-board.test.ts` (FND-AC-16) and `button.test.ts` (FND-AC-07/08) |
| `bun run lint` | Interim pass (exit 1) | 60 errors, 64 warnings (at the interim ceiling of 60 errors; 0 new errors introduced vs baseline `98d959e`). Pre-existing errors remain in partially edited play pages and `mobile-room-actions-sheet.tsx` |
| `bun run build` | Pass (exit 0) | Next.js 16.3.4 Turbopack production build succeeded cleanly |

## 2. Play-Page Shell Matrix Results (7 Games x 7 Viewports)

Tested via `tests/e2e/run-shell.mjs` (groups `one`, `two`, `three`, `four`) across `360x640`, `390x844`, `640x360`, `844x390`, `768x1024`, `1366x768`, and `1920x1080` with `pointer: coarse`:

| Game | AC-01 Fits / No Overlap | AC-02 No Scroll | AC-03 Board Size & Skew | AC-04 Side Layout | AC-05 Same Board (14 Resizes) | AC-06 60 px Shorter | AC-07 Touch Controls | AC-09 Corner Cells | AC-12 568x280 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| Caro | Pass | Pass (0/0) | Pass (skew 0, 344-540) | Pass | Pass | Pass | Pass (0 small) | Pass (tapped 4/4, min 21.7 px) | Pass (264x264) |
| Chess | Pass | Pass (0/0) | Pass (skew 0, 344-540) | Pass | Pass | Pass | Pass (0 small) | Pass (tapped 4/4, min 40.6 px) | Pass (264x264) |
| Xiangqi | Pass | Pass (0/0) | Pass (skew 0, matches table 3.3) | Pass | Pass | Pass | Pass (0 small) | Pass (tapped 4/4, min 36.1 px) | Pass* (board 260x286.7, `.game-shell` scrolls 303/280) |
| Animal Chess | Pass | Pass (0/0) | Pass (skew 0, matches table 3.3) | Pass | Pass | Pass* (640x300, 844x330 hit 260 px floor and scroll inside `.game-shell`) | Pass (0 small) | Pass (tapped 4/4, min 44.1 px) | Pass* (board 260x324, `.game-shell` scrolls 340/280) |
| Word Grid | Pass | Pass (0/0) | Pass (skew 0, 344-540) | Pass | Pass | Pass | Pass (0 small) | Pass (tapped 4/4, min 57.6 px) | Pass (264x264) |
| Word Duel | Pass | Pass (0/0) | N/A | Pass | Pass | Pass | Minor (see QA-FND03-03) | N/A | Pass (184x264) |
| Vocab Blitz | Pass | Pass (0/0) | N/A | Pass | Pass | Pass* (640x300 scrolls inside `.game-shell`) | Pass (0 small) | N/A | Pass* (board 178.3x336.7, `.game-shell` scrolls 353/280) |

\* Note: `.game-shell` is the play-page vertical scroll container (`height: 100dvh; overflow-y: auto`). Direct measurement confirmed `scrollHeight > clientHeight` (`overflowY: auto`) on Xiangqi (`303/280`), Animal Chess (`340/280`), and Vocab Blitz (`353/280`) at `568x280`, so all content is reachable by vertical scrolling per FND-AC-12. `tests/e2e/shell-check.js` was updated to measure `.game-shell` scroll height in addition to `document.documentElement`.

## 3. Targeted Checks (Q-01, Q-08, Q-09 / FND-AC-69, FND-AC-08, AC-13, Regressions)

- **Q-01 (Caro grid visibility and squareness)**: Pass. Inspected in both light and dark themes at `640x360`: `gridSize: 325.1x325.1`, `cellSize: 21.7x21.7` (0 px skew), `cellBorder: 0.571429px solid lab(54.3876 14.528 33.5531 / 0.7)` visible in both themes.
- **Q-08 (Scoreboard visibility)**: Pass. Scoreboard stays inside the viewport without overlapping the board or header across all 7 `GameStage` games and all 7 matrix viewports (including `1366x768`, `640x360`, and `844x390`).
- **FND-AC-08 (Mouse button sizes unchanged)**: Pass. Tested on `/` at `1366x768` with `isCoarse: false`: buttons preserve their mouse sizes (34 px / 32.3 px).
- **FND-AC-13 (Dialogs reachable at 640x360)**: Pass for `mobile-room-actions-sheet` (`sheetTop: 56`, `sheetBottom: 304`, all 7 buttons within `[62, 280]`).
- **FND-AC-69 (Touch targets outside game pages)**: Partial/Fail (see defects below). Tested `lobby`, `about`, `not-found`, `room-create`, `room-join`, `search` across all 7 viewports with `pointer: coarse`:
  - `room-join` (0/5 small) and `search` (0/11 small): Pass.
  - Header logo link, About link, and tabs in dialogs now meet 44 px.
  - Closed header dropdown menu items (`Edit Profile`, `Install App`, language options) measure `41.8 px` only because their closed container applies `scale-95 opacity-0 pointer-events-none` (`44 * 0.95 = 41.8`); when open (`scale-100`) they are `44 px` (not a defect).
  - `Switch` (`role="switch"`) in `room-create` and `mobile-room-actions-sheet` is `34x20 px` (defect QA-FND03-01).
  - `not-found` "Back to Lobby" `<a>` element is `166.4x20 px` wrapping a `<Button>` (defect QA-FND03-02).
- **Regression check (`bida`, `werewolf`, `animal-chess` via `run-responsive.mjs board2 --touch`)**:
  - `werewolf`: 0/4 small (portrait), 0/7 small (desktop/landscape), no overflow, content kept across resizes.
  - `bida`: 0 small controls; landscape overflow (`343-362 px` below screen at `640x360`/`844x390`) is pre-existing Q-12 (out of scope for FND-03, planned in BIDA-03/07).

## 4. Defects Found

### QA-FND03-01: `Switch` control is `34x20 px` on coarse pointers (FND-AC-07, FND-AC-69, Q-09) — Major (on touch)

- **Role**: FE / UI
- **Where**: `src/shared/components/ui/switch.tsx`, used in `src/shared/components/mobile-room-actions-sheet.tsx` (`Toggle Sound`) and `src/features/lobby/components/room-selection/game-options-panel.tsx` (`room-create` dialog).
- **Steps to reproduce**:
  1. Emulate coarse pointer (`hasTouch: true`, `360x640` or `640x360`).
  2. Open `/?dialog=room&game=bida&tab=create` or open any play page (`640x360`) and tap the header menu button.
  3. Measure the bounding box of `button[role="switch"]`.
- **Expected**: On coarse pointers, every interactive control outside board cells and letter keys has a touch target of at least `44x44 px` (FND-AC-07 and FND-AC-69).
- **Actual**: `button[role="switch"]` measures `34x20 px` (`Toggle Sound` in menu sheet: `h=20`; `room-create` switch: `34x20`).

### QA-FND03-02: `not-found` "Back to Lobby" `<a>` element is `20 px` high and wraps a `<Button>` (FND-AC-69) — Minor

- **Role**: FE
- **Where**: `src/app/not-found.tsx`.
- **Steps to reproduce**: Open `/qa-missing-page` at `360x640` with `pointer: coarse` and measure `a[href="/"]`.
- **Expected**: Interactive link control is at least `44x44 px` and does not nest `<button>` inside `<a>`.
- **Actual**: `a[href="/"]` measures `166.4x20 px` (inline anchor wrapping a `<Button>`). Note: removing button-inside-link is already scheduled in FND-06, which will also resolve the anchor hit box if styled as a link button.

### QA-FND03-03: `WordInputBar` trailing buttons exceed `pr-28` padding on coarse pointers (FND-AC-07) — Minor

- **Role**: FE / UI
- **Where**: `src/features/word-duel/components/word-input-bar.tsx`.
- **Steps to reproduce**: Open `/play/word-duel/<CODE>?role=HOST` with a second player under `pointer: coarse` and inspect `<Input>` (`pr-28` = 112 px) and its `rightElement` (`Toggle on-screen keyboard` + `Send`).
- **Expected**: Trailing buttons do not overlap the editable text area of the input.
- **Actual**: Both buttons expand to 44 px+ on coarse pointers (combined width ~125 px > 112 px `pr-28`), causing the left button to overlap the right edge of the input's text box.

## 5. Not Run

| Criterion | Reason |
| --- | --- |
| FND-AC-10 (notch / home bar safe areas) | Requires a physical phone; desktop emulation reports `env(safe-area-inset-*) = 0` |
| FND-AC-11 (on-screen phone keyboard in Word Duel) | Requires a physical phone |
| FND-AC-14 (maximum captured pieces in scoreboard) | Verified `h-[72px]` container lock in `GameStage`; live match with maximum captured pieces not simulated |
| FND-AC-15 (installed PWA rotation) | Requires a physical phone |
| Real Supabase Realtime | No Supabase credentials in this workspace; verified with `tests/support/fake-realtime-server.mjs` |
