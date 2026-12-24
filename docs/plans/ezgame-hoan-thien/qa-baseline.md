# QA Baseline

Snapshot `98d959e`, branch `Kaitou/ez-qa`, 2026-12-24. Lead QA. No product code was changed.

**Status: incomplete.** The command baseline is finished. The browser and responsive baselines are not run, except for one Caro page. Reason: the machine was yielded to other teams.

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

Production build served on port 3110, no Supabase settings, Aside.

| Page                                                                                 | Result                                                                                                                                                                        |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Caro room, 390x844, dark                                                             | Opened. Header shows "Offline", scoreboard shows "Waiting...". No error in the console log. All cells disabled. Playing is **blocked: no realtime service**. Defect Q-01 seen |
| Lobby, about                                                                         | Loaded once during tool checks, no error in the console log. Layout and behaviour **not run**                                                                                 |
| Not-found page, lobby dialogs                                                        | **Not run**: machine yielded to other teams                                                                                                                                   |
| Chess, Xiangqi, Animal Chess, Billiards, Werewolf, Word Duel, Word Grid, Vocab Blitz | **Not run**: machine yielded to other teams                                                                                                                                   |
| Playing any game                                                                     | **Not run**: needs two clients and a realtime service                                                                                                                         |

Aside does not expose uncaught exceptions; a deliberate one was missing from its log. "No error" above covers console messages only.

## 3. Responsive baseline

| Page                              | 360x640 | 390x844                 | 768x1024 | 1366x768 | 1920x1080 | 640x360 | 844x390 | Rotation |
| --------------------------------- | ------- | ----------------------- | -------- | -------- | --------- | ------- | ------- | -------- |
| Caro                              | not run | seen once, not measured | not run  | not run  | not run   | not run | not run | not run  |
| Lobby, about, not-found           | not run | not run                 | not run  | not run  | not run   | not run | not run | not run  |
| Dialogs: create, join, search     | not run | not run                 | not run  | not run  | not run   | not run | not run | not run  |
| Chess, Xiangqi, Animal Chess      | not run | not run                 | not run  | not run  | not run   | not run | not run | not run  |
| Billiards, Werewolf               | not run | not run                 | not run  | not run  | not run   | not run | not run | not run  |
| Word Duel, Word Grid, Vocab Blitz | not run | not run                 | not run  | not run  | not run   | not run | not run | not run  |

Reason for every cell: machine yielded to other teams. Rotation during a match also needs two clients. The script is written but has not completed a run.

## 4. Defects

Severity: blocking, major, minor. Defects already listed in `inventory.md` were not retested and are not repeated.

### Q-01 Caro board shows no grid and is not square: major

- Steps: open `/play/caro/QATEST?role=HOST` at 390x844 in the dark theme.
- Expected: a square 15x15 board with visible lines.
- Actual: an empty brown panel about 364 px wide and 456 px high. The 225 cells exist in the page but have no visible lines, so a player cannot see where a move goes.
- Likely cause, from code only: `caro-cell.tsx` adds `border-r border-b` to the `ghost` variant of `Button`, which contains `border-none`. The border has a width but no style. The extra height probably comes from inline-level buttons inside block wrappers, which adds line spacing to each row.
- Seen once, in one theme and size. Repeat in the light theme and other sizes.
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

## 5. New test foundation

| Item                                          | State                                                               |
| --------------------------------------------- | ------------------------------------------------------------------- |
| Self-play runner and Caro proof, `tests/sim/` | 8 tests pass in 1.3 s; 300 matches at 15x15 and 500 at 6x6          |
| Local realtime server, `tests/support/`       | 1 test passes with real Supabase clients; not yet used by two pages |
| Responsive script, `tests/e2e/`               | Written, **not run to completion**                                  |
| Billiards test plan                           | 135 cases for AC-01 to AC-84; none run                              |

The first runner attempt timed out at 5 s with 1.2 GB of RAM free. The adapter was made faster, the match count was kept, and the timeout for the two long series was raised to 30 s.

After these test results, Prettier reformatted some of the new files. Lint, tests and type check were **not repeated** on the formatted files, and lint was never run on `tests/`.

## 6. Next steps

1. With at least 3 GB free: `bun test tests`, lint and type check on the new files.
2. `bun run build`, then `bunx next start -H 127.0.0.1 -p 3110`.
3. `bun tests/e2e/run-responsive.mjs site`, then `dialogs`, `board`, `board2`, `words`; fill in sections 2 and 3, and view a screenshot of each page.
4. Repeat Q-01 in both themes.
5. Build once against the local realtime server and open each two-player game in two tabs. Results will be marked "not verified against the real service".
