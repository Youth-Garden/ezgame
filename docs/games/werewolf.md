# Werewolf (Ma Sói)

A social deduction game for **6–12 players**. One or more Werewolves hide among the
villagers. Each night the Werewolves pick a victim; each day the village votes one
player out. The village wins when every Werewolf is gone; the Werewolves win when
they equal or outnumber the living villagers.

## Roles

| Role     | Faction  | Night action                                                                   |
| -------- | -------- | ------------------------------------------------------------------------------ |
| Werewolf | Werewolf | Votes for tonight's victim (with the other wolves)                             |
| Seer     | Village  | Inspects one player and learns if they are a Werewolf                          |
| Doctor   | Village  | Protects one player from tonight's attack (not the same player twice in a row) |
| Hunter   | Village  | When eliminated, shoots one living player before the game continues            |
| Villager | Village  | No night action; votes during the day                                          |

## Role table

| Players | Wolves | Seer | Doctor | Hunter | Villagers |
| ------- | ------ | ---- | ------ | ------ | --------- |
| 4–5     | 1      | 1    | 1      | 0      | 1–2       |
| 6       | 1      | 1    | 1      | 1      | 2         |
| 7–9     | 2      | 1    | 1      | 1      | 2–4       |
| 10–11   | 3      | 1    | 1      | 1      | 4–5       |
| 12      | 3      | 1    | 1      | 2      | 5         |

Built by `buildRoleDeck` in `src/features/werewolf/utils/werewolf-rules.ts`. The catalog
advertises 6–12 players (`games.werewolf.badge` / `players`); 4–5 player games still
work through the engine for testing.

## Turn flow

1. **Night — Doctor** (`NIGHT_DOCTOR`): the Doctor protects one living player, or
   skips. Cannot protect the same target two nights in a row
   (`CONSECUTIVE_PROTECT_FORBIDDEN`).
2. **Night — Werewolves** (`NIGHT_WEREWOLF`): every living Wolf votes for a victim.
   The phase advances only when all living Wolves have voted (or the timer runs
   out). Majority wins; a tie — or all abstaining — means nobody dies. A single
   Wolf's vote decides immediately, so 1-wolf games play exactly as before.
3. **Night — Seer** (`NIGHT_SEER`): the Seer inspects one living player (not
   themselves) and learns `WEREWOLF` or `VILLAGER`.
4. **Dawn** (`DAY_DAWN`): a short reveal — "Last night, X died" or "Nobody died
   last night" — shown for ~8 seconds, then the day vote starts. If the night
   victim was a Hunter, the Hunter shoots first (see below) and the reveal
   follows the shot.
5. **Day — Vote** (`DAY_VOTE`): every living player votes one player out (or
   waits). The host (or the timer) resolves the vote: most votes wins; a tie
   eliminates nobody. Then the next night starts.
6. **Game over** (`GAME_OVER`): faction end screen. Rematch = the host starts a
   new deal from the scoreboard or the New Match button.

Phases with no living actor are skipped automatically (for example, if the
Doctor is dead the night starts at the Werewolves).

## Hunter

When a Hunter is eliminated — by the night kill or by the day vote — the game
pauses in the `HUNTER_SHOT` phase and the Hunter shoots one living player. The
win check runs **after** the shot, so the shot can flip the outcome (for
example, a Hunter voted out at parity can shoot the last Wolf and win the game
for the village). If the shot kills another Hunter, that Hunter gets a shot too
(the chain continues until a non-Hunter is shot or the game ends). If the
Hunter does not choose in time, the shot is skipped and the game resumes.

## Multiplayer

There are **no bots** in the normal game. `useWerewolfGame` (the old local bot
lobby) is kept in the repo only for testing when explicitly asked for.

- **Room**: created from the lobby (`RoomSelectionDialog`). The creator picks
  the player count (6–12, default 8), the night-action timeout (15/30/45s,
  default 30s) and the day-vote timeout (30/60/90s, default 60s). These are
  stored in the room config (`POST /api/rooms`) and read back by the play page
  (`GET /api/rooms?code=`). The Instant Defeat toggle is hidden for Werewolf —
  running out of time skips the action instead of losing the game.
- **Waiting room**: presence on the Supabase channel `room-<CODE>`. The roster
  shows every joined player with their avatar; the earliest joiner is the host
  and starts the game once at least 6 players are present. Players who join
  after the game started become spectators.
- **Secret deal**: the host broadcasts `WEREWOLF_GAME_START { seed, playerIds }`.
  Every client runs the same seeded shuffle (`deriveWerewolfRoles`, mulberry32)
  and learns only its own role. Roles are never sent over the wire.
- **Authority**: the host holds the full match state and applies every action
  through `applyWerewolfAction` / `resolveDayVote` / `skipCurrentPhase`, then
  broadcasts a sanitized public state (`WEREWOLF_STATE_SYNC`) — phase, round,
  players (id, name, avatar, alive, vote), eliminations, winner, logs, and the
  pending Hunter shot. Night targets are never broadcast. Each client merges
  the public state with the roles it derived locally; the Seer computes their
  own inspection result locally from the deck.
- **Timers**: the host sets a phase deadline on every state sync and
  auto-advances on timeout (skip the night action, resolve the day vote,
  advance the dawn reveal, skip the Hunter shot). Clients show the countdown
  next to the round number.
- **Leaving**: a player who leaves mid-game is marked out after a 10-second
  grace period (or immediately on an explicit leave event). Leaving never wins
  the game for the other side. If the host leaves, the earliest remaining
  player becomes host and rebuilds the authoritative state from the last public
  state — pending night targets are lost in the handover (they are never
  broadcast), so a pending night kill/save may be skipped.
- **Events**: `WEREWOLF_GAME_START`, `WEREWOLF_ACTION`, `WEREWOLF_STATE_SYNC`,
  `WEREWOLF_REQUEST_SYNC` (late joiners ask the host to re-send the deal and
  state), `WEREWOLF_PLAYER_LEFT` — all in `RealtimeEventType`
  (`src/shared/types/room.ts`).

## UI

- Play page uses the shared shell: `PageTransition` + `RoomHeader` +
  `GameBoard` (640px stage) + scoreboard in the HUD slot — the same layout as
  Caro. The board never shows role images (that would leak hidden roles); the
  role dialog shows the local player's role image only.
- All text lives in the `werewolf` section of `src/messages/{en,vi,ja}.json`
  (phases, roles, board, scoreboard, dialog, play, win, dawn, hunter, lobby,
  error, log). Error codes (`lastErrorCode`) are translated in the play page.
- Config: `src/features/werewolf/config/werewolf-config.ts`
  (`minPlayers` 6, `maxPlayers` 12, night 30s, day vote 60s,
  `timeoutDefeat: false`).
- Images: banner `public/games/werewolf.png`, role tokens
  `public/games/werewolf/{werewolf,seer,villager,doctor,hunter}.png`
  (1024×1024, warm cream background; the style guide prefers 512×512, so a
  downscale is a possible polish step).

## Files

- `src/features/werewolf/utils/werewolf-rules.ts` — pure rules engine
  (`createWerewolfMatch`, `applyWerewolfAction`, `resolveDayVote`,
  `skipCurrentPhase`, `evaluateWerewolfWin`, `buildRoleDeck`,
  `deriveWerewolfRoles`, `createSeededRng`) + `werewolf-rules.test.ts`
  (16 tests: deck, doctor save, dawn, day vote, tie, consensus, Hunter
  incl. chain, Seer, invalid actions, seeded deal).
- `src/features/werewolf/hooks/use-werewolf-room.ts` — realtime hook
  (presence, deal, host authority, timers, leave handling, host migration).
- `src/features/werewolf/hooks/use-werewolf-game.ts` — old local bot lobby,
  kept for testing only.
- `src/features/werewolf/pages/werewolf-play-page.tsx` — shell + waiting room
  - board + scoreboard + role dialog.
- `src/features/werewolf/components/` — `werewolf-board`,
  `werewolf-scoreboard`, `werewolf-role-dialog`, `werewolf-waiting-room`.
- `src/features/werewolf/config/werewolf-config.ts` — game config.
- `src/features/werewolf/types/index.ts` — `WerewolfMatchState`,
  `WerewolfPublicState`, `WerewolfHunterShot`, enums.

## Known limitations

- The game log (`WerewolfRoundLog.messageKey`) is stored but not rendered in
  the UI yet.
- The scoreboard still receives the dead `currentTurn` / `winner` /
  `opponentProfile` props from the old layout; they are harmless but unused.
- Role tokens are 1024×1024; the image style guide prefers 512×512.
- Host migration loses pending night targets (see above).
