# Foundation Spec: FND-03, FND-02, FND-05

Updated: 2026-12-24. Owner: lead BA. Builder: FE. Checker: QA.
Code: `D:/learn/ezgame-team`, branch `ezgame-hoan-thien`. Paths below are relative to `src/` unless they start with `docs/` or `public/`. Defect IDs refer to `../inventory.md`, decisions to `../decisions.md`.

## 1. Goal

Every game fits the screen with its scoreboard visible, two tabs can play without Supabase, and both players always agree on how a match starts, runs out of time, ends and restarts.

Build order: **FND-03, FND-02, FND-05**. FND-06 (section 11.2) follows FND-03 and can run beside FND-02. Each is merged and checked before the next starts, because they share files.

## 2. Scope

| | In | Out |
|---|---|---|
| FND-03 | Play-page shell, header, scoreboard position, board sizing, touch targets, safe areas, manifest orientation | Lobby and About redesign, new visual style, Werewolf board layout (WOLF-01), billiards page (section 9) |
| FND-02 | Transport between tabs of one browser, presence, seats, leaving | Play between devices without Supabase, server-decided play (BIDA-08), shared-device mode (BOT-01) |
| FND-05 | Start, options, surrender, rematch, timeout, checks on incoming shared events | Per-game rules and board resync (P2 items), Rooms API security (PLAT-06), match history (PLAT-02) |

**No one edits `src/features/bida/` in these three items.** Work that needs it is marked **waiting for BIDA-00** and listed in section 9.

Users: host, guest, and a visitor who has no seat. There are no accounts. Without a server, a modified client can still cheat; these checks only stop mistakes, stale messages and wrong senders.

## 3. FND-03: responsive shell

### 3.1 Current state

- `shared/components/game-stage.tsx` centres the board and places the scoreboard with `absolute bottom-full` inside a `main` with `overflow-hidden`. On short screens the scoreboard is cut off.
- Boards are sized by width only. Caro uses `100vw` in `features/caro/components/caro-cell.tsx`.
- `min-h-screen` ignores the mobile browser bar. The viewport has no `viewportFit: "cover"`, so safe-area values are always 0.
- `public/manifest.json` locks the installed app to portrait.
- All shared `Button` sizes are 32 to 40 px high.
- `GAME_BOARD_MAX_WIDTH` exists twice with different Werewolf values (720 and 640).

### 3.2 Layouts

One DOM tree, two CSS arrangements. The switch is a media query, never a React branch, so rotation cannot remount the board.

| Layout | Applies when | Arrangement |
|---|---|---|
| **Stack** | Every other case | Header, action row (width 640 and up), scoreboard, board area, optional tray |
| **Side** | `(orientation: landscape) and (max-height: 500px)` | Board area on the left at full height. A rail on the right holds header, scoreboard, then tray |

Define the Side condition once as a Tailwind custom variant in `app/globals.css`. In Side the `sm:` rules also match, because the width is at least 640, so Side must override them: the header shows its mobile version (back, code, menu) and the action row is hidden. Surrender stays in the menu sheet.

Shell rules:

1. The play page is `100dvh` high and does not scroll in either layout. The board area takes the remaining space (`min-height: 0`) and is a size container.
2. Board size comes from that container: `cell = min((W - 2f) / columns, (H - 2f) / rows, (max - 2f) / columns)`, where `f` is the thickness of the board frame on one side. Use container units, not `vw`, `vh` or JavaScript measurement.
3. Outer padding is the larger of 8 px (12 px from 768 wide) and the matching `env(safe-area-inset-*)`.
4. Fixed parts have a height limit: header 56, action row 44, scoreboard 72, Word Grid tray 52, gaps 8 (12 from 768 wide). Captured pieces may not raise the scoreboard above 72; they shrink or show a count.
5. In Side, the rail is 240 to 360 wide and board plus rail are centred as a group.
6. If the board would be smaller than 260 px on its short side, it stays at 260 and the page may scroll vertically. In Stack the scoreboard is then sticky under the header.

### 3.3 Size per viewport

Expected outer board size in CSS px, with safe areas at 0. These are calculated from the rules, not measured. Tolerance is 8 px smaller; never larger than the space available.

| Viewport | Layout | Board area | Caro, Chess | Xiangqi | Animal Chess | Word Grid |
|---|---|---|---|---|---|---|
| 360x640 | Stack | 344x488 | 344x344 | 344x380 | 344x432 | 344x344 |
| 390x844 | Stack | 374x692 | 374x374 | 374x413 | 374x470 | 374x374 |
| 640x360 | Side, rail about 270 to 340 | up to 344 high | 344x344 | 311x344 | 275x344 | 344x344 |
| 844x390 | Side, rail 360 | up to 374 high | 374x374 | 338x374 | 298x374 | 374x374 |
| 768x1024 | Stack | 744x804 | 540x540 | 540x597 | 560x706 | 540x540 |
| 1366x768 | Stack | 1342x548 | 540x540 | 495x548 | 436x548 | 488x488 |
| 1920x1080 | Stack | 1896x860 | 540x540 | 540x597 | 560x706 | 540x540 |

Games without a fixed board:

| Game | Stack | Side |
|---|---|---|
| Word Duel | Word history fills the space and scrolls inside. Input at the bottom | History on the left; scoreboard and input in the rail |
| Vocab Blitz | Question and answers fill the space. Only a long question scrolls inside | Question on the left; scoreboard in the rail |
| Werewolf | Page scrolls. Only `dvh`, safe areas and header change here | Same |
| Billiards | Unchanged; section 9 | Unchanged; section 9 |

### 3.4 Touch targets

- `shared/components/ui/button.tsx`: on coarse pointers every size is at least 44x44. On a mouse, sizes stay as they are.
- Add `size="cell"` with no minimum size, for buttons that are board cells: `caro-cell.tsx`, `word-grid-board.tsx`, and the letter keys in `word-input-bar.tsx`. Without it, the 44 px minimum would break the Caro grid.
- Remove size overrides that defeat this, such as `h-7` on the room code in `room-header.tsx`.
- Board cells are exempt from 44 px (D-21), because 15 columns cannot reach it on a phone. Minimums: Caro 15x15 21 px, Caro 12x12 26 px, all other boards 32 px. Letter keys: at least 28 wide and 44 high.

### 3.5 Files

| File | Change |
|---|---|
| `shared/components/game-stage.tsx` | Shell, both layouts, slots for scoreboard, actions, board, tray |
| `shared/components/game-board.tsx`, `shared/types/room.ts` | One source for maximum width, in `game-board.tsx`. Keep Werewolf at 720, the value in use |
| `shared/components/room-header.tsx` | Side version. The file has 342 lines: split it below 300 |
| `shared/components/game-scoreboard.tsx`, `shared/components/player-avatar.tsx` | Height limit, narrow rail |
| `shared/components/game-action-bar.tsx` | Hidden in Side |
| `shared/components/ui/button.tsx` | Coarse pointer minimum, `cell` size |
| `shared/components/result-dialog.tsx`, `match-start-vs-dialog.tsx`, `mobile-room-actions-sheet.tsx` | Fit 360 px height |
| `app/layout.tsx`, `app/globals.css`, `public/manifest.json` | `viewportFit: "cover"`, `interactiveWidget: "resizes-content"`, Side variant, orientation `any` |
| `features/{caro,chess,xiangqi,animal-chess,word-grid}/components/*board*.tsx`, `caro-cell.tsx` | Size from the container. Xiangqi move rings scale with the cell |
| `features/{word-duel,vocab-blitz,word-grid}/pages/*-play-page.tsx` | Fill the slots; remove fixed `min-h` and `max-h` |
| `features/werewolf/pages/werewolf-play-page.tsx` | `dvh` and safe areas only |
| `docs/DESIGN_SYSTEM.md` | Layout and target rules |

### 3.6 Acceptance criteria

Check: **U** unit test, **A** Aside, **R** real phone. "Matrix" means all seven viewports.

| Code | Criterion | Check |
|---|---|---|
| FND-AC-01 | When any of the 7 `GameStage` games is open at any matrix size, then the scoreboard and the whole board are inside the viewport and do not overlap | A |
| FND-AC-02 | When a play page of those 7 games is open at any matrix size, then the document scrolls neither horizontally nor vertically | A |
| FND-AC-03 | When a board game is open at a matrix size, then its board matches table 3.3 within tolerance and its cells are square within 1 px | A |
| FND-AC-04 | When the viewport is 640x360 or 844x390, then the board is on the left and header, both names, turn and clock are readable in the rail | A |
| FND-AC-05 | When the viewport rotates or changes height during a match, then board, turn, clock, selected piece and typed text are kept and the board is not remounted | A |
| FND-AC-06 | When the height changes by 60 px, as with a browser bar, then nothing is cut off and the board resizes within the new space | A |
| FND-AC-07 | When the pointer is coarse, then every control except board cells and letter keys is at least 44x44 px, and controls do not overlap | A |
| FND-AC-08 | When the pointer is a mouse, then button sizes are the same as before | U, A |
| FND-AC-09 | When a board is at its smallest matrix size, then its cells meet the minimums in 3.4 and tapping the centre of each corner cell selects that cell | A |
| FND-AC-10 | When the phone has a notch or home bar, then no control or board edge lies under it in either orientation | R |
| FND-AC-11 | When a phone keyboard is open in Word Duel in portrait, then required letter, clock and input are visible. In landscape, at least the input is visible | R |
| FND-AC-12 | When the height is 280 px in landscape, then the board stays at least 260 px and everything can be reached by vertical scrolling | A |
| FND-AC-13 | When the result, VS, surrender, rules or menu dialog opens at 640x360, then its title and all its buttons can be reached | A |
| FND-AC-14 | When a side has captured the maximum number of pieces, then the scoreboard is still at most 72 px high in Stack | A |
| FND-AC-15 | When the installed app is rotated, then it follows the device orientation | R |
| FND-AC-16 | When the game types are listed, then each has exactly one maximum width and no second table exists | U |

## 4. FND-02: local transport

### 4.1 Current state

- `shared/hooks/use-room-realtime.ts` does nothing when Supabase is not configured, and `sendEvent` drops events silently. README promises BroadcastChannel play that does not exist.
- Any other peer counts as the opponent, so a third visitor takes a player role. A role conflict is settled by client ID, so a newcomer can push a seated player out of their role.
- Duplicating a tab copies `sessionStorage`, so two tabs can share one `client_id`.
- Werewolf (`features/werewolf/hooks/use-werewolf-room.ts`, `bots/bot-client.ts`) opens its own Supabase channel.

### 4.2 Choosing the transport

One pure function decides once per page load:

| Supabase configured | BroadcastChannel available | Transport |
|---|---|---|
| Yes | Any | `SUPABASE` |
| No | Yes | `LOCAL` |
| No | No | `NONE` |

- "Configured" is the existing `isSupabaseConfigured()`.
- **A Supabase failure never falls back to `LOCAL`.** Otherwise two players could sit in different rooms with the same code. It keeps retrying and shows that it is reconnecting.
- `LOCAL` works only between tabs of one browser profile on the same origin. The UI says so (4.6).

### 4.3 Interface

New folder `shared/lib/realtime/`:

| File | Content |
|---|---|
| `room-channel.ts` | `TransportKind`, `ChannelStatus` (`CONNECTING`, `READY`, `RECONNECTING`, `CLOSED`), and the `RoomChannel` interface: `join(presence)`, `updatePresence`, `send(event): Promise<boolean>`, `leave()`, and callbacks for peers, event and status |
| `select-transport.ts` | The table in 4.2 |
| `supabase-room-channel.ts` | Existing Supabase behaviour moved here, same channel name and event name |
| `local-room-channel.ts` | BroadcastChannel version |
| `local-presence.ts` | Pure presence rules, with the clock passed in |
| `room-seats.ts` | Pure seat rules (4.5) |

`use-room-realtime.ts`, `use-werewolf-room.ts` and `bot-client.ts` use only this interface. `useRoomRealtime` keeps its current return values and adds `transportKind`, so billiards needs no edit. `send` returns `false` when nothing was sent. Neither transport delivers an event to its own sender. Each bot keeps its own channel instance.

### 4.4 Local presence

Channel name: `room-<CODE>`, the same as Supabase.

| Message | Sent when | Effect |
|---|---|---|
| `HELLO` | Joining, or returning from the back/forward cache | Others add the peer and reply `PRESENCE` |
| `PRESENCE` | Reply to `HELLO`, or own data changed | Add or update the peer |
| `PING` / `PONG` | A visible tab pings every 2 s; every tab answers at once | Marks the peer as alive |
| `ID_TAKEN` | A `HELLO` has my `client_id` but another page's connection ID | The newcomer creates a new `client_id`, drops the copied `role_<CODE>`, and joins again |
| `BYE` | `pagehide`, or leaving the room | Remove the peer at once |
| `EVENT` | Game event | Passed to the game |

- A peer that misses three pings (6 s) is removed. Any later message brings it back.
- **Only a visible tab may remove silent peers.** Browsers slow timers in hidden tabs, so a hidden tab cannot judge silence. After becoming visible it pings for a full 6 s before removing anyone.
- `PONG` is sent from the message handler, not a timer, so a hidden opponent still answers.
- The connection ID is random per page load and kept in memory only. No new storage keys.

### 4.5 Seats

Every client computes seats from the same peer list with the same pure function, on both transports. Seats apply to the 8 two-player games; Werewolf keeps its own rules.

1. A visitor with `?role=SPECTATOR` never takes a seat.
2. Others are ordered: players in the current match; then the player whom a seated player names as their opponent (this holds the place of someone reloading); then by join time; then by client ID.
3. The first two are seated. The first keeps the role they asked for; the second gets the other role.
4. Everyone else gets `SPECTATOR` and has no effect on the match.
5. During a match the seats do not change.

Presence gains three optional fields: `connectionId`, `inMatch`, `opponentId`. `isOpponentOnline` and `opponentProfile` follow the seated opponent only.

### 4.6 Leaving and states

| Situation | Result |
|---|---|
| Opponent reloads and returns within 4 s | No visible change |
| Opponent closes the tab | Shown offline after 4 s; the existing 15 s wait then gives the win (about 19 s in total) |
| Opponent's tab crashes | Same, plus up to 8 s to notice |
| Opponent returns before the win is given | The pending win is cancelled |
| Player leaves before the match starts | Seat opens at once for the next visitor |

| State | What the player sees |
|---|---|
| Connecting | Existing waiting state |
| `LOCAL` | Badge "This browser only" instead of "Offline". The invite dialog explains that the link works only in another tab of this browser |
| `NONE` | "Online play is not available in this browser", with a button to the lobby |
| Reconnecting | Badge "Reconnecting"; the board cannot be played |

All text goes in `messages/{en,vi,ja}.json`. The Werewolf text that says multiplayer cannot start without Supabase is replaced.

### 4.7 Files

New: the folder in 4.3 with tests. Changed: `shared/hooks/use-room-realtime.ts`, `shared/lib/supabase.ts` (no client created on import), `shared/types/room.ts` (presence fields), `shared/utils/room-role.ts`, `shared/store/app.store.ts`, `shared/components/providers/updater/hooks/use-sync-network.ts`, `shared/components/room-header.tsx`, `shared/components/invite-share-dialog.tsx`, `features/werewolf/hooks/use-werewolf-room.ts`, `features/werewolf/bots/bot-client.ts`, `features/werewolf/components/werewolf-waiting-room.tsx`, `messages/*.json`, `README.md` (two-tab section), `docs/ARCHITECTURE.md`, `docs/ONLINE_MULTIPLAYER_GUIDE.md`.

Werewolf moves last, as a separate commit, so it can be reverted alone.

### 4.8 Acceptance criteria

| Code | Criterion | Check |
|---|---|---|
| FND-AC-17 | When each row of table 4.2 is given, then the listed transport is chosen | U |
| FND-AC-18 | When Supabase is configured but fails to connect, then the transport stays `SUPABASE` and the player sees "Reconnecting" | U |
| FND-AC-19 | When two tabs open the same room without Supabase, then each shows the other online within 2 s and they have opposite roles | A |
| FND-AC-20 | When one tab makes a move in each of Caro, Chess, Xiangqi and Animal Chess, then it appears once in the other tab within 500 ms | A |
| FND-AC-21 | When one tab is hidden for 60 s, then neither player is shown as offline | A |
| FND-AC-22 | When a tab is closed, then the other shows it offline after 4 to 6 s and receives the win after 19 to 22 s in total | A |
| FND-AC-23 | When a peer stops without `BYE`, then a visible tab removes it after 6 to 8 s and a hidden tab does not remove it | U |
| FND-AC-24 | When a player reloads and returns within 4 s, then the other side sees no offline state and both roles are unchanged | A |
| FND-AC-25 | When a tab is duplicated, then the copy gets a new client ID and the other role, and the original is unchanged | U, A |
| FND-AC-26 | When both clients ask for the same role, then both compute the same seats, whatever the order of the peer list | U |
| FND-AC-27 | When a third visitor joins, with any client ID, then both seats stay and the visitor is `SPECTATOR` | U, A |
| FND-AC-28 | When a player reloads during a match while a third visitor waits, then the player gets the seat back | U |
| FND-AC-29 | When a page leaves the room, then its channel, timers and listeners are closed, and entering again gives one peer, not two | U, A |
| FND-AC-30 | When the transport is `LOCAL`, then the badge and invite text say so in en, vi and ja, and no request goes to a Supabase address | A |
| FND-AC-31 | When neither transport is available, then the unavailable message appears and no action is lost silently | U |
| FND-AC-32 | When Werewolf runs in a development build without Supabase, then bots join and a game reaches its result | A |
| FND-AC-33 | When Supabase is configured, then the same transport tests pass against a fake Supabase channel | U |
| FND-AC-34 | When events are sent or received in a production build, then their content is not written to the console | U |

## 5. FND-05: shared match flow

### 5.1 Current state

- The automatic start sends `GAME_START` without game data, and the guest starts on its own without waiting for it (D-01, D-02).
- All eight two-player games ignore the options chosen in the lobby. The panel shows billiards options and "16 Balls" for word games.
- Each game handles surrender itself; the three word games ignore it on the receiving side (D-04). Dialog text is hard-coded in English.
- Each client runs its own clock, so they can disagree (D-08). A fresh client can answer a sync request with an opening board (D-06).

### 5.2 Migrating safely

`useGameRoom` gets `matchFlow`, an enum with `LEGACY` (default) and `SHARED`. `LEGACY` behaves exactly as today, so billiards works without an edit. The other seven games pass `SHARED`. `LEGACY` is deleted when billiards moves (section 9).

Order: pure modules with tests, lobby options, hook, Caro, then Chess, Xiangqi, Animal Chess, then the three word games. One commit per game.

### 5.3 Start

`GAME_START` payload, sent only by the host:

| Field | Type | Meaning |
|---|---|---|
| `matchId` | string | New for every match, including rematches |
| `round` | number | 1, then +1 per rematch |
| `startedBy`, `timestamp` | existing | Kept |
| `hostId`, `guestId` | string | Client IDs of the seated players |
| `startingPlayer` | `PlayerRole` | `HOST` in all seven games, as today |
| `settings` | `MatchSettings` | Section 5.4. The host's values apply to both |
| `starterWord` | string, optional | Word Duel |
| `questions` | array, optional | Vocab Blitz |
| `grid` | array, optional | Word Grid |

Flow:

1. Both seats are filled and the VS screen plays.
2. The host builds the game data with a `createMatchSetup(settings)` function supplied by the page, then sends `GAME_START`.
3. **Both** clients start by applying that payload through one `onMatchStart(payload)` callback. The guest never starts alone.
4. If the guest has no payload 3 s after the VS screen, it sends `REQUEST_ROOM_SYNC`, and again every 3 s. After 15 s it shows "Could not start the match" with retry and lobby buttons.
5. The same `matchId` applied twice changes nothing.

Every event sent in `SHARED` mode carries `meta: { matchId, senderId }`, added and removed by `useGameRoom`. Game code does not see it.

**Reload.** A joining client asks for sync before it may start anything. Whoever has the active match, host or guest, replies with the original `GAME_START` plus `resume: { currentTurn, turnIndex, remainingMs }`; the game then sends its board as today. The VS screen is skipped. A client without an active match never replies, and the hook does not pass the request to the game. Restoring the board correctly remains with CHESS-01, ANIMAL-01, XIANGQI-01 and the WORD items. If both players reload together, the match is lost and a new one starts.

### 5.4 Options

New `shared/utils/match-settings.ts`: `resolveMatchSettings(gameType, rawConfig: unknown)` returns valid settings. Any missing or disallowed value becomes the default. The lobby reads the same table, so options and validation cannot differ.

`TimeoutPolicy` enum: `PASS_TURN`, `DEFEAT`, `LOSE_LIFE`, `FOUL`, `NONE`.

| Game | Seconds (default in bold) | Policy | Other | Lobby shows |
|---|---|---|---|---|
| Caro | 15, **30**, 45, 60 | **`PASS_TURN`** or `DEFEAT` | Board 12 or **15** | Time, timeout switch, size |
| Xiangqi | 30, **45**, 60, 90 | `DEFEAT` | - | Time |
| Chess | 30, **45**, 60, 90 | `DEFEAT` | - | Time |
| Animal Chess | 20, **30**, 45, 60 | `DEFEAT` | - | Time |
| Word Duel | 10, **15**, 20, 30 | `LOSE_LIFE` | - | Time |
| Word Grid | 15, **20**, 30, 45 | `PASS_TURN` | - | Time |
| Vocab Blitz | 5, **10**, 15, 20 per question | `NONE` | - | Time, labelled "per question" |
| Billiards | 30, **45**, 60, 90 | `FOUL` | - | Time. **Effect waiting for BIDA-00** |
| Werewolf | Unchanged | Own flow | - | Unchanged |

- Defaults are today's running values. Vocab Blitz uses 10 because the page does, although its config says 15; correct the config.
- The host reads `config` from `GET /api/rooms?code=`, retrying once. If that fails, defaults apply and both players see a short notice.
- Until billiards is connected, its time option is hidden rather than shown without effect.
- The active settings are shown to both players on the VS screen.

### 5.5 Room capacity

A visitor who is `SPECTATOR` because both seats are taken sees "This room is full" with a lobby button, and no board. If a seat opens before the match starts, they take it. Watching a match is out of scope here; billiards adds it in BIDA-08 (AC-79).

### 5.6 End of match and surrender

`useGameRoom` owns the end of the match: `finishMatch({ winner, reason })`, with reason enum `NORMAL`, `SURRENDER`, `TIMEOUT`, `OPPONENT_LEFT`.

- The first end of a match counts; later ones are ignored.
- On ending, the host sends a new event, `MATCH_RESULT { winner, reason }`. **If the clients disagree, the guest adopts the host's result** and the open dialog is updated, not opened twice.
- Surrender: confirm, end locally, send `PLAYER_SURRENDER`. The receiver ends the match with itself as winner. Games remove their own surrender code.
- Surrender is available only to seated players in a running match. Dialog text moves to messages.
- The result dialog states the reason.

### 5.7 Rematch

| State | Dialog |
|---|---|
| None | "Rematch" button |
| Requested by me | Waiting, button disabled |
| Requested by the opponent | "Accept" button |
| Opponent offline | Rematch removed; "Opponent left" |

- Both pressing "Rematch" at the same moment counts as accepted.
- After acceptance the host sends a new `GAME_START` with a new `matchId` and `round + 1`. **Only that payload resets the game**, once per client. `REMATCH_ACCEPT` alone resets nothing.
- Roles, starting player and settings stay the same. Game data (word, questions, grid) is new.
- Events from the previous match are ignored by `matchId`.

### 5.8 Timeout

**The host decides every timeout. A client never applies one from its own clock.**

1. Each turn has `turnIndex`, supplied by the game: the number of completed turns.
2. Both clients show a countdown from the moment they see the turn start. At zero the guest shows 0 and waits.
3. The host's timer uses elapsed time, not animation frames, so it also works in a hidden tab. It waits 1 s after the deadline for a move already on its way; a move that arrives in that second counts.
4. The host then sends one ruling: `GAME_TIMEOUT_PASS_TURN` (for `PASS_TURN` and `LOSE_LIFE`) or `GAME_TIMEOUT_DEFEAT`, both with `turnIndex` added.
5. Both clients apply it through `onTurnTimeout({ player, policy, nextTurn })`. For `DEFEAT` the hook calls `finishMatch`.
6. If the guest has no ruling 3 s after zero, it sends a new event, `GAME_TIMEOUT_CLAIM { turnIndex }`, every 3 s. The host checks its own clock and rules at once if the time is over. This covers a host tab slowed down by the browser.
7. A ruling with an old `turnIndex` is ignored. One with a newer `turnIndex` makes the guest request sync.
8. If the player on turn is offline, the clock keeps running. If the host is offline, no ruling is made and the disconnect rule in 4.6 applies.

Vocab Blitz has no turns: each client times its own questions with the shared setting, and WORD-02 defines the end. `useTurnTimer` keeps its interface, because billiards uses it.

### 5.9 Checks on incoming events

One pure function, `acceptSharedEvent(event, context)`, runs before any handler in `SHARED` mode. An event is dropped, with a development-only log, when:

- the sender is not the seated opponent;
- `matchId` is not the current match (except `GAME_START` and `REQUEST_ROOM_SYNC`);
- `GAME_START`, `MATCH_RESULT` or a timeout ruling does not come from the host. Exception: a `GAME_START` with `resume` may come from the guest;
- the role in the payload (`player`, `from`, `acceptedBy`) is not the sender's role;
- the payload has a wrong shape, or its settings are not allowed for the game;
- the match is over, except for rematch events, `MATCH_RESULT` and sync.

The page may also pass `validateRemoteMove(event)`. FND-05 provides the hook; the P2 items write the rule for each game.

### 5.10 Files

| File | Change |
|---|---|
| `shared/types/room.ts` | Payload fields, `MATCH_RESULT`, `GAME_TIMEOUT_CLAIM`, new enums |
| New `shared/types/match.ts` | `MatchSettings`, `MatchStartPayload`, `MatchFlow`, `MatchEndReason`, `TimeoutPolicy` |
| New `shared/utils/match-settings.ts`, `match-events.ts`, `match-clock.ts`, `match-lifecycle.ts` | Pure rules, each with a test file |
| New `shared/hooks/game-room/use-match-lifecycle.ts`, `use-match-clock.ts` | React side of the rules |
| `shared/hooks/use-game-room.ts`, `shared/hooks/game-room/use-match-vs-trigger.ts` | Use the new hooks in `SHARED` mode; stay below 300 lines |
| `shared/components/result-dialog.tsx`, `match-start-vs-dialog.tsx` | Reason, rematch states, settings summary |
| New `shared/components/room-full-notice.tsx` | Section 5.5 |
| `features/lobby/components/room-selection-dialog.tsx`, `room-selection/game-options-panel.tsx`, `room-create-tab.tsx` | Options from the shared table; no foreign text for word games |
| `features/{caro,chess,xiangqi,animal-chess,word-duel,word-grid,vocab-blitz}/pages/*-play-page.tsx`, and their `hooks` and `config` | Move to `SHARED`; remove own surrender, timeout and start code |
| `messages/*.json`, `docs/API.md`, `docs/SRS.md`, `docs/games/*.md` | Text and documents |

`app/api/rooms/route.ts` does not change; it already stores and returns `config`.

### 5.11 Acceptance criteria

| Code | Criterion | Check |
|---|---|---|
| FND-AC-35 | When the VS screen ends, then both clients hold the same `matchId`, settings and starting player | U, A |
| FND-AC-36 | When Word Duel, Vocab Blitz or Word Grid starts, then both clients show the same starter word, questions or grid | A |
| FND-AC-37 | When `GAME_START` is lost, then the guest does not start alone, asks again, and starts after the reply | U |
| FND-AC-38 | When the same `GAME_START` arrives twice, then the match is not reset | U |
| FND-AC-39 | When the host or the guest reloads during a match, then `matchId`, turn and remaining time (within 2 s) are kept, and no VS screen or new match appears | U, A |
| FND-AC-40 | When a client without an active match receives a sync request, then it sends nothing | U |
| FND-AC-41 | When each game and each invalid or missing setting is given, then the result matches table 5.4 | U |
| FND-AC-42 | When a room is created with a non-default time in each of the seven games, then both clients count from that time | A |
| FND-AC-43 | When Caro is created at 12x12, then both clients have a 12x12 board and a win works at its edges | U, A |
| FND-AC-44 | When the lobby opens for each game, then it shows only the options in table 5.4 and no text about another game | A |
| FND-AC-45 | When the room settings cannot be read, then both clients use the same defaults and see the notice | U, A |
| FND-AC-46 | When a third visitor opens a full room, then they see the full-room notice and the match is unaffected | A |
| FND-AC-47 | When a player surrenders in any of the seven games, then both see one result with the right winner and the reason | A |
| FND-AC-48 | When both surrender at the same moment, then both clients end with the host's result | U |
| FND-AC-49 | When a surrender and a winning move cross, then both clients end with the host's result and one dialog | U |
| FND-AC-50 | When a rematch is accepted in any of the seven games, then each client resets once and the board, scores, clock and result are new | U, A |
| FND-AC-51 | When both request a rematch at the same moment, then one new match starts | U |
| FND-AC-52 | When the opponent leaves after the match, then rematch is no longer offered and no win or loss is changed | U, A |
| FND-AC-53 | When a late event from the previous match arrives, then the new match is unchanged | U |
| FND-AC-54 | When time runs out in Caro with each policy, then both clients show the same next turn or the same loser | U, A |
| FND-AC-55 | When time runs out in Chess, Xiangqi or Animal Chess on either side, then the player on turn loses on both clients | U, A |
| FND-AC-56 | When time runs out in Word Duel or Word Grid, then exactly one life is lost, or one turn passes, on both clients | U, A |
| FND-AC-57 | When a move arrives within 1 s after the deadline, then it counts and there is no timeout. After that, the timeout counts and the move is ignored | U |
| FND-AC-58 | When the host tab is hidden as time runs out, then both clients get the ruling within 5 s of zero | A |
| FND-AC-59 | When a ruling is repeated or has an old `turnIndex`, then nothing changes | U |
| FND-AC-60 | When an event breaks any rule in 5.9, then it is dropped and state is unchanged; one test per rule | U |
| FND-AC-61 | When a game uses `LEGACY`, then the events it sends and receives are the same as before FND-05 | U |
| FND-AC-62 | When any text from this section appears, then it is in the active language: en, vi or ja | A |

## 6. Regressions to protect

QA records the current behaviour in QA-01 before FND-03 starts. After each item, all nine games are checked.

| Game | Must still work | Most likely to break |
|---|---|---|
| Caro | Five in a row, winning line, last-move mark, sync only when moves exist | Cell size and 44 px buttons; 12x12 board |
| Xiangqi | Board flipped for Black, check display, captured pieces | Move rings, river text, tall scoreboard |
| Chess | Board flipped for Black, coordinates, promotion, check display | Turn after a timeout |
| Animal Chess | River and trap drawing, piece art, board flipped for the second player | 7:9 board in Side layout |
| Word Duel | Word checks, lives, on-screen letter keys | Phone keyboard, double life loss on timeout |
| Word Grid | Path selection and undo by tapping, claimed colours | Tray height, grid from the payload |
| Vocab Blitz | Eight questions, answer reveal, score | Timing without turns |
| Werewolf | Host change, 10 s leave grace, roles hidden, bots, chat, 6 to 16 players | Moving to the new channel interface |
| Billiards | A full two-player match exactly as after BIDA-00, table upright and horizontal | Header height, larger buttons, seats, shared rematch code |

Also: the 6 existing tests for opponent disconnect, both themes, sound on and off, room creation and joining by code and by link.

## 7. Done

FND-03 starts with defect Q-01 (Caro grid not visible, board not square). Lint follows the interim rule in `../backlog.md`, section 3.

Each item follows `../backlog.md` section 1. In addition:

- FE runs its own screens in Aside before handing over; QA repeats the check independently.
- Pure modules import neither React nor Supabase.
- Every defect that has an ID here gets a test that failed before the fix.
- Type check, lint, build and the full test run wait until the Lead says the machine has room.

## 8. Decisions made here

Recorded in `../decisions.md`: D-21 board cells and 44 px, D-22 no fallback from Supabase to local, D-23 host decides timeouts and results, D-24 a full room shows a notice, D-25 legacy flow for billiards.

## 9. Waiting for BIDA-00

| Work | Where it is done |
|---|---|
| Billiards page in the new shell: `dvh`, safe areas, Side layout, controls beside the table | BIDA-03 and BIDA-07, AC-66 to AC-69 |
| Billiards turn time from the room, timeout as a foul | BIDA-04b |
| Billiards on `SHARED`: start payload, surrender, rematch with the other player breaking (B-10, AC-23) | BIDA-04b, then delete `LEGACY` |

Until then QA only checks that billiards has not become worse. FND-03, FND-02 and FND-05 can be finished without these three rows.

## 10. Open risks

1. **Real phones.** Safe areas, keyboard and installed-app rotation (FND-AC-10, 11, 15) cannot be proven by resizing a desktop browser. Without a phone they are reported as not tested.
2. **Coarse pointer in Aside.** It is not known whether Aside can emulate it. If not, FND-AC-07 needs a phone, or a check of the CSS rule only.
3. **Caro 15x15 on a phone.** Cells are about 21 px, so wrong taps are likely. CARO-01 adds two-step placing by touch (section 11.3). Until then wrong taps remain possible.
4. **Hidden tabs.** Browsers may freeze a tab hidden for several minutes. The opponent is then treated as gone and returns on the next message.
5. **Supabase is untested.** The adapter is tested against a fake channel only, until credentials exist.
6. **Room options live in server memory.** A restart or a second server process loses them and defaults apply.
7. **Size table is calculated.** If real frames differ, the rules in 3.2 win and the table is corrected.

## 11. Additions from the QA baseline

Source: `qa-baseline.md`, commit `98ee151`. These criteria continue the same numbering.

### 11.1 FND-03: add to the current work

| Code | Criterion | Check |
|---|---|---|
| FND-AC-69 | When the pointer is coarse, then FND-AC-07 also holds on the lobby, about, not-found and error pages, in the site header and in dialogs. Links inside a sentence are exempt | A |

**List for FE:**

1. Add FND-AC-69. Still too small in the branch when read on 2026-12-25: `shared/components/ui/tabs.tsx` (own button, not the shared one), the logo link in `shared/components/site-header.tsx`, the "About" link in `features/lobby/pages/lobby-page.tsx`, and the back link in `app/about/page.tsx`. A separate commit at the end of FND-03 is fine.
2. Q-08 needs nothing new. It is covered by FND-AC-01 to 06 and 12; QA repeats its measurements against them.
3. Do not build the Caro two-step placing now. Only keep the shell's `tray` slot usable for Caro: a 52 px tray in Stack, and in the rail in Side.
4. Leave Q-07, Q-10 and Q-11 out of this branch. They are FND-06.

### 11.2 FND-06: lobby and dialogs

| Code | Criterion | Check |
|---|---|---|
| FND-AC-63 | When the lobby is used by keyboard, then Tab reaches every available game in reading order with visible focus, Enter and Space open it, and its name is the game title. An unavailable game is announced as unavailable and does not open | A |
| FND-AC-64 | When a link the app writes is opened in a new tab (`room` with each tab or none, `search`, `profile`), then that dialog opens once. An unknown dialog or game shows the lobby without an error | U, A |
| FND-AC-65 | When a dialog opened by a link is closed, then its parameters leave the URL and a reload does not open it again | A |
| FND-AC-66 | When a dialog or sheet is open, then it has the role `dialog`, is modal, and is named by its title. A dialog without a visible title has a translated label | A |
| FND-AC-67 | When a dialog opens, then focus moves into it and Tab stays inside. When it closes, focus returns to the control that opened it, if that still exists | A |
| FND-AC-68 | When dialogs are stacked and Escape is pressed, then only the top one closes. A dialog that may not be dismissed stays open | A |

Notes for FE:

- **Q-07:** use a real button for the card, not a `div` with a role. `features/lobby/components/game-card.tsx`.
- **Q-10:** the dispatcher should keep a request until its handler registers, then deliver it once. Do not depend on component order or a delay. `profile` has no registered handler at all, so it needs one. `rules` is parsed but the app never writes it; remove it or register it.
- **Q-11:** solve it once in `shared/components/ui/dialog.tsx`, `ui/sheet.tsx` and `shared/components/portal/portal-renderer.tsx`, not per dialog.
- **Escape** is handled both by `Dialog` and by the portal renderer, so stacked dialogs can close together. Keep one handler.
- The about and not-found pages put a button inside a link, which AGENTS.md forbids and which gives two Tab stops. Fix them here.
- `ui/dialog.tsx` and `ui/sheet.tsx` are changed in FND-03, so start after it is merged. ICON-01 follows FND-06 for the same reason.

### 11.3 CARO-01: placing on small cells

Decision D-31. Built in CARO-01, not in FND-03.

| Code | Criterion | Check |
|---|---|---|
| FND-AC-70 | When a player taps an empty Caro cell by touch and cells are smaller than 32 px, then a preview piece appears with its row and column marked, and no move is made or sent | U, A |
| FND-AC-71 | When a preview is shown, then tapping another empty cell moves it, and tapping the same cell or the "Place" button (at least 44x44 px) makes the move exactly once | U, A |
| FND-AC-72 | When a mouse, pen or keyboard is used, or cells are at least 32 px, then one action places the piece as today | U, A |
| FND-AC-73 | When the turn ends for any reason, including time, or the match ends, then the preview disappears and is not played | U |
| FND-AC-74 | When the phone rotates, then the preview stays on the same cell. If cells are now at least 32 px, "Place" still works | A |

The input type is read from the pointer event, not from the device, so a laptop with a touch screen behaves correctly for both.

## Changes

| Date | Change | Tell |
|---|---|---|
| 2026-12-24 | First version, FND-AC-01 to FND-AC-62 | FE, UI, QA, GAME |
| 2026-12-25 | Section 11 from the QA baseline: FND-AC-69 for FND-03, new item FND-06 with FND-AC-63 to 68, Caro placing FND-AC-70 to 74 | FE, UI, QA |
