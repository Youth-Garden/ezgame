# EzGame Inventory

Date: 2026-12-24. Source: working copy `D:/learn/ezgame` (`main` at `3711610` plus uncommitted changes), identical to the team baseline `98d959e` when checked. Paths are relative to the repo root; `F/` means `src/features/`.

## 1. How to read this

Code conventions, file layout, the steps for adding a game and the full list of uncommitted files are in the project profile, `C:/Users/Tran Hoang Quan/.orca/bots/research/skills/agent-team/projects/ezgame.md` (sections 1 to 12). This file covers status and defects.

| Label | Meaning |
|---|---|
| CODE | Read in the source. Not observed running. |
| RAN | Confirmed by a small script calling the real function. Scripts lived outside the repo. |
| UNVERIFIED | Not checked by anyone on this team yet. |

**No game has been opened in a browser and no two-client match has been played.** Lint, type check, build and the full test suite were not run. Statuses below are therefore predictions from code until QA-01 and the Aside pass confirm them.

## 2. Games

All nine are listed in the lobby as available. All nine are online only: no bot mode and no shared-device mode exists, except Werewolf bots in development builds.

| Game | Status from code | Players | Rules present | Rules or flow missing | Tests |
|---|---|---|---|---|---|
| Caro | Playable, unverified | 2 | Five or more in a row, draw, turn timeout | Board size 12 option ignored | 7 |
| Xiangqi | Playable, unverified | 2 | Legal moves, check, facing generals, no legal move loses | Resync after reload, repetition and draw rules | 9 |
| Chess | Playable, unverified | 2 | Full rules through `chess.js` | Turn is not restored on resync; repetition history lost when a FEN is loaded | 7 |
| Animal Chess | Playable, unverified | 2 | River, trap, den, jumps, elimination | No-legal-move result, draw rule, turn restore on resync | 8 |
| Werewolf | Playable, unverified | 6-16 | Night and day phases, roles, chat, spectating | Production bots; roles are not secret (section 4) | 87 |
| Billiards | Partial | 2 | Break, groups, main fouls, 8-ball result | See section 3 | 36 |
| Word Grid | Partial | 2 | Path, dictionary, claiming | **A match can never end**: `setWinner` is never called | 3 |
| Word Duel | Broken start | 2 | Dictionary, lives, chain | Host has no target letter at the start | 7 |
| Vocab Blitz | Broken for two players | 2 | Question generator, scoring | Clients get different questions and decide the winner separately | 2 |

Totals: 5 playable per code but unverified, 2 partial, 2 broken, **0 verified by playing**. Not games yet: `F/sudoku/` is an empty folder; `GameType.TICTACTOE` exists only as an enum value.

Main files per game: rules in `F/<game>/utils/*-rules.ts` (Caro: `check-win.ts`; Chess: `chess.js` used from the hook), state in `F/<game>/hooks/use-<game>-game.ts`, page in `F/<game>/pages/<game>-play-page.tsx`. Werewolf networking is in `F/werewolf/hooks/use-werewolf-room.ts`; Vocab questions are in `F/vocab-blitz/data/vocab-questions.ts`.

### Defects found (excluding billiards)

| ID | Defect | Where | Evidence |
|---|---|---|---|
| D-01 | The auto-start path sends `GAME_START` without the starter word. The guest invents one; the host has none, so the host cannot submit on the first turn. `handleStartGame` is passed down but no control calls it. | `F/word-duel/pages`, `src/shared/hooks/use-game-room.ts` | CODE |
| D-02 | Same cause: each Vocab Blitz client keeps its own random questions. Timeout does nothing, the timer does not restart per question, and each client declares a winner when it alone finishes. | `F/vocab-blitz/hooks` | CODE |
| D-03 | Word Grid has no end condition. | `F/word-grid/hooks` | CODE |
| D-04 | The three word games send `PLAYER_SURRENDER` but never handle it, and do not pass `onResetGame`, so surrender and rematch do not work for the other player. | word game pages | CODE |
| D-05 | Chess and Animal Chess restore the board but not `currentTurn` on resync. A player who reloads can be unable to move, or can lose on time during the other player's turn. | their play pages | CODE |
| D-06 | Chess and Animal Chess answer a sync request even from a fresh board, so a client that just reloaded may overwrite the live match with the opening position. | their play pages | CODE, timing unverified |
| D-07 | Xiangqi does not answer `REQUEST_ROOM_SYNC`; reloading loses the board. | `F/xiangqi/pages` | CODE |
| D-08 | On a chess or Animal Chess timeout the waiting client passes the turn locally while the other client should send a defeat. If that client is in a background tab, the two disagree. | their play pages | CODE |
| D-09 | Remote moves are applied without checking turn or legality in Caro, Xiangqi and Animal Chess. | game hooks | CODE |
| D-10 | Time limit, Caro board size and timeout-defeat chosen at room creation are ignored by eight games. Only Werewolf reads them back. | `F/lobby/components/room-selection-dialog.tsx`, play pages | CODE |
| D-11 | The Caro scoreboard treats a draw as a win for O. | `F/caro/components/caro-scoreboard.tsx` | CODE, reported in the project profile |

## 3. Billiards

**Keep the physics engine.** The problems are in rules, input, the frame loop and sync.

What exists: custom deterministic engine (`utils/bida-engine.ts`, fixed 1/240 s substeps, sliding and rolling friction, follow, draw and side spin, cushions, pockets), 2D canvas renderer, aim guides, spin dialog, sound files, online play decided by the shooter's client. Legacy Matter.js code is present but switched off.

| ID | Defect | Evidence |
|---|---|---|
| B-01 | **Legally pocketing the last ball of your group is called a foul** and gives the opponent ball in hand. The rule counts remaining balls after the shot. | RAN |
| B-02 | Pointer input maps to 840x440 while the canvas draws 940x540. Aim and cue-ball placement are offset, by up to about 50 units near the edges. | CODE; angle error computed in the project profile |
| B-03 | Vertical table: the canvas is rotated but input is not, so aiming is wrong. | CODE |
| B-04 | Touch: the first touch locks the old angle and starts charging. There is no way to drag to aim. | CODE |
| B-05 | One physics step per display frame: 120 Hz plays twice as fast, 30 fps half as fast. | CODE |
| B-06 | A 7.5 s wall-clock cut-off ends a shot early on slow devices. The longest of 150 simulated shots lasted 4.4 s of game time, so the cut-off can trigger below about 35 fps. | RAN for duration, CODE for the cut-off |
| B-07 | A break that touches nothing is not a foul. There is no legal-break check and no head-string restriction. | RAN for the missing foul |
| B-08 | The cue ball and the 8-ball can be respotted on top of another ball (distance 0). | RAN |
| B-09 | `GAME_OVER` is never set, so play can continue after the result. | CODE |
| B-10 | After a rematch the two clients disagree about who breaks. | CODE |
| B-11 | Resync drops ball in hand and always reports no winner. Timeout during ball in hand also drops it. | CODE |
| B-12 | An object ball already frozen to a cushion counts as reaching a cushion when pushed into it. | RAN |
| B-13 | Foul texts are hard-coded in English, the timeout text in Vietnamese. | CODE |
| B-14 | Cushion sound files exist but are unused; hit volume ignores impact speed. | CODE |

### Defects found during QA verification (BIDA-00, 2026-12-25)

Source: `Kaitou/ez-qa:docs/plans/ezgame-hoan-thien/billiards/qa-report.md` (verified on `Kaitou/ez-game-bida`, commit `2a7f762`). Triaged on 2026-12-30.

| ID | Severity | Defect | Where | Evidence |
|---|---|---|---|---|
| Q-12 | Major | Billiards does not fit a phone in landscape (`844x390`). The table starts 170 px from the top of a 390 px screen, pushing its lower part and most of the power bar below the viewport so the player must scroll between aiming and shooting. | `F/bida/pages/bida-play-page.tsx`, `F/bida/components/bida-table-2d.tsx`, `F/bida/components/bida-power-bar.tsx` | QA E2E (`qa-report.md`) |
| Q-13 | Minor | A hidden shooter tab stops an online match for both players. When HOST shoots and hides the tab before balls stop, `requestAnimationFrame` pauses, simulation stalls, and neither player can shoot (measured 9 s+). Present on `98d959e` by design. Expected behaviour decided in `decisions.md` D-32. | `F/bida/hooks/use-bida-game.ts`, `F/bida/utils/bida-shot-runner.ts`, `F/bida/hooks/use-bida-realtime-sync.ts` | QA E2E (`qa-report.md`) |

Simulation check (RAN): 150 seeded shots, 75 of them full-power breaks, left no ball outside the table, no overlap, no invalid number, and all stopped. The run took 0.7 s. A centre hit at 300 px/s travelled 292.1 px against 290.7 px by hand. The project profile separately records 36/36 billiards tests passing.

## 4. Platform

| Area | State from code | Gap |
|---|---|---|
| Lobby | Game cards, search, room create and join dialogs | No entry for solo or shared-device play |
| Accounts | None, by design | Nothing to build unless the owner changes direction |
| Profile | Name and DiceBear avatar in localStorage | Avatars need an external service; no offline fallback |
| Scores, history, leaderboard | **None** | No storage at all |
| Settings | Theme, language, sound on/off | Sound choice is lost on reload; no volume |
| Admin | None | No accounts or database to administer |
| Backend | One route, `src/app/api/rooms/route.ts`, backed by an in-memory `Map` | Lost on restart, not shared between instances, `PUT` has no caller check |
| Database | **None.** `docs/DATABASE.md` describes Prisma, but no schema or dependency exists | - |
| Realtime | Supabase broadcast and presence; clients trust each other | README promises BroadcastChannel and Local Mode; neither exists in `src/` |
| Room capacity | No limit found in the shared two-player hook | A third visitor is assigned a player role |
| PWA | Manifest and install guide | Orientation locked to portrait; no service worker found |
| i18n | en, vi, ja | Hard-coded strings in shared dialogs, billiards and word games |
| Tests | 17 `bun:test` files next to rule code | No hook, sync, API, UI or responsive tests; no `test` script; tests are excluded from type check |
| CI | None | `docs/CI-CD.md` describes something that is not there |

Werewolf secrecy: every client receives the shared deal seed and can derive all roles, and the realtime hook logs events to the console. The code comments accept this trust model.

### Responsive risks (CODE only)

- `GameStage` places the scoreboard outside normal flow above the board inside an `overflow-hidden` area. On short screens it can be cut off with no way to scroll. Board size is never limited by viewport height.
- `min-h-screen` uses `vh`, which mismatches mobile browser bars. `viewport-fit=cover` is not set, so safe-area insets will not work. Zoom is disabled.
- Shared button heights are 32 to 40 px, below the 44 px touch target.
- At 360 px wide the horizontal billiard ball is about 10 px across; the vertical table is about 600 px tall and does not fit under the header.
- Two JSON dictionaries total 9.4 MB and are imported by client code. The word trie is built on the main thread.

## 5. Uncommitted work

99 modified files (+5281/-1755) and 18 untracked entries. All of it is in baseline `98d959e`.

| Group | Content | Upcoming work that depends on it |
|---|---|---|
| Billiards (15 modified, 5 new) | New engine, aim prediction, renderer, 4 physics test files | **Critical.** All billiards work. The engine is not in the owner's git history |
| Shared (16 modified, 1 new) | HOST/GUEST naming, typed events, disconnect grace period, file sounds, dialogs | **Critical.** Every game |
| Sounds (`public/sounds/`) | CC0 files with a licence record | High: billiards audio and all games |
| Werewolf (16 modified, new images and doc) | New roles, bots, chat, slimmer sync | High for Werewolf only |
| Caro, Chess, Xiangqi, Animal Chess (21) | Move to HOST/GUEST and per-game event types | High: fixes D-05 to D-11 |
| Word games (15 modified, 1 new) | Same migration, typed payloads | High: fixes D-01 to D-04 |
| Lobby (6) and messages (3) | Room options, search, profile menu, new keys | Medium: platform work |
| `pnpm-lock.yaml`, `test-agent-flow.txt` | Stray files; the project uses Bun | None |

Starting from `3711610` alone would lose the new physics engine and mix old and new role names. The baseline must include this work, and it does.
