# EzGame Backlog

Updated: 2026-12-30. Owner of this file: lead BA. Work happens in `D:/learn/ezgame-team`, branch `ezgame-hoan-thien`, baseline `98d959e`. Defect IDs refer to `inventory.md`.

**Team handover (2026-12-25):** Switched all active roles (BA, FE, GAME, QA) to Antigravity (`--agent antigravity`); old Claude sessions retired. All active team branches have clean working trees with work committed locally (not pushed).

## 1. Definition of done

A work item is done when:

1. Every acceptance criterion passes and QA, not the author, has said so.
2. Rules and simulation are pure functions with tests. Each fixed defect has a test that failed before the fix.
3. `bun run lint`, `bunx tsc --noEmit`, `bun test` and `bun run build` pass, run by QA.
4. Affected screens pass the responsive matrix, both themes, and en, vi, ja, using Aside, with no new console errors.
5. Player-facing text is in the three message files. The matching `docs/` page is updated in English.
6. No unrecorded mock, TODO, or open blocking or major defect.

The goal is done when every item in sections 3 to 7 is done, one full match of each game has been played through Aside, and a clean checkout works by following the README. Anything stuck or unchecked is reported as such.

**Responsive matrix**: 360x640, 390x844 (both also in landscape), 768x1024, 1366x768, 1920x1080. Check: no horizontal overflow, board and essential controls visible, touch targets at least 44 px, safe areas, rotation keeps match state, browser bar resizing, mouse and touch give the same result.

## 2. Already in the project: do not rebuild

- Billiards engine, 2D renderer, aim prediction, spin dialog and physics tests. Fix around them.
- Rules for Caro, Xiangqi, Animal Chess, Werewolf, word validation; `chess.js` for Chess.
- `GameStage`, `GameScoreboard`, `useGameRoom`, `useTurnTimer`, portal system, `ResultDialog`, rules dialogs, shared UI, icon registry.
- Theme, three languages, local profile, PWA guide, licensed sounds, Werewolf bots.

## 3. P0: foundation

Spec for FND-03, FND-02 and FND-05: `foundation/spec.md`.

| Status | Items |
|---|---|
| Done / QA verified | **QA-01 & QA branch** (`Kaitou/ez-qa`, HEAD `348212c`): clean working tree; QA-01 baseline (`98ee151`), BIDA-00 verification and E2E refinements (`2a81e4d`), and touch emulation and play-page shell E2E check (`348212c`) committed. **BIDA-00** (`Kaitou/ez-game-bida`, `2a7f762`): QA verified (pass; defects Q-12 and Q-13 logged in `billiards/qa-report.md` on `Kaitou/ez-qa`, B-05/B-06 refresh placeholders remaining) |
| Code done, waiting for QA | **FND-03** (`Kaitou/ez-fe`, `e4d2228`): done, awaiting QA (play-page shell checks). **BIDA-01** (`ez-game-bida-01`, `f734147`) and **BIDA-02** (`ez-game-bida-02`, `5d7c745`): done, awaiting QA. **BIDA-04a** (`ez-game-bida-04a`, HEAD `5c1cefb`): clean working tree; implementation, legacy rule cleanup, docs, and lint fixes committed (244 bida unit tests passing); remaining: final build/typecheck and QA verification before BIDA-04b |
| In progress | **FND-02** (`ez-fe-fnd02`, HEAD `42bb560`): WIP committed cleanly (`src/shared/lib/realtime/` transport layer with 37/37 unit tests passing, `PlayerPresence` seat fields, lazy Supabase init); remaining: fix TS2322 in `local-room-channel.ts:67`, channel transport tests, wire `use-room-realtime.ts`, UI/store/i18n/docs, Werewolf hooks/bots |
| **Not played by anyone yet** | Caro, Chess, Xiangqi, Animal Chess, Werewolf, Word Duel, Word Grid, Vocab Blitz. A match needs a second client, so this waits for FND-02. Until then no result about play, rotation during a match, or the playing screens of Werewolf and Vocab Blitz exists |
| Tools ready to reuse | FND-01: QA already has a self-play runner and a local realtime server under `tests/`. FND-04: the responsive script has run on all pages (touch emulation and play-page shell E2E check committed at `348212c`); the FPS probe is still to do |
| Written, cases not run | QA-02: 159 cases for AC-01 to AC-92 |
| Spec ready, waiting for the item before it | FND-06 (ready after FND-03), FND-05 (after FND-02), BIDA-06 (ready after BIDA-02), BIDA-05 (after BIDA-04a QA) |
| Todo | Everything else |

| ID | Work | Role | Depends on | Parallel with |
|---|---|---|---|---|
| QA-01 | Baseline: install, lint, type check, tests, build in the team copy, one heavy command at a time. Record existing failures separately from later regressions. | QA | - | FND-01, BIDA-01 |
| QA-02 | Billiards `test-plan.md` from the spec, before UI work is finished | QA | spec | all |
| FND-01 | Test harness: `test`, `test:sim`, `typecheck` scripts; type-check test files; seeded RNG; generic bot-versus-bot runner that enforces a turn limit and saves failing seeds to `tests/seeds/` | GAME | - | QA-01, FND-03 |
| FND-02 | Local realtime transport with BroadcastChannel, including presence, used when Supabase is not configured. Makes two-tab play and testing possible without a service, as README promises. AC: FND-AC-17 to 34 | FE | FND-03 | FND-01, BIDA-01 |
| FND-03 | Responsive shell: scoreboard in normal flow, board bounded by width and height, `dvh`, safe areas, landscape layout, 44 px targets. AC: FND-AC-01 to 16, 69 | UI, FE | - | FND-01, BIDA-01 |
| FND-04 | Aside scripts for the responsive matrix and an FPS probe, stored in `tests/e2e/` | QA | FND-03 | BIDA-02 |
| FND-05 | Shared match flow: start payload in the auto-start path, room options reach the game and meaningless ones are hidden (table below), two-player capacity, surrender and rematch handled once, host-side validation of remote events, timeout agreed by both clients. AC: FND-AC-35 to 62 | FE | FND-02 | BIDA items |
| FND-06 | Lobby and dialogs for keyboard, screen readers and direct links: Q-07, Q-10, Q-11. AC: FND-AC-63 to 68 | FE | FND-03 | FND-02 |
| ICON-01 | One icon wrapper: move the 5 files that import `lucide-react` directly to `<Icons name>` (`werewolf-test-panel.tsx`, `werewolf-chat.tsx`, `image-viewer.tsx`, `ui/dialog.tsx`, `ui/sheet.tsx`); typed names from the registry instead of any string; drop the `import *` fallback after registering every name in use; wrapper sets size, stroke, token colour and an optional accessible label; ESLint `no-restricted-imports` allows icon libraries only in `src/shared/icons/`; keep the Lucide licence notice. Then refine or draw icons behind the wrapper on the same grid and stroke. Small commits, never mixed with other work. D-26 | FE, UI | FND-06 | BIDA-01, BIDA-02 |

FND-02, FND-03 and FND-05 all touch shared files. One FE agent does them in the order FND-03, FND-02, FND-05. FND-06 touches other files, so a second agent can build it beside FND-02; with one agent it comes right after FND-02. It must be done before BIDA-05, which relies on dialog links. Their billiards parts are done in BIDA-03, BIDA-04b and BIDA-07.

Room options per game:

| Game | Turn time | Timeout means defeat | Board size |
|---|---|---|---|
| Caro | Connect | Connect | Connect (12, 15) |
| Billiards | Connect in BIDA-04b; hidden until then | Hide: a timeout is a foul | Hide |
| Xiangqi, Chess, Animal Chess | Connect | Hide: always defeat | Hide |
| Word Duel | Connect | Hide: a timeout costs a life | Hide |
| Word Grid | Connect | Hide: a timeout passes the turn | Hide |
| Vocab Blitz | Connect, as time per question | Hide: no turns | Hide |

Werewolf already reads its options.

### Defects from the QA baseline and verification

Source: `qa-baseline.md` and `billiards/qa-report.md` in the QA branch (`Kaitou/ez-qa`). In the order to fix. Rows for different roles run at the same time:

| Order | ID | Severity | Fix | Role | When |
|---|---|---|---|---|---|
| 1 | Q-03 | Major | `bida-rules.test.ts` uses fields that do not exist. Use real ball and report types | GAME | Done in BIDA-01 (`0dfcaa8`), waiting for QA |
| 2 | Q-01 | Major | Caro board has no visible grid and is not square. Seen in both themes | FE, UI | Fixed in `db20bb1` (FND-03 branch), waiting for QA |
| 3 | Q-08 | Major | Scoreboard cut off on short screens, 28 to 97 px at 1366x768 and 94 px on landscape phones | FE, UI | Done in FND-03 (`Kaitou/ez-fe`, `e4d2228`), waiting for QA. Fully covered by FND-AC-01 to 06 and 12. Billiards: AC-66 and AC-67 in BIDA-03 and BIDA-07 |
| 4 | Q-09 | Major on touch | Controls below 44 px. With a mouse, small controls are intended (FND-AC-08) and not a defect | FE, UI | Done in FND-03 (`Kaitou/ez-fe`, `e4d2228`), waiting for QA. Game pages: FND-AC-07. Lobby, about, not-found, header and tabs: new FND-AC-69. Caro cells: exempt, see CARO-01 and D-31. Billiards buttons: AC-68 |
| 5 | Q-07 | Major | Game cards cannot be reached or opened by keyboard | FE | FND-06, first. New FND-AC-63 |
| 6 | Q-11 | Major | Dialogs and sheets have no dialog role or name; focus does not move into them | FE | FND-06. New FND-AC-66 to 68 |
| 7 | Q-10 | Minor now, major once BIDA-05 needs links | A link to a dialog opens only the lobby | FE | FND-06. New FND-AC-64 and 65. Needed by AC-84 |
| 8 | Q-04 | Major | Add Bun types and type-check test files | GAME | FND-01, after Q-03 |
| 9 | Q-05 | Minor | Type error in `werewolf-rules.test.ts` line 1169 | GAME | FND-01, with Q-04 |
| 10 | Q-02 | Major | 60 lint errors | FE; GAME for billiards rules and engine files | See below |
| 11 | Q-06 | Minor | Add `.gitattributes` with LF; format the 15 files that really differ | FE | Two own commits, when no other branch is open on those files |
| 12 | Q-12 | Major | Billiards does not fit a landscape phone (`844x390`): table starts 170 px from top, pushing lower table and power bar below viewport | GAME, UI | BIDA-03 / BIDA-04a verification and BIDA-07 (AC-66, AC-67); targeted in Wave 2 GAME track |
| 13 | Q-13 | Minor | Hiding the shooter's browser tab during a rolling shot pauses `requestAnimationFrame` and stalls an online match for both players (9 s+) | BA (decided in D-32), GAME, FE | Local catch-up in BIDA-04a (AC-46); online non-stalling settle in BIDA-04b (D-32); eliminated by server authority in BIDA-08 |

**Lint until Q-02 is closed:** an item may not raise the count above 60 errors, and leaves no errors in the files it rewrites. `use-game-room.ts` is cleaned in FND-05, the billiards page and hooks in BIDA-04a and BIDA-04b, each other game in its P2 item. FE clears the rest before BIDA-09. The full gate in section 1 applies again from then on.

## 4. P1: billiards

Spec: `billiards/spec.md`. Contract: `billiards/api-contract.md`. Local play and bot: `billiards/local-play-spec.md`.

| ID | Work | AC | Role | Depends on | Parallel with |
|---|---|---|---|---|---|
| BIDA-00 | The five severe defects, engine unchanged: B-01, B-02, B-03, B-04, B-05 with B-06. Each with a test | 11, 24, 36-37 | GAME | - | QA-01, QA-02, FND-03 |
| BIDA-01 | Pure match state machine and complete rules. Includes the gaps left by BIDA-00: ball in hand after a timeout, four-ball break check, head-string limits, frozen balls, moving the cue ball again, and exact placement limits (the code keeps a margin beyond touching, AC-15). Rules are tested with hand-made shot reports; BIDA-02 makes the engine supply them. Starts with Q-03 | 01-23, 85 | GAME | BIDA-00 | FND-03, FND-02 |
| BIDA-02 | Engine additions: contact report, jaws, frozen balls, spin snapshot, property and hand-calculated tests | 24-35 | GAME | BIDA-01 types | BIDA-03 |
| BIDA-03 | Controls on top of the BIDA-00 input fix: power control, fine adjust (now 0.25 degree, must be 0.1), spin, keyboard, cancel cases. Also: Space does nothing while the spin or any dialog is open; dragging the cue ball again while in hand; a size change or rotation cancels a charge; 44 px billiards buttons on top of the shared sizes from FND-03; split `bida-table-2d.tsx` below 300 lines | 15, 36-45, 47, 52, 68, 83 | UI, FE | BIDA-00, FND-03 | BIDA-01, BIDA-02 |
| BIDA-04a | Match driver: connect the state machine, shot runner and clock to the table. Hidden tab, double release, `GAME_OVER`, a shot that cannot be settled. The caller checks the 60 s absence before `CLAIM_ABANDONED`. Texts for match end reasons, refused positions and a missing pocket call | 12, 14, 23, 46-47, 61, 86 | FE | BIDA-01, BIDA-02, BIDA-03 | BIDA-06, FND-05 |
| BIDA-04b | Online page on the driver and the shared match flow, with turn time from the room; then delete the legacy flow and the old rules. If the shooter reloads during a shot, the other client finishes the shot and sends the settled state (temporary; BIDA-08 makes the server do it) | 23, 78 | FE | BIDA-04a, FND-05 | BIDA-05, BIDA-06 |
| BIDA-05 | Lobby mode choice, setup, solo and shared-device page, resume | 48-52, 84, 87-90 | UI, FE | BIDA-04a, FND-03 | BIDA-06 |
| BIDA-06 | Bot with three levels, seeded; bot-versus-bot runs | 53-59, 91-92 | GAME | BIDA-01, BIDA-02 | BIDA-04a, BIDA-05 |
| BIDA-07 | Visual polish, sound by impact, responsive, performance | 60-73 | UI, FE | BIDA-03, BIDA-04a | BIDA-08 |
| BIDA-08 | Server-decided online play | 74-82 | BE, FE | BIDA-01, BIDA-02 | BIDA-07 |
| CLEAN-01 | Remove Matter.js with the old simulation, and `pnpm-lock.yaml`. Correct the billiards module README, which still describes Matter.js and Three.js. Prove first that nothing uses them. Two separate commits, team copy only | - | GAME | BIDA-01, BIDA-02 | any |
| BIDA-09 | Full QA, exploratory session, fixes | all | QA, all | all above | P2 items |

## 5. P2: unfinished and defective games

Each needs a short spec before it starts. WORD items start only after billiards is done. Rule work (GAME) can run beside billiards UI work.

| ID | Work | Fixes | Role | Depends on |
|---|---|---|---|---|
| WORD-01 | Word Duel: host supplies the starter word, timeouts, surrender, rematch | D-01, D-04 | FE, GAME | FND-05 |
| WORD-02 | Vocab Blitz: shared questions, per-question timeout, winner after both finish | D-02, D-04 | FE, GAME | FND-05 |
| WORD-03 | Word Grid: end condition, guaranteed playable grid, surrender, rematch | D-03, D-04 | GAME, FE | FND-05 |
| WORD-04 | Load dictionaries on demand and off the main thread. Record dataset licences or replace the data | 9.4 MB import | FE | WORD-01 to 03 |
| CHESS-01 | Chess: restore turn and history, agreed timeout | D-05, D-06, D-08 | FE | FND-05 |
| ANIMAL-01 | Animal Chess: same, plus no-move and draw rules | D-05, D-06, D-08, D-09 | GAME, FE | FND-05 |
| XIANGQI-01 | Xiangqi: resync, remote validation, repetition rule | D-07, D-09 | GAME, FE | FND-05 |
| CARO-01 | Caro: remote validation, draw display, two-step placing on small cells by touch (FND-AC-70 to 74, D-31). Board size is connected in FND-05 | D-09, D-10, D-11 | FE | FND-05 |
| WOLF-01 | Werewolf: play-test, responsive, docs match 6-16 players, no event payloads in production logs | - | QA, FE | FND-03 |
| BOT-01 | Solo and shared-device mode for Caro, Chess, Xiangqi, Animal Chess using the billiards entry pattern | - | GAME, FE | BIDA-05, the game's own fix |

## 6. P3: new games

| ID | Game | Why | Role | Depends on |
|---|---|---|---|---|
| NEW-01 | Reversi | In the owner's expansion plan; small rule set; easy to simulate | GAME, UI, FE | FND-01, BOT-01 pattern |
| NEW-02 | Four in a Row | In the same plan; short matches suit phones. Do not use the commercial name | GAME, UI, FE | NEW-01 |
| NEW-03 | O An Quan | First milestone of the owner's roadmap | GAME, UI, FE | NEW-01 |

Each ships with solo, shared-device and online modes. All art is original. Sudoku stays out until these are done.

## 7. P4: platform

| ID | Work | Role | Depends on |
|---|---|---|---|
| PLAT-01 | Lobby: choose solo, shared device or online for each game | UI, FE | BIDA-05 |
| PLAT-02 | Match history and personal statistics on the device | FE | FND-05 |
| PLAT-03 | Leaderboard on the device: best results per game and bot level | UI, FE | PLAT-02 |
| PLAT-04 | Settings: persistent sound and volume, reduced motion, language, theme, clear local data | FE | - |
| PLAT-05 | Profile: offline avatar fallback, statistics | UI, FE | PLAT-02 |
| PLAT-06 | Rooms API: validation, no unauthenticated state writes, capacity, clear expiry message | BE | FND-05 |
| PLAT-07 | Move remaining hard-coded text to messages, including the "Leave Match" dialog. The surrender dialog is done in FND-05 | FE | game fixes |
| PLAT-08 | Correct README, database, CI, testing and API docs to match the code | BA | end |
| PLAT-09 | Identity set: icon sizes, share image, empty states. Keep the current logo | UI | - |

Admin and a global leaderboard are out; see `decisions.md` D-12 and D-13.

## 8. Environment variables and external services

Names come from `.env.example`. The team copy has no `.env.local`.

| Need | Variables or service | Affected | Without it |
|---|---|---|---|
| Supabase Realtime | `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Today: every online match. After FND-02: only play between different devices | Test with two tabs in one browser. Report cross-device play as **not tested with the real service** |
| DiceBear avatars | Internet, no variable | Avatars | Fallback in PLAT-05 |
| Google Fonts through `next/font` | Internet, no variable | A first build may need it | QA-01 built with internet; without it is not checked |
| Persistent store for online billiards | None defined today | BIDA-08 beyond one server process | In-memory store, one process only |

Solo, shared-device, rules, simulation and responsive work need no variable.

## 9. Current assignments and Wave 2 plan (updated 2026-12-30)

### Active / Wrapping Up (Wave 1)

1. **QA (`Kaitou/ez-qa`, HEAD `348212c`)**: BIDA-00 verified (`2a7f762`; Q-12 and Q-13 triaged); run play-page shell checks on FND-03 (`Kaitou/ez-fe`, `e4d2228`), then verify BIDA-01 (`ez-game-bida-01`, `f734147`), BIDA-02 (`ez-game-bida-02`, `5d7c745`), and BIDA-04a (`ez-game-bida-04a`, `5c1cefb`).
2. **FE (`ez-fe-fnd02`, HEAD `42bb560`)**: Finish FND-02 (fix TS2322 in `local-room-channel.ts:67`, channel transport tests, wire `use-room-realtime.ts`, UI/store/i18n/docs, Werewolf hooks/bots), then proceed to FND-06 and FND-05.
3. **GAME (`ez-game-bida-04a`, HEAD `5c1cefb`)**: Complete final build/typecheck for BIDA-04a before QA verification.

### Next Parallel Wave (Wave 2 — conflict-free specs in `wave-2-plan.md`)

Full task specifications, acceptance criteria, and strict disjoint file boundaries are in `docs/plans/ezgame-hoan-thien/wave-2-plan.md`:

1. **BE (`WAVE2-BE` / `PLAT-06`)**: Harden `src/app/api/rooms/` — strict `GameType`/`RoomStatus` and per-game room option validation, capacity & caller guard on `PUT`, explicit room expiry semantics, `route.test.ts` unit tests, and `docs/API.md` update.
2. **FE (`WAVE2-FE` / `WORD-01`, `WORD-02`, `WORD-03`)**: Fix unfinished word games (`src/features/word-duel/`, `src/features/word-grid/`, `src/features/vocab-blitz/`) resolving D-01, D-02, D-03, and D-04, with pure rules, end conditions (D-18), surrender/rematch handling, unit tests, and `docs/games/word-games.md` update (D-33).
3. **GAME (`WAVE2-GAME` / `BIDA-03`, `BIDA-06`, `BIDA-05` core)**: Execute next billiards items after BIDA-04a inside `src/features/bida/`, `src/app/play/bida/solo/`, and `tests/sim/bida-game.ts`: spin/controls polish + Q-12 landscape 844x390 layout fit (`BIDA-03`), 3-level deterministic AI opponent + Web Worker + bot-vs-bot sim (`BIDA-06`), and local 2P/solo match page & persistence (`BIDA-05` core; lobby dialog wiring waits for FND-06).

All three Wave 2 tracks have strictly disjoint write scopes (no shared edits to `src/shared/*`, `src/messages/*`, `src/features/lobby/*`, or `package.json`).
