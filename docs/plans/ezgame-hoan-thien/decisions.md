# Decisions

Made by the lead BA on 2026-12-24 unless noted. Each can be reversed as described.

### D-01 Workspace and baseline

- Question: how does the team start from the owner's uncommitted work without touching it?
- Chosen: the Lead created a separate copy, `D:/learn/ezgame-team`, branch `ezgame-hoan-thien`, with baseline commit `98d959e` on top of `3711610`. It contains all uncommitted work at that time, no `.env.local` and no remote.
- Why: the new physics engine and the HOST/GUEST migration exist only in that work. A separate copy also shares no index, branch or Git metadata with the owner's checkout, and cannot push by accident.
- Checked: on 2026-12-24 the owner's working files were identical to `98d959e`.
- Reverse: delete the copy; the owner's checkout is unaffected.

### D-02 Returning the result to `D:/learn/ezgame`

- Question: how does the owner receive the work at the end?
- Chosen: offer the options below and recommend A. The team does none of them; the owner decides.

| Option | How | Good | Weak |
|---|---|---|---|
| **A. Fetch the branch, adopt the baseline, merge (recommended)** | Steps below | Keeps history; Git separates the owner's later edits from the team's | The owner runs a few commands |
| B. Patch | `git diff --binary 98d959e ezgame-hoan-thien` to a file, then `git apply --3way` | One file, no new branch | History lost; conflicts harder to follow |
| C. Pull request | Push the branch to GitHub | Review in the browser | Publishes the baseline, so it needs the owner's approval |
| D. Move to the team copy | Owner adds the remote and `.env.local` there | No merge | Later edits and local files in the old folder must be moved |

Steps for A, run by the owner in `D:/learn/ezgame` with other sessions there stopped:

1. `git branch backup/before-team`, and copy the folder as a full backup, because a branch does not include uncommitted files.
2. `git fetch D:/learn/ezgame-team ezgame-hoan-thien:team/ezgame-hoan-thien`. This adds a branch and changes no working file.
3. `git reset 98d959e`. This moves `main` to the baseline and leaves every working file as it is. Do not add `--hard`.
4. `git status` now shows only what the owner changed after the baseline. Commit it.
5. `git merge team/ezgame-hoan-thien`, resolve conflicts, then run the checks.

Steps 3 to 5 were reasoned from Git behaviour and have not been rehearsed. QA should rehearse them on a disposable copy before the final report.

- If the owner has edited the main checkout: never overwrite either side. Before each milestone, and before handing over, run this read-only comparison from `D:/learn/ezgame-team`:

```bash
GIT_OPTIONAL_LOCKS=0 git --work-tree=D:/learn/ezgame diff --name-status 98d959e
```

It does not show files that are new in the owner's checkout; compare `git ls-files -co --exclude-standard` there with `git ls-tree -r --name-only 98d959e`. Record the result in `drift.md`: date, file, what changed, whether the team changed it too, and how it was resolved. If the owner's change affects team work, port it into the team copy as its own commit. If both changed the same behaviour, keep the owner's intent and record the conflict for the final report.

- Reverse: restore from the backup made in step 1.

### D-03 Conflicting project instructions

| Conflict | Chosen | Why |
|---|---|---|
| `AGENTS.md` bans opening a browser; the goal asks for real play through Aside | Aside is allowed for QA, on localhost only | The owner's request for this goal is newer and explicit. The stated reason, login, does not match the code: there is none |
| `AGENTS.md` asks to send plans automatically to a web builder agent | Not used by this team | It writes to the owner's checkout, which must stay unchanged, and bypasses the team's QA |
| `AGENTS.md` bans commits without a request | Commits only on the team branch, after QA passes | The team workflow requires it; no push, no merge |
| Document language | English | Owner's rule of 2026-12-24 |

Reverse: tell the Lead which project rule should win.

### D-04 Billiards type

- Chosen: 8-ball only. The game, physics and assets are already 8-ball, and it is the default in the goal.
- Reverse: add another rule module on the same engine.

### D-05 Rule simplifications

- Chosen: call only the 8-ball pocket, not every shot; the setting can be switched off. An 8-ball on the break is respotted automatically, with no option to re-rack. When both groups are pocketed on an open table, the shooter chooses. Twenty turns without a pocketed ball replays the rack.
- Why: keeps strategy while avoiding a dialog before every shot. The replay rule guarantees that automated matches end.
- Reverse: rule options in the pure rules module.

### D-06 Physics

- Chosen: keep and extend `bida-engine.ts`; no rewrite and no return to Matter.js.
- Why: it is deterministic and separate from drawing, its result matched a hand calculation within 0.5%, and 150 random shots showed no escape or overlap. The serious defects are elsewhere.
- Reverse: the old engine stays behind a switch until CLEAN-01; after that, revert that commit.

### D-07 Billiards on phones

- Status: **chosen by Research, not confirmed by the owner.**
- Chosen: landscape is preferred. Upright phones stay playable with the table rotated to vertical. Drag to aim, a separate power control, and fine adjustment. The BA adds: rotation is suggested, never forced, and the mouse keeps pull-back and Space.
- Why: one gesture for both aiming and power cannot be precise on a small screen.
- Reverse: input is isolated in one hook, so another gesture can replace it.

### D-08 Solo and shared-device modes

- Status: **chosen by Research, not confirmed by the owner.**
- Chosen: add single-player mode, billiards first, then the games that suit a bot (Caro, Chess, Xiangqi, Animal Chess, then new games). Word games and Werewolf are not included for now.
- Entry flow, designed by the BA: the game dialog in the lobby starts with "Play the bot", "Same device" or "Online". Local modes open a setup step and go to a separate `solo` page, not a fake online room. It must work without network configuration.
- Why: the online room hook assumes an opponent, presence and a shared start.
- Reverse: the pages are thin and can be merged later.

### D-09 Online billiards

- Chosen: yes, after the local modes. The server simulates and decides. Storage starts in memory for one process.
- Why: online play already exists, and the engine can run on the server. Today the shooter's client decides, which the goal does not allow. No database exists.
- Limit: not suitable for a multi-instance host until a persistent store is chosen by the owner.
- Reverse: solo and shared-device modes do not depend on it, so online can be hidden.

### D-10 Bot levels

- Chosen: Easy, Medium, Hard, separated by measured win rates and seeded errors. No external AI service.
- Reverse: levels are configuration values.

### D-11 Performance target

- Chosen: 55 FPS at 390x844 with 4x CPU slowdown, plus a real phone when available.
- Why: repeatable by QA on this machine. It approximates a mid-range phone and does not replace one.
- Reverse: change AC-70 and AC-71.

### D-12 No admin

- Chosen: not built. There are no accounts, stored content or database to administer.
- Reverse: needs an account and storage decision first.

### D-13 Leaderboard on the device only

- Chosen: personal history and best results in local storage. No global leaderboard.
- Why: players are anonymous and most online results are decided by clients, so a global table would be easy to fake.
- Reverse: start with server-decided billiards once persistent storage exists.

### D-14 Testing online games without Supabase

- Chosen: add a BroadcastChannel transport for tabs in one browser. Real cross-device play is reported as untested until credentials are provided.
- Why: the team copy has no credentials, and the README already promises this behaviour.
- Reverse: remove the adapter; Supabase stays the default when configured.

### D-15 Browser test tool

- Chosen: Aside scripts in `tests/e2e/`; no Playwright dependency.
- Why: Aside is the tool named in the goal, and it avoids another browser download on a loaded machine.
- Reverse: port the scripts if CI is added.

### D-16 Room options

- Status: **chosen by Research, not confirmed by the owner.**
- Chosen: connect the options in the eight games that ignore them, and hide an option where it has no meaning. The BA's table per game is in `backlog.md`, section 3.
- Why: players already see and choose them, so they must work.
- Reverse: hide options per game.

### D-17 New games

- Chosen: Reversi, Four in a Row, then O An Quan.
- Why: all three appear in the owner's plans, are turn-based, need no licensed content, and can be tested by simulation.
- Reverse: reorder P3; nothing else depends on it.

### D-18 Word Grid ending

- Status: **Research left this choice to the BA; not confirmed by the owner.**
- Chosen: the match ends when all tiles are claimed, when both players pass in succession, or after 10 turns each. More tiles wins; points break a tie; otherwise a draw.
- Why: the project document says "maximum turns or all tiles claimed" but gives no number.
- Reverse: one configuration value.

### D-19 Matter.js and stray files

- Status: **chosen by Research, not confirmed by the owner.**
- Chosen: remove Matter.js and `pnpm-lock.yaml` only after proving that nothing uses them, each in its own commit in the team copy. `test-agent-flow.txt` and the empty `sudoku` folder are left alone and listed in the final report; that part is the BA's choice.
- Why: Bun is the project's package manager and the custom engine replaced Matter.js. The current source still imports Matter.js in the old simulation and cushion files, so it cannot be removed yet.
- Reverse: revert the matching commit.

### D-20 Word games after billiards

- Status: **chosen by Research, not confirmed by the owner.**
- Chosen: Word Duel, Word Grid and Vocab Blitz are finished after billiards.
- Why: billiards is the owner's stated priority.
- Reverse: move the WORD items up; they depend only on FND-05.

### D-21 Board cells and the 44 px rule

- Chosen: controls are at least 44 px on touch screens; board cells and letter keys are exempt and have their own minimums.
- Why: a 15-column Caro board on a 360 px phone allows about 21 px per cell.
- Reverse: add zoom, or offer only 12x12 on phones.

### D-22 No fallback from Supabase to the local transport

- Chosen: the transport is chosen once from configuration. A Supabase failure retries and is shown to the player.
- Why: falling back could put two players in separate rooms with the same code.
- Reverse: change the selection function.

### D-23 The host decides timeouts and disputed results

- Chosen: in the seven non-billiards two-player games, the host rules on timeouts, and its result wins if the clients disagree.
- Why: two independent clocks cannot always agree, and there is no server for these games. A modified host can still cheat.
- Reverse: move the ruling to a server, as billiards does in BIDA-08.

### D-24 A full room

- Chosen: a third visitor sees that the room is full. Watching is added only for billiards.
- Why: the play pages have no spectator view, and today a third visitor can disturb the match.
- Reverse: show the board read-only for visitors without a seat.

### D-25 Legacy match flow for billiards

- Chosen: the shared hook keeps its old behaviour by default until billiards moves in BIDA-04b.
- Why: FE must stay out of `src/features/bida/` while GAME works there.
- Reverse: not needed; the old flow is deleted in BIDA-04b.

### D-26 Icons go through the project wrapper

- Status: **owner's rule of 2026-12-24.**
- Chosen: every icon is rendered with `<Icons name="..." />`. Only `src/shared/icons/` may import an icon library, and lint enforces it. Lucide stays as the base; custom icons in a modern style are added behind the wrapper with the same grid and stroke, and the Lucide licence notice is kept.
- State: the wrapper and registry exist. Five files bypass it, names are untyped, and there is no lint rule. ICON-01 fixes this step by step.
- Applies now: new or changed UI in every item follows the rule, including billiards.

### D-27 Rule details settled in BIDA-01

- Chosen: all seven choices GAME made where the spec was open are confirmed, without a code change.
  1. A break that hits the rack but reaches no cushion is a weak break, not a foul.
  2. A clock that expires during a restricted ball in hand gives ball in hand anywhere.
  3. After a re-rack, the player who broke it counts as the breaker for the rematch.
  4. A replay after 20 dry turns takes priority over the weak-break choice.
  5. An early 8-ball is reported as early even with a foul.
  6. Two rematch requests are an agreement.
  7. A pocket sent without need is ignored.
- Why: each follows from an existing criterion, and none can leave a match stuck.
- Reverse: each is one place in `utils/match/`, with a test.

### D-28 Saving local billiards matches

- Chosen: one unfinished match and the last settings are kept in `localStorage` under `bida_local_match` and `bida_local_settings`. The last tab to open the match controls it.
- Why: matches must survive a reload without a server. AGENTS.md lists the allowed keys and forbids an `ezgame_` prefix, so these two are added without one.
- Reverse: remove the keys; local matches then end on reload.

### D-29 The bot searches a fixed number of shots

- Chosen: search effort is a count per level, not a time limit, and runs outside the page's main thread.
- Why: with a time limit, the same seed would give different shots on different devices, and failures could not be replayed.
- Reverse: change the counts in `bot-levels.ts`.

### D-30 BIDA-04 is split

- Chosen: BIDA-04a connects the rules to the table; BIDA-04b moves the online page to the shared flow.
- Why: solo play is the first thing players get from the new rules and should not wait for FND-02 and FND-05.
- Reverse: do both in one item.

### D-31 Placing a Caro piece on small cells

- Chosen: by touch, on cells smaller than 32 px, the first tap shows a preview. A second tap on that cell or a "Place" button makes the move. Mouse, pen, keyboard and larger cells keep one action.
- Why: cells are 21 to 29 px on phones, a Caro move cannot be undone, and one wrong tap can lose the match. A wrong first tap now costs nothing.
- Not chosen: zooming the board, which hides part of it, and offering only 12x12 on phones, where cells are still under 30 px.
- When: CARO-01. Until then phones place with one tap.
- Reverse: change the 32 px limit, or set it to 0 to turn this off.

### D-32 Hidden tab during a rolling billiards shot (Q-13)

- Date: 2026-12-30.
- Question: QA found that hiding the shooter's browser tab during a rolling shot pauses `requestAnimationFrame`, stalling both clients in an online match (`qa-report.md`, Q-13). What is the expected behaviour?
- Chosen:
  1. **Local modes (solo and shared-device, BIDA-04a / BIDA-05)**: When the tab is hidden during a shot and returns, the shot runner fast-forwards remaining simulation steps synchronously without replaying intermediate collision sounds, producing the exact deterministic result (AC-46). No opponent is blocked.
  2. **Online client-simulated mode (temporary, BIDA-04b)**: When `document.visibilityState` transitions to `hidden` while a shot is rolling on the shooter's client, the shooter settles the remaining shot steps synchronously (or via a background-safe timer fallback) and broadcasts the settled state immediately so the opponent is never stalled. As a fallback (aligned with the reload rule in BIDA-04b), if the waiting client does not receive the settled state within 5 s after its own local simulation finishes, it broadcasts the deterministic settled state itself.
  3. **Online server-decided mode (BIDA-08)**: The server simulates and broadcasts the authoritative settled state immediately upon receiving the shot, eliminating tab-visibility stalls permanently.
- Why: avoids breaking deterministic physics while preventing one hidden tab from freezing a live two-player match.
- Reverse: remove the client-side hidden-tab catch-up once BIDA-08 is the sole online path.

### D-33 Parallel Wave 2 execution for Word Games alongside Billiards

- Date: 2026-12-30.
- Question: D-20 deferred Word Duel, Word Grid, and Vocab Blitz until after billiards, but FE capacity is available while GAME executes the next billiards wave.
- Chosen: Allow FE to implement `WORD-01`, `WORD-02`, and `WORD-03` in parallel with BE (`PLAT-06`) and GAME (`BIDA-03`, `BIDA-06`, `BIDA-05` core) under strict disjoint file boundaries defined in `wave-2-plan.md`. Billiards remains P1 priority; word games use the already-typed `RealtimeEvent` payloads (`starterWord`, `questions`) in `src/shared/types/room.ts` without modifying shared room hooks until `FND-05` lands.
- Why: maximizes conflict-free parallel throughput across BE, FE, and GAME without delaying billiards.
- Reverse: hold FE on foundation/billiards items only.
