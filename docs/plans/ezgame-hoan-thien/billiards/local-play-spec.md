# Billiards Local Play Spec: BIDA-05 and BIDA-06

Updated: 2026-12-24. Owner: lead BA. Builders: UI and FE (BIDA-05), GAME (BIDA-06). Checker: QA.
Code: the team copy, branch by branch as assigned by the Lead. Paths are relative to `src/` unless they start with `tests/` or `docs/`.

This file says how to build AC-48 to AC-59, AC-84 and AC-87 to AC-92. **The text of every criterion is in `spec.md`; if the two differ, `spec.md` wins.**

## 1. Goal

A player opens billiards from the lobby and is at the table within a few taps, against a bot or with a friend on the same device. No room, account or network service is needed, and a match survives a reload.

## 2. Scope

| | In | Out |
|---|---|---|
| BIDA-05 | Mode choice, setup, local match page, both players on one device, save and resume, local rematch and result | Online play, same mode choice for other games (PLAT-01), statistics (PLAT-02) |
| BIDA-06 | Bot decisions, three levels, running without freezing the page, bot against bot | Bots for other games (BOT-01), learning or external AI, a bot in online rooms |
| Both | Text in en, vi, ja; `docs/games/bida.md` | Rule or physics changes; undo; pause in online play |

Users: a solo player, or two people sharing one device. Both control only the seat whose turn it is.

## 3. Current state

- The lobby dialog (`features/lobby/components/room-selection-dialog.tsx`) offers only create and join, and both need the server.
- `pages/bida-play-page.tsx` always goes through `useGameRoom`, which expects an opponent on a channel.
- The rules exist as a pure machine: `applyAction(state, action)` in `features/bida/utils/match/match-machine.ts`, with plain JSON state. `simulateShot` in `utils/match/engine-shot.ts` plays a shot without a display. No page uses them yet.
- There is no bot.

## 4. Order and dependencies

BIDA-04 is split so that local play does not wait for the shared online flow:

| Part | Work | Depends on |
|---|---|---|
| BIDA-04a | Match driver hook: machine, shot runner and clock connected to the table | BIDA-01, BIDA-02, BIDA-03 |
| BIDA-04b | Online page on the driver and on the shared match flow | BIDA-04a, FND-05 |

- BIDA-05 needs BIDA-04a and FND-03. It does not need FND-02 or FND-05.
- BIDA-06 needs only BIDA-01 and BIDA-02, so GAME can build it while FE builds BIDA-04a and BIDA-05.
- They meet at one function, `decideBotAction` (section 8.1). Until it is ready, BIDA-05 uses a stand-in that plays any legal shot. The stand-in is deleted before hand-over.

What BIDA-05 needs from the driver of BIDA-04a:

| Input | Output |
|---|---|
| Starting `MatchState`, seats controlled by this device, `isPaused`, `onStateChange` | Current state, `dispatch(action)` with accepted or rejected, ball positions per frame, remaining clock time |

## 5. Entry from the lobby

### 5.1 Steps

1. **Mode choice**: "Play the bot", "Same device", "Online". An unfinished local match shows "Resume" above them, with mode, names or level, and balls left.
2. **Setup** (bot or same device): options below, then "Start".
3. **Online**: today's create and join tabs, unchanged.

"Back" and the browser's back button both return to the mode choice. Closing the dialog clears its URL.

A game with only one mode skips step 1. Today that is every game except billiards, so their dialogs look the same as before.

### 5.2 Setup options

| Option | Values (default in bold) | Bot | Same device |
|---|---|---|---|
| Level | Easy, **Medium**, Hard | Yes | - |
| Names | 1 to 24 characters after trimming. First: the profile name. Second: translated "Player 2" | - | Both |
| Who breaks | **First player**, second player, random | "Me", "Bot", "Random" | By name |
| Shot clock | Off, 30, **45**, 60, 90 s | Yes | Yes |
| Call the 8-ball pocket | **On**, off | Yes | Yes |

- Each mode remembers its own last choices.
- "Random" is settled once, when the match is created.
- "Start" with an unfinished match asks first: "Resume it" or "Start new and discard it".

### 5.3 Links

| Link | Opens |
|---|---|
| `/?dialog=room&game=bida` | Mode choice |
| `...&mode=bot`, `...&mode=same-device`, `...&mode=online` | That step |
| `...&tab=create` or `...&tab=join` without `mode` | Online, that tab. Existing links keep working |
| `/play/bida/solo?mode=bot&level=medium&breaker=first&clock=45&call=on` | The table directly |

- `clock` is `off`, `30`, `45`, `60` or `90`. An unknown or missing value becomes the default; nothing crashes.
- Names never go in the URL.
- The page is a fixed route beside `play/bida/[code]`. Room codes have six characters, so "solo" cannot be one.

## 6. Local match page

### 6.1 Match and seats

- `HOST` is the first player, `GUEST` is the bot or second player. This is internal; the page never shows these words.
- Everything goes through `applyAction`. The page keeps no second copy of turn, groups or result.
- `useGameRoom`, the rooms API and any channel are not used.

| Step | Bot | Same device |
|---|---|---|
| Table input | Only on the first player's turn | Always for the player whose turn it is |
| Surrender | The person | The player whose turn it is; during a rolling shot, the shooter |
| Rematch | One press; the bot always agrees | One press, for both |
| Result title | Victory or defeat | "[Name] wins", no defeat screen |
| Result buttons | Rematch, change settings, lobby | Same |

In both modes the other player breaks in a rematch (AC-23).

### 6.2 What the page shows

- Scoreboard: both names, group, balls left, clock, and a clear mark on the active player. On a turn change in same-device mode the name is announced for about 1.5 s; it does not block input.
- The bot has a local icon and its level as a badge. No downloaded avatar is needed.
- The header has back, title and menu, without room code, invite or connection badge.
- The menu has rules, sound, names (same device), surrender and full screen.
- Layout follows FND-03 and AC-66 to AC-69.

### 6.3 Clock and pause

| Situation | Clock and bot |
|---|---|
| Tab hidden; menu, rules, names or surrender dialog open | Paused |
| Spin dialog or pocket choice open | Running |
| Balls rolling | Clock stopped by the rules |
| Resumed after a reload | Full time for the current decision |

A rolling shot is not paused by a dialog. In a hidden tab it finishes as in AC-46. Online play never pauses.

### 6.4 Save and resume

One unfinished local match is kept in `localStorage`.

| Key | Content |
|---|---|
| `bida_local_match` | `version`, `savedAt`, `ownerId`, mode, level, names, bot seed, whole `MatchState` |
| `bida_local_settings` | Last choices per mode |

- Saved after every accepted action, including `SHOOT`. A state saved in `ROLLING` has `pendingShot`, so the shot is played again from its start and gives the same result.
- Moving the cue ball in hand is saved on release, not on every movement.
- Deleted when the match ends. Reloading after the result starts a new match with the same settings.
- Checked when read: version, 16 balls with finite positions on the table, matching phase and turn. Anything wrong: the save is deleted and a short notice appears.
- Opening the page: a saved match of the same mode resumes, whatever the other values in the link. If the mode differs, the page asks which one to play.
- Leaving needs no confirmation, because the match is saved. If storage is unavailable, a note says so at the start, and leaving asks first.
- **Two tabs:** `ownerId` is new for each page load. A tab that sees another owner locks the table and shows "This match is open in another tab" with "Continue here".

### 6.5 States

| State | What the player sees |
|---|---|
| Loading | Table-shaped placeholder of the final size |
| Playing | Table with controls for the active player |
| Bot thinking or shooting | Turn mark on the bot; table input off, menu works |
| Paused | Table visible, clock stopped; returning continues at once |
| Open in another tab | Locked table with "Continue here" |
| Storage unavailable | Match works, with a note |
| Shot could not be completed | Table as before the shot, with a message (AC-86) |
| Finished | Result with its reason |

## 7. Files for BIDA-05

| File | Change |
|---|---|
| New `shared/types/play-mode.ts` | `PlayMode` enum: `BOT`, `SAME_DEVICE`, `ONLINE` |
| New `shared/constants/play-modes.ts` | Modes per `GameType`; only billiards has three |
| `shared/constants/routes.ts` | `BIDA_LOCAL_PLAY = "/play/bida/solo"` |
| `shared/types/dialog-route.types.ts`, `shared/lib/dialog-route-dispatcher.ts`, `shared/components/providers/updater/hooks/use-sync-dialog-route.ts` | `mode` in the URL |
| `features/lobby/components/room-selection-dialog.tsx`, `features/lobby/types/index.ts` | Step handling. Move the online step into its own component to stay below 300 lines |
| New in `features/lobby/components/room-selection/`: `mode-choice-step.tsx`, `local-setup-step.tsx`, `online-step.tsx` | The steps |
| New `app/play/bida/solo/page.tsx` | Exports the page only |
| New `features/bida/pages/bida-local-play-page.tsx` | Page |
| New `features/bida/types/local-match.ts` | `BotLevel`, `BreakerChoice`, settings and saved match types |
| New `features/bida/utils/local/local-settings.ts`, `saved-match.ts` | Pure reading, checking and defaults, with tests |
| New `features/bida/hooks/use-local-match.ts`, `use-saved-match.ts` | Driver, saving, pausing, tab ownership |
| New `features/bida/components/local/` | Turn announcement, names dialog, tab lock |
| `features/bida/components/bida-scoreboard.tsx` | Names and icons from props instead of profile and presence |
| `shared/components/room-header.tsx`, `mobile-room-actions-sheet.tsx` | Room code and invite optional |
| `shared/components/result-dialog.tsx` | Named winner and "change settings" |
| `messages/{en,vi,ja}.json`, `docs/games/bida.md`, `README.md` | Text; the README's "Local Mode" switch is replaced by this flow |

## 8. Bot

### 8.1 Interface

New folder `features/bida/bot/`, without React or browser code except the runner:

```ts
decideBotAction(state: MatchState, level: BotLevel, matchSeed: number): MatchAction
createBotSearch(state, level, matchSeed): { next(): { isDone: boolean; action: MatchAction } }
```

- `createBotSearch` does a small piece of work per `next()`, at most one simulated shot, and always holds its best action so far. `decideBotAction` runs it to the end.
- The random source depends only on `matchSeed`, `level`, `shotCount` and `clockId`. `Math.random`, dates and elapsed time are not allowed.
- **The amount of search is a fixed count, never a time limit.** A time limit would give different shots on different devices and break AC-54.
- The bot returns an action for the same `applyAction` a person uses. It never edits the state.

| File | Content |
|---|---|
| `bot-levels.ts` | One table with all level values |
| `shot-candidates.ts` | Possible shots from geometry |
| `shot-value.ts` | Score of the table after a simulated shot |
| `bot-search.ts` | The two functions above |
| `bot-placement.ts` | Cue-ball positions for ball in hand and the break |
| `bot-worker.ts`, `bot-runner.ts` | Running it in the browser |
| `hooks/use-bida-bot.ts` | Connects the runner to the page |

Use one seeded random function. `createRandom` in `utils/seeded-shots.ts` is a test helper; move it to `utils/seeded-random.ts` and let both use it.

### 8.2 Choosing a shot

1. List legal first targets with `getLegalFirstTargets`, combined with the six pockets.
2. For each pair, find the contact point, drop pairs whose paths are blocked or whose cut is too thin, and score the rest by angle and distance.
3. Try the best ones with `simulateShot` at several powers (and spins, if the level allows). Judge each by running the rules on the result: ball down, foul, 8-ball loss, next position.
4. If nothing scores well enough, play the best safe shot: legal contact and a cushion.
5. If no legal target can be reached directly, try one cushion. If that also fails, play toward the nearest legal target. **There is always an action.**
6. Add the level's error to angle and power, then return the shot.

| Decision | Behaviour |
|---|---|
| Break | Cue ball behind the head string, full contact on the rack, 85 to 100% power |
| Ball in hand | Try a fixed number of legal positions, each checked with `findPlacementProblem` |
| Choose group | The group with more easy shots left |
| Weak break by the opponent | Play on if a legal shot is available, otherwise re-rack |
| 8-ball | Calls the pocket it aims at, only when `requiresPocketCall` is true |
| Rematch | Accepts |

### 8.3 Levels

Starting values. GAME tunes them in `bot-levels.ts` until AC-55 passes, and changes nothing else for that purpose.

| Value | Easy | Medium | Hard |
|---|---|---|---|
| Angle error, standard deviation | 1.6 degrees | 0.6 degrees | 0.2 degrees |
| Power error, standard deviation | 12% | 6% | 3% |
| Simulated shots per decision | 4 | 16 | 48 |
| Thinnest cut tried | 50 degrees | 65 degrees | 75 degrees |
| Spin | No | Follow and draw | All |
| Plans next position | No | Simple | Yes |
| Safe shot instead of a poor chance | No | Only when nothing can be pocketed | Yes |

Error is limited to three standard deviations. Easy still picks a legal first target when one is reachable (AC-59).

### 8.4 Running in the browser

- The search runs in a Web Worker, so the page stays smooth. Check the bundled Next.js documentation for worker support before coding.
- If a worker cannot be created or fails, the same search runs on the page in pieces of `next()`, yielding between them.
- If no answer arrives in 5 s, the best action so far is played; without one, a simple legal shot (AC-91).
- Each request has an ID from `clockId` and `shotCount`. An answer is dropped if the state has changed. Leaving, surrender or rematch stops the search; a pause holds the answer until play continues.
- The bot's turn is visible: it "thinks" for at least 0.6 s, then the cue turns and pulls back for about 0.8 s. With reduced motion, the cue goes straight to its position.

### 8.5 Bot against bot

- Reuse the QA runner: `tests/sim/self-play.ts`, seeds in `tests/seeds/`. Add `tests/sim/bida-game.ts` as the adapter; it treats a shot and its settlement as one action.
- Checks after every action: accepted by the rules, 16 balls accounted for, no overlap above 0.1 unit, exactly one active seat.
- `bun test` includes 3 matches per level. The full series of 1,200 matches runs in `test:sim`, split by pairing and seed range.
- Breaks alternate, and the stronger level plays each seat equally often.
- **Tuning seeds and acceptance seeds are different ranges.** With 200 matches the measured rate varies by about 7 points either way, so tune to at least 75%, 75% and 92% to pass 65%, 65% and 85% reliably.
- Measure the time of one simulated shot first and write it in the report. If the full series would take more than 30 minutes, tell the Lead before reducing anything.

## 9. Acceptance criteria

U: unit test. S: seeded series. A: Aside.

| Code | What the check must show | Item | Check |
|---|---|---|---|
| AC-48 | All three modes open. With no Supabase settings and the network cut after loading, both local modes can be played to the end | 05 | A |
| AC-49 | Every option takes effect and is remembered per mode. Damaged links and stored values give defaults | 05 | U, A |
| AC-50 | Name, group and control follow the turn. Names of 0, 24, 25 and 500 characters do not break the layout | 05 | U, A |
| AC-51 | Reload while aiming, with ball in hand, in a pocket choice, and during a shot: same state, same shot result | 05 | U, A |
| AC-52 | Rotation keeps the match; a charge is cancelled and nothing is fired | 05 | A |
| AC-53 | Replaying the recorded actions through `applyAction` gives the same states | 06 | U |
| AC-54 | 100 states per level asked twice, on the page and in the worker, give the same action | 06 | U, A |
| AC-55 | Three pairings of 200 matches reach 65%, 65% and 85%; a draw is not a win | 06 | S |
| AC-56 | 200 matches per level against itself: no failure, at least 98% with a winner | 06 | S |
| AC-57 | Decision within 1.5 s at 4x slowdown, no task above 50 ms, nothing fired after leaving | 06 | A |
| AC-58 | Every decision type in seeded states is accepted by the rules | 06 | U |
| AC-59 | 1,000 Easy shots vary in angle and power and never choose an illegal target when a legal one is reachable | 06 | S |
| AC-84 | Mode choice, back, and every link in 5.3. The other eight games open as before | 05 | A |
| AC-87 | Table 6.3, for clock and bot | 05 | U, A |
| AC-88 | Replacing, choosing between modes, deleting after the result, damaged data, leaving | 05 | U, A |
| AC-89 | Two tabs: only one can play, and "Continue here" moves control without losing a shot | 05 | A |
| AC-90 | One press restarts; the other player breaks; the named winner is right in same-device mode | 05 | U, A |
| AC-91 | Worker blocked, crashing and silent: the bot still plays a legal shot | 06 | U, A |
| AC-92 | The cue is seen moving before the bot's shot; input is off and the menu works | 06 | A |

## 10. Effect on existing features

| Area | Must still work | Most likely to break |
|---|---|---|
| Lobby dialog, 8 other games | Create, join, options, links with `tab`, back button | The new step; URL without `mode` |
| Online billiards | Room page, scoreboard, invite | Scoreboard and header props |
| Result dialog, all games | Titles, sounds, rematch states | Named winner |
| Room header, all games | Code, invite, badge, leave dialog | Optional room code |
| Rules machine and engine | All tests of BIDA-01 and BIDA-02 | Moving `createRandom` |

## 11. Done

- Follows `../backlog.md` section 1 and the interim lint rule there.
- `features/bida/bot/` and `utils/local/` import neither React nor Supabase.
- FE plays one full match per mode in Aside before handing over. QA repeats it independently.
- GAME's report contains win rates, seeds, simulation time and final level values.
- The `simulateShot` report and the shown shot come from the same engine; QA compares final positions once per mode.
- Text exists in en, vi and ja. Icons follow D-26.

## 12. Decisions

In `../decisions.md`: D-28 saved match and storage keys, D-29 bot search by count, D-30 split of BIDA-04.

## 13. Open risks

1. **Simulation speed is not measured.** 48 shots per decision may exceed 1.5 s on a slow phone. The count is reduced first, then the win rates are checked again.
2. **Level gaps may not be reachable** with these values alone. Then GAME reports the measured rates before anyone changes AC-55.
3. **Same result on every browser** is expected but not proven. A saved shot is replayed on the same browser, so resume is safe.
4. **BIDA-04a does not exist yet.** Its interface in section 4 may change when it is built.
5. **Real phones** are needed to confirm smooth play while the bot thinks. Without one, this is reported as not tested.

## Changes

| Date | Change | Tell |
|---|---|---|
| 2026-12-24 | First version | GAME, FE, UI, QA |
