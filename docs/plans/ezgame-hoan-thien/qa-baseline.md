# QA Baseline

Snapshot `98d959e`, branch `Kaitou/ez-qa`, 2026-12-24. Lead QA. No product code was changed.

**Status: complete for what this build can show.** Commands, all pages, all nine game rooms and seven screen sizes are done. Playing the eight games other than billiards is not covered.

Environment: Windows 11, Bun 1.4.2, Node 24.16.0, Next.js 16.3.4, TypeScript 5.9.3. Free RAM moved between 0.8 and 5.3 GB, so durations are not a performance baseline.

## 1. Commands

| Check                                                       | Command                                      | Exit  | Result                                                     | Time |
| ----------------------------------------------------------- | -------------------------------------------- | ----- | ---------------------------------------------------------- | ---- |
| Install                                                     | `bun install --frozen-lockfile`              | 0     | 519 packages, lockfile unchanged                           | 88 s |
| Lint                                                        | `bun run lint`                               | **1** | **60 errors, 69 warnings**                                 | 27 s |
| Type check                                                  | `bunx tsc --noEmit`                          | 0     | No errors; test files are excluded                         | 15 s |
| Type check of tests, repo as it is                          | temporary config                             | **2** | 26 errors: 17 files cannot find `bun:test` types, 9 others | 8 s  |
| Type check of tests, with Bun types from a temporary folder | temporary config                             | **2** | **10 errors in 2 files**                                   | -    |
| Format                                                      | `bun run format:check`                       | **1** | **347 files**                                              | 25 s |
| Format, ignoring line endings                               | `bunx prettier --check --end-of-line auto .` | **1** | **15 files**                                               | -    |
| Tests                                                       | `bun test`                                   | 0     | 175 pass, 0 fail, 17 files, 4975 assertions                | 3 s  |
| Build                                                       | `bun run build`                              | 0     | 13 routes, all rendered on demand                          | 59 s |

- Build ran after the new files under `tests/` were added. It needs no Supabase settings. Whether it works without internet for Google Fonts was not checked.
- The temporary type-check config extended `tsconfig.json`, included `src/**/*.test.ts`, and was deleted. The second run also included `tests/**/*.ts`, which had no errors.

### Lint errors by rule

| Rule                                      | Errors |
| ----------------------------------------- | ------ |
| `react-hooks/refs`                        | 20     |
| `react-hooks/preserve-manual-memoization` | 17     |
| `react-hooks/set-state-in-effect`         | 17     |
| `react-hooks/immutability`                | 3      |
| `@typescript-eslint/no-empty-object-type` | 3      |

Warnings: 54 unused variables, 15 hook dependencies. First error reported:

```text
src/features/animal-chess/pages/animal-chess-play-page.tsx
  91:3  error  Error: Cannot access refs during render  react-hooks/refs
```

Files with the most errors: `chess-play-page.tsx` (7), `animal-chess-play-page.tsx` (7), `use-word-duel-game.ts` (6), `use-game-room.ts` (5), `xiangqi-play-page.tsx` (4), `avatar.tsx` (4).

### Type errors in tests

```text
src/features/bida/utils/bida-rules.test.ts(9,14): error TS2345: Argument of type '{ id: number; x: number; y: number; isPocketed: false; type: any; }' is not assignable to parameter of type 'BidaBall'.
src/features/bida/utils/bida-rules.test.ts(14,24): error TS2339: Property 'CUE_BALL' does not exist on type 'typeof BidaBallType'.
src/features/bida/utils/bida-rules.test.ts(61,9): error TS2561: Object literal may only specify known properties, but 'totalCollisions' does not exist in type 'SimulationStepResult'.
src/features/werewolf/utils/werewolf-rules.test.ts(1169,28): error TS2769: No overload matches this call.
```

`bida-rules.test.ts` has 9 errors at lines 9, 14, 18, 27, 36, 61, 81, 107 and 137. The other file has 1.

### Format

`[warn] .agents/rules/button-rules.md` is the first of 347 files. Git stores the text files with LF, but `core.autocrlf=true` checks them out with CRLF, which Prettier rejects. The 15 files that really differ: 2 Werewolf documents, `pnpm-lock.yaml`, `LICENSE-SOUNDS.md`, `bida-scoreboard.tsx`, 4 lobby files, 4 shared components, `use-game-room.ts`, `sound-effects.ts`.

## 2. Browser baseline

Production build of `98d959e` on port 3110, no Supabase settings, Aside, English.

| Page                                                                       | Result                                                                                                                                                                                                |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Lobby, about                                                               | Open. No console error or warning                                                                                                                                                                     |
| Not-found page                                                             | Opens with the expected status 404                                                                                                                                                                    |
| Room dialog (create, join), search dialog                                  | Open from inside the page. A link with `?dialog=...` opens nothing on a fresh load: Q-10                                                                                                              |
| Caro                                                                       | Opens, waits for an opponent, cells disabled. No grid: Q-01                                                                                                                                           |
| Chess, Xiangqi, Animal Chess, Billiards, Word Duel, Word Grid, Vocab Blitz | Open, header "Offline", scoreboard "Waiting...", board visible, input disabled. No console error or warning                                                                                           |
| Werewolf                                                                   | Opens and explains "Realtime is not configured, so multiplayer cannot start". The room request returns 404 for a room that was never created                                                          |
| Playing a match in any game                                                | **Blocked**: a match starts only when a second player joins, and this build has no realtime service. Two-client billiards belongs to the separate BIDA-00 check. The other eight games are not played |

Aside does not expose uncaught exceptions; a deliberate one was missing from its log. "No console error" covers console messages, failed requests and HTTP errors only. Every page was viewed in screenshots at 390x844, 1366x768 and 640x360.

The browser recolours light pages, so black chess pieces first looked white. All nine rooms and the lobby were repeated at 390x844 with that turned off for the page; piece colours are right and Q-01 remains. Some shots caught the colour change half way, so fine contrast is not judged.

## 3. Responsive baseline

Pixels. "WxH" is the board or dialog. "Cut" is what no scrolling can reveal. "Below" is what lies under the first screen. No page overflows horizontally at any size.

| Page         | 360x640      | 390x844      | 768x1024    | 1366x768                             | 1920x1080   | 640x360                               | 844x390                               | Resize, rotation |
| ------------ | ------------ | ------------ | ----------- | ------------------------------------ | ----------- | ------------------------------------- | ------------------------------------- | ---------------- |
| lobby        | scrolls 710  | scrolls 607  | scrolls 187 | scrolls 535                          | scrolls 223 | scrolls 1884                          | scrolls 922                           | kept             |
| about        | scrolls 1428 | scrolls 1111 | scrolls 554 | scrolls 841                          | scrolls 529 | scrolls 1273                          | scrolls 1169                          | kept             |
| not-found    | fits         | fits         | fits        | fits                                 | fits        | scrolls 6                             | fits                                  | kept             |
| room-create  | 354x527      | 385x527      | 448x519     | 448x534                              | 448x545     | 448x324                               | 448x351                               | kept             |
| room-join    | 354x293      | 385x293      | 448x285     | 448x302                              | 448x302     | 448x285                               | 448x285                               | kept             |
| search       | 354x436      | 385x558      | 560x447     | 560x451                              | 560x451     | 560x324                               | 560x351                               | kept (see note)  |
| caro         | 338x429      | 369x459      | 540x629     | 540x636, scoreboard cut 76           | 540x636     | 540x629, scoreboard cut 94, 337 below | 540x629, scoreboard cut 94, 307 below | kept             |
| chess        | 338x338      | 369x369      | 540x540     | 540x540, scoreboard cut 28           | 540x540     | 540x540, scoreboard cut 94, 248 below | 540x540, scoreboard cut 94, 218 below | kept             |
| xiangqi      | 338x379      | 369x413      | 540x604     | 540x604, scoreboard cut 60           | 540x604     | 540x604, scoreboard cut 94, 312 below | 540x604, scoreboard cut 94, 282 below | kept             |
| animal-chess | 338x426      | 369x465      | 560x708     | 560x707, scoreboard cut 97, 11 below | 560x707     | 560x708, scoreboard cut 94, 416 below | 560x708, scoreboard cut 94, 386 below | kept             |
| bida         | 338x264      | 369x282      | 720x484     | 720x488                              | 720x488     | 610x421, 231 below                    | 720x484, 264 below                    | kept             |
| werewolf     | scrolls 229  | scrolls 25   | fits        | fits                                 | fits        | scrolls 196                           | scrolls 166                           | kept             |
| word-duel    | 338x364      | 369x364      | 540x364     | 540x368                              | 540x368     | 540x364, scoreboard cut 94, 72 below  | 540x364, scoreboard cut 94, 42 below  | kept             |
| word-grid    | 338x402      | 369x433      | 540x604     | 540x608, scoreboard cut 62           | 540x608     | 540x604, scoreboard cut 94, 312 below | 540x604, scoreboard cut 94, 282 below | kept             |
| vocab-blitz  | 338x74       | 369x74       | 540x74      | 540x79                               | 540x79      | 540x74                                | 540x74                                | kept             |

"Kept" means that page and board content survived all seven sizes without a reload, and the last layout equals a fresh load. For search, one run matched and the last one caught the fresh dialog 11 px wider, during its opening animation. No match was running; rotation during a match is not covered here.

Controls smaller than 44 px, board cells excluded:

| Page         | 390x844 | 1366x768 | Smallest at 390x844    | Smallest board button |
| ------------ | ------- | -------- | ---------------------- | --------------------- |
| lobby        | 6 of 6  | 11 of 11 | About 36x16            | -                     |
| about        | 8 of 8  | 13 of 13 | ← Back to Lobby 119x20 | -                     |
| not-found    | 2 of 2  | 2 of 2   | Back to Lobby 166x20   | -                     |
| room-create  | 9 of 9  | 9 of 9   | BUTTON 34x20           | -                     |
| room-join    | 5 of 5  | 5 of 5   | Close 28x28            | -                     |
| search       | 0 of 11 | 0 of 11  | -                      | -                     |
| caro         | 3 of 3  | 6 of 6   | #QATEST 74x28          | 23                    |
| chess        | 3 of 3  | 6 of 6   | #QATEST 74x28          | -                     |
| xiangqi      | 3 of 3  | 6 of 6   | #QATEST 74x28          | -                     |
| animal-chess | 3 of 3  | 6 of 6   | #QATEST 74x28          | -                     |
| bida         | 4 of 4  | 7 of 7   | #QATEST 74x28          | -                     |
| werewolf     | 3 of 3  | 6 of 6   | #QATEST 74x28          | -                     |
| word-duel    | 3 of 3  | 6 of 6   | #QATEST 74x28          | 32                    |
| word-grid    | 3 of 3  | 6 of 6   | #QATEST 74x28          | 32                    |
| vocab-blitz  | 3 of 3  | 6 of 6   | #QATEST 74x28          | -                     |

Werewolf and Vocab Blitz show only their waiting screens, so their playing screens are **not measured**. Safe areas, a moving browser bar and a real phone are **not covered**.

## 4. Defects

Severity: blocking, major, minor. Defects already listed in `inventory.md` were not retested and are not repeated.

### Q-01 Caro board shows no grid and is not square: major

- Steps: open `/play/caro/QATEST?role=HOST`.
- Expected: a square 15x15 board with visible lines.
- Actual: an empty brown panel. Seen in the light and dark themes at 390x844, 1366x768 and 640x360. The computed cell border is `none`, 0 px, in both themes, so the browser's recolouring is not the cause.
- The board is not square at any of the seven sizes: 338x429, 369x459, 540x629 and 540x636.
- Likely cause, from code only: `caro-cell.tsx` adds `border-r border-b` to the `ghost` variant of `Button`, which contains `border-none`. The extra height probably comes from inline-level buttons inside block wrappers.
- Role: FE, with UI.

### Q-02 Lint fails: major

- Steps: `bun run lint`. Expected: exit 0. Actual: exit 1 with 60 errors, 57 of them from React hook rules.
- The completion gate cannot pass until this is fixed. Five errors are in `use-game-room.ts`, which every game uses.
- Role: FE; GAME for billiards files.

### Q-03 Billiards rule tests use fields that do not exist: major

- Steps: type check the test files with Bun types.
- Expected: no errors. Actual: 9 errors in `bida-rules.test.ts`. `BidaBallType.CUE_BALL` is undefined when the test runs, and balls lack `vx`, `vy`, `radius` and `color`.
- Effect: the tests pass on data the game never produces.
- Role: GAME.

### Q-04 Test files are never type-checked: major

- Steps: `bunx tsc --noEmit`. Expected: tests included. Actual: `tsconfig.json` excludes them and the repo has no Bun types, so Q-03 stayed hidden.
- Role: GAME (FND-01).

### Q-05 One Werewolf test has a type error: minor

- Actual: `werewolf-rules.test.ts` line 1169, TS2769: `executioner?.executionerTargetId` may be undefined, which the assertion type does not accept.
- Role: GAME.

### Q-06 Format check fails on Windows: minor

- Steps: check out on Windows with `core.autocrlf=true`, run `bun run format:check`.
- Expected: exit 0. Actual: 347 files. Most are only line endings; there is no `.gitattributes`. 15 files differ in content.
- Role: FE. Fix in its own commit to avoid conflicts with current work.

### Q-07 Game cards in the lobby cannot be used with a keyboard: major

- Steps: open the lobby and press Tab until focus leaves the page, or list the buttons and links in it.
- Expected: every game can be reached and opened.
- Actual: none of the game cards is a button or link. `game-card.tsx` puts `onClick` on a plain `div` with no role or tab stop. Found by listing controls and reading the code; no screen reader was used.
- Role: FE.

### Q-08 Scoreboard cut off and unreachable on short screens: major

- Steps: open a game room at 1366x768, 640x360 or 844x390.
- Expected: names, turn and clock are visible, or can be scrolled to.
- Actual at 1366x768: 28 px of 102 are cut in Chess, 60 in Xiangqi, 62 in Word Grid, 76 in Caro, 97 in Animal Chess. On landscape phones 94 of 98 px are cut in these games and in Word Duel. Scrolling cannot reveal them.
- Boards also end 72 to 416 px below the screen on landscape phones, Billiards 231 to 264 px. Vocab Blitz is not affected while waiting.
- Known in general in `inventory.md`; these are the numbers. Role: FE, UI (FND-03).

### Q-09 Controls below 44 px on every page except search: major

- Actual: header buttons are 28 to 34 px, the "About" link is 16 px high, and Caro cells are 21 px at 360x640 and 23 px at 390x844. See section 3.
- Expected: 44x44 px for controls. A 15x15 board cannot reach that on a phone, so Caro needs another way to confirm a cell; that is a question for the BA.
- Role: FE, UI (FND-03).

### Q-10 A link to a dialog opens nothing: major

- Steps: open `/?dialog=room&game=bida&tab=join` or `/?dialog=search` in a new tab.
- Expected: the dialog opens, because the app writes these addresses itself.
- Actual: only the lobby shows, for all three addresses tried. The same address works through browser history.
- Likely cause, from code: `<Updater />` comes before the page in `providers/index.tsx`, so its effect dispatches the dialog before `header-search-button.tsx` has registered a handler, and nothing repeats it.
- Role: FE.

### Q-11 Dialogs are not announced as dialogs: major

- Steps: open any dialog and inspect it. Expected: `role="dialog"`, `aria-modal` and a name. Actual: `src/` contains no `role="dialog"`, and the portal renderer adds none. Found in code only.
- Role: FE.

## 5. New test foundation

| Item                                          | State                                             |
| --------------------------------------------- | ------------------------------------------------- |
| Self-play runner and Caro proof, `tests/sim/` | 8 tests pass; 300 matches at 15x15 and 500 at 6x6 |
| Local realtime server, `tests/support/`       | 1 test passes with real Supabase clients          |
| Responsive script, `tests/e2e/`               | All five groups completed                         |
| Billiards test plan                           | 159 cases for AC-01 to AC-92                      |

`bun test tests`: 9 pass, 0 fail. ESLint on `tests/` and Prettier on the new files: clean. A type check with Bun types finds no error in the unit tests; the 10 old errors in `src/` remain.

Two limits of the first runs: the dialog group measured the lobby, because of Q-10, until the script was made to open the dialog and to fail without one. The first runner attempt timed out at 5 s with 1.2 GB of RAM free; the match count was kept and the timeout of the two long series raised to 30 s.

## 6. Not covered

- Playing Caro, Chess, Xiangqi, Animal Chess, Werewolf, Word Duel, Word Grid and Vocab Blitz. They need several clients on a build with the local realtime server.
- The real Supabase service, real phones, browsers other than Aside, Vietnamese and Japanese text, and exact contrast.
- Rotation during a match, and dialogs that appear only during a match.
