# Werewolf (Ma Sói)

> **Status: SOURCE OF TRUTH — rewritten 2026-11-28 (Step 1 of
> `docs/plans/werewolf-roles-and-rules-plan.md`). Phase 1: 8 roles.**
> No role, rule or number in this doc is unsourced — every role cites at
> least one source from the Sources table below. Do not change a rule here
> without updating the engine (`werewolf-rules.ts`) and the guide
> (`werewolf-rules-content.tsx`) to match.

A social deduction game for **6–12 players**. One or more Werewolves hide
among the villagers. Each night the Werewolves pick a victim; each day the
village votes one player out. The village wins when no living player counts
as a Wolf (see [Win conditions](#win-conditions)); the Werewolves win when
the Wolf count equals or outnumbers the living villagers.

## Sources

Every role below cites at least one of these. Where sources disagree (e.g.
night order, Doctor vs Guardian naming), this doc says so and records the
picked rule.

| #   | Source                                                               | URL                                                                   | What it contributed                                                                                                                                                 |
| --- | -------------------------------------------------------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | GameClique — Werewolf Game Roles Explained                           | https://www.gameclique.app/en/werewolf/roles/                         | 13-role table (team / ability / wakes up), per-role detail, night order, role mix by player count 6–18                                                              |
| S2  | KraftyLab — Werewolf Game Rules, Roles and a Free Online Role Dealer | https://www.kraftylab.com/blog/werewolf-game                          | Core + Hunter + Witch; role table 7–20 players; moderator night script (wolves → Doctor → Seer → Witch)                                                             |
| S3  | Hangtime — How to Play Werewolf (the Party Game)                     | https://hangtime.games/rules/werewolf                                 | Classic roles incl. Bodyguard (= Doctor), Witch, Hunter, Cupid, Little Girl; role table with "good roles to add" per count                                          |
| S4  | Handcrafted Games — Werewolf Game Rules (PDF)                        | https://www.handcraftedgames.co/documents/werewolfgame-rules.pdf      | Guardian (cannot protect self), Lycan (reads as werewolf to Seer), Witch potions (once each), night order Seer → Guardian → Wolves → Witch                          |
| S5  | Official Game Rules — One Night Ultimate Werewolf                    | https://officialgamerules.org/game-rules/one-night-ultimate-werewolf/ | ONUW base 12 roles incl. Minion — cited for the Minion's identity (knows the wolves, wins with them); ONUW's single-night roles do NOT transfer to multi-night play |
| S6  | TheRuleBook — Werewolf (Mafia) Rules                                 | https://www.therulebook.com/party-games/werewolf/                     | Core + optional table incl. Hunter, Witch, Cupid, Bodyguard, Village Idiot                                                                                          |
| S7  | Ultimate Werewolf (Wikipedia mirror)                                 | https://wiki-gateway.eudic.net/wikipedia_en/Ultimate_Werewolf.html    | 40+ Ultimate roles incl. Minion — cited for the Minion's faction and hidden-ally nature                                                                             |
| S8  | BoardGameInformer — How to play Ultimate Werewolf                    | https://boardgameinformer.com/how-to-play-ultimate-werewolf/          | Basic vs advanced roles (Hunter, Witch, Minion)                                                                                                                     |
| S9  | FateRound — Mafia Online roles                                       | https://dev.fateround.com/games/mafia                                 | Mafia-variant roles (Mayor, Vigilante, Tracker, Detective, Jester, Little Girl) — variants appendix, not classic Werewolf                                           |
| S10 | Werewolf Detailed Rule Manual v1.7.0 (Chinese rules)                 | https://lrcpzl.wtx132.com/en/reference/rules                          | Special wolves and the guard + save variant rule (rejected here — see Edge case 1)                                                                                  |

## Roles

| Role     | Vietnamese    | Faction  | Night action                                                                                                                                                                         | Win condition                                          | Sources            |
| -------- | ------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------ | ------------------ |
| Werewolf | Sói           | Werewolf | Votes for tonight's victim (with the other wolves)                                                                                                                                   | Wins with the Werewolves (parity — see below)          | S1, S2, S3, S6     |
| Seer     | Tiên Tri      | Village  | Inspects one player and learns `WEREWOLF` or `VILLAGER`                                                                                                                              | Village wins                                           | S1, S2, S3, S4, S6 |
| Doctor   | Bác Sĩ        | Village  | Protects one player from tonight's attack (not the same player twice in a row)                                                                                                       | Village wins                                           | S1, S2, S3, S4, S6 |
| Hunter   | Thợ Săn       | Village  | No night action. When eliminated, shoots one living player before the game continues                                                                                                 | Village wins                                           | S2, S3, S6, S8     |
| Villager | Dân Làng      | Village  | No night action; votes during the day                                                                                                                                                | Village wins                                           | S1, S2, S3         |
| Witch    | Phù Thủy      | Village  | **Last night phase.** Learns who the wolves attacked, then may use one healing potion (save that player) and/or one poison potion (eliminate any player) — each potion once per game | Village wins                                           | S1, S2, S3, S4, S6 |
| Lycan    | Người Lai Sói | Village  | None (passive). The Seer reads a Lycan as `WEREWOLF`                                                                                                                                 | Village wins (counts as a villager for parity)         | S4                 |
| Minion   | Tay Sai       | Werewolf | None (passive). Knows who the wolves are; the wolves do **not** know the Minion. The Seer reads a Minion as `VILLAGER`                                                               | Wins with the Werewolves (counts as a Wolf for parity) | S5, S7, S8         |

### Witch — Phù Thủy (Village)

The most-played special role after Seer/Doctor, and the biggest classic gap
in the old 5-role game: until now the only counter to a night kill was the
Doctor's blind protect; the Witch is the reactive answer (S1, S2, S3, S4,
S6). She acts **last** in the night, after the Seer, because she reacts to
the wolves' pick — every source agrees on this even though they disagree on
the earlier order (S2: wolves → Doctor → Seer → Witch; S4: Seer → Guardian
→ Wolves → Witch; S1: Guardian → Seer → Werewolves → Witch).

- **Heal potion:** once per game, save the wolves' victim. The Witch is told
  the victim first (private reveal — see [Multiplayer](#multiplayer)).
- **Poison potion:** once per game, eliminate **any** player of her choice.
  Poison bypasses the Doctor's protection (S1: "The shield stops the wolves,
  not the Witch's poison").
- Using a potion early leaves her with nothing for the endgame. The engine
  enforces once-per-game (a second heal/poison is rejected); the UI disables
  the buttons after use.
- A poisoned Wolf dies at dawn and is revealed like a night victim. A
  poisoned Hunter still gets their shot (see Edge cases).

### Lycan — Người Lai Sói (Village, reads as Wolf)

An innocent villager who "looks" like a werewolf when investigated (S4:
"Lycans will be revealed as werewolves even though they are innocent").
No night action — the only effect is on the Seer's result: inspecting a
Lycan returns `WEREWOLF`. This creates exactly the false positive the Seer
must reason about, and gives the wolves a plausible "the Seer is lying /
mistaken" defence. For win parity the Lycan counts as a villager
(non-wolf). The wolves gain nothing directly — they still must kill the
Lycan at night or vote them out.

### Minion — Tay Sai (Werewolf faction)

Works with the werewolves and **knows who the wolves are, but the wolves do
not know the Minion** (S5, S7). No night action — does not vote on the kill,
does not wake with the pack. The Minion is the wolves' hidden vote in the
day and a Seer trap: the Seer reads a Minion as `VILLAGER` (they are not a
werewolf). Counts as a Wolf for parity, so a 1-wolf + 1-minion endgame is a
Wolf win, same as 2 wolves. The Minion's knowledge is deal-time only: the
client derives the wolf ids locally from the seed, so no network change is
needed to reveal them — the Minion's role dialog shows "Your pack: …".

### Aliases and roles NOT added

- **Doctor = Guardian = Bodyguard.** Every source describes the same job
  (protect one player a night). S3: "Bodyguard, sometimes Doctor". One role,
  one name in this game (S3, S4, S6).
- **Not in phase 1, deliberately:** Cupid, Village Fool, Lone Wolf (phase 2
  — each breaks the binary win check; separate plan after phase 1 is
  played), and Guardian/Bodyguard (duplicate of Doctor), Little Girl,
  Thief, Robber/Troublemaker/Drunk/Doppelgänger, Alpha Wolf/Cursed/Mystic
  Wolf and other Ultimate expansion roles, Tanner/Jester, Mayor/Vigilante/
  Tracker (Mafia variants). Reasons per role: plan §3.2–§3.3.

## Role table

Phase-1 table (plan §3.4). Preserves the old wolf counts (1 / 2 / 3 at
6 / 7–9 / 10–12) and Hunter thresholds (1 at 6+, 2nd at 12). New roles
enter one at a time so each count stays playable: Witch at 7, Lycan at 8,
Minion at 9. Each row sums to the player count. Adapted from the S2 7–20
table and the S1 6–18 mix, scaled to this game's 6–12 range — a starting
point, tune after playtesting; do not treat it as sacred.

| Players | Wolves | Seer | Doctor | Hunter | Witch | Lycan | Minion | Villagers |
| ------- | ------ | ---- | ------ | ------ | ----- | ----- | ------ | --------- |
| 6       | 1      | 1    | 1      | 1      | 0     | 0     | 0      | 2         |
| 7       | 2      | 1    | 1      | 1      | 1     | 0     | 0      | 1         |
| 8       | 2      | 1    | 1      | 1      | 1     | 1     | 0      | 1         |
| 9       | 2      | 1    | 1      | 1      | 1     | 1     | 1      | 1         |
| 10      | 3      | 1    | 1      | 1      | 1     | 1     | 1      | 1         |
| 11      | 3      | 1    | 1      | 1      | 1     | 1     | 1      | 2         |
| 12      | 3      | 1    | 1      | 2      | 1     | 1     | 1      | 2         |

Built by `buildRoleDeck` in `src/features/werewolf/utils/werewolf-rules.ts`.
The catalog advertises 6–12 players (`games.werewolf.badge` / `players`).

## Night order

Plan §3.5. Sources disagree on the early order but **all agree the Witch
acts last**, because she reacts to the wolves' pick. The current engine
order is Doctor → Wolves → Seer, so the change is append-only:

`NIGHT_DOCTOR → NIGHT_WEREWOLF → NIGHT_SEER → NIGHT_WITCH → DAY_DAWN → DAY_VOTE`

Phases with no living actor are skipped automatically, as today
(`skipCurrentPhase` / `phaseActorMissing`). Lycan and Minion need no phase.

## Turn flow

1. **Night — Doctor** (`NIGHT_DOCTOR`): the Doctor protects one living
   player, or skips. Cannot protect the same target two nights in a row
   (`CONSECUTIVE_PROTECT_FORBIDDEN`).
2. **Night — Werewolves** (`NIGHT_WEREWOLF`): every living Wolf votes for a
   victim. The phase advances only when all living Wolves have voted (or
   the timer runs out). Majority wins; a tie — or all abstaining — means
   nobody dies. A single Wolf's vote decides immediately, so 1-wolf games
   play exactly as before.
3. **Night — Seer** (`NIGHT_SEER`): the Seer inspects one living player
   (not themselves) and learns `WEREWOLF` or `VILLAGER`. A Lycan reads as
   `WEREWOLF`; a Minion reads as `VILLAGER`.
4. **Night — Witch** (`NIGHT_WITCH`): the host privately reveals the
   wolves' victim to the Witch (`WEREWOLF_PRIVATE_REVEAL`, see
   [Multiplayer](#multiplayer)). The Witch may heal the victim (once per
   game) and/or poison any one player (once per game), or do nothing. If
   the Witch is dead, or the timer runs out, the phase is skipped.
5. **Dawn** (`DAY_DAWN`): a short reveal — "Last night, X died" or "Nobody
   died last night" — shown for ~8 seconds, then the day vote starts. A
   poisoned player dies here like a night victim. If a night victim was a
   Hunter, the Hunter shoots first (see below) and the reveal follows the
   shot.
6. **Day — Vote** (`DAY_VOTE`): every living player votes one player out
   (or waits). The host (or the timer) resolves the vote: most votes wins;
   a tie eliminates nobody. Then the next night starts.
7. **Game over** (`GAME_OVER`): faction end screen. Rematch = the host
   starts a new deal from the scoreboard or the New Match button.

Phases with no living actor are skipped automatically (for example, if the
Doctor is dead the night starts at the Werewolves).

## Win conditions

- **Village wins** when no living player counts as a Wolf — i.e. all
  Werewolves **and** the Minion are eliminated. (The Minion counts as a
  Wolf for parity; the Lycan counts as a villager.)
- **Werewolves win** when the Wolf count (living Werewolves + living
  Minion) equals or outnumbers the living non-Wolves.
- The win check runs **after** the Hunter shot (see below), so a Hunter
  shot can flip the outcome.

## Hunter

When a Hunter is eliminated — by the night kill, by the Witch's poison, or
by the day vote — the game pauses in the `HUNTER_SHOT` phase and the Hunter
shoots one living player. The win check runs **after** the shot, so the shot
can flip the outcome (for example, a Hunter voted out at parity can shoot
the last Wolf and win the game for the village). If the shot kills another
Hunter, that Hunter gets a shot too (the chain continues until a non-Hunter
is shot or the game ends). If the Hunter does not choose in time, the shot
is skipped and the game resumes.

## Edge cases (decided — Step 1)

1. **Doctor + Witch save the same target → the target survives.**
   The S10 variant (guard + save on the same target kills the target) is
   rejected as counter-intuitive; this pick is recorded here.
2. **Witch poison bypasses the Doctor's protection** (S1: "The shield
   stops the wolves, not the Witch's poison"). Poison is never routed
   through the Doctor's save.
3. **Witch poisons a Hunter → the Hunter still gets their shot**, same
   chaining as a night-kill or day-vote elimination.
4. **Witch poisons a Wolf → the Wolf dies at dawn**, revealed like a night
   victim in the dawn text.
5. **Seer inspects a Lycan → `WEREWOLF`** (S4). **Seer inspects a Minion
   → `VILLAGER`** (a Minion is not a werewolf).
6. **Doctor cannot protect the same player two nights in a row**
   (existing rule, kept).
7. **Day vote tie → nobody is eliminated** (existing rule, kept). A Hunter
   voted out at parity can still shoot the last Wolf and flip the result
   (existing rule, kept — win check runs after the shot).
8. **Night targets are never broadcast** (existing secrecy rule, kept) —
   with exactly one exception: the Witch reveal (decision D-1, option A).
   The host sends a targeted broadcast
   `WEREWOLF_PRIVATE_REVEAL { forPlayerId: <witch id>, victimId }`; every
   client receives it (broadcast cannot target one client) but only the
   Witch's client acts on it. Trust-model note, stated honestly: this is
   no weaker than today's design — roles are derived locally from a shared
   seed, so a modified client can already learn every role. The payload is
   visible to anyone inspecting network traffic, exactly like the seed is
   today. No stronger secrecy is possible without a game server (non-goal).

## Multiplayer

There are **no bots** in the normal game. `useWerewolfGame` (the old local
bot lobby) is kept in the repo only for testing when explicitly asked for.

- **Room**: created from the lobby (`RoomSelectionDialog`). The creator
  picks the player count (6–12, default 8), the night-action timeout
  (15/30/45s, default 30s) and the day-vote timeout (30/60/90s, default
  60s). These are stored in the room config (`POST /api/rooms`) and read
  back by the play page (`GET /api/rooms?code=`). The Instant Defeat toggle
  is hidden for Werewolf — running out of time skips the action instead of
  losing the game.
- **Waiting room**: presence on the Supabase channel `room-<CODE>`. The
  roster shows every joined player with their avatar; the earliest joiner
  is the host and starts the game once at least 6 players are present.
  Players who join after the game started become spectators.
- **Secret deal**: the host broadcasts `WEREWOLF_GAME_START { seed,
playerIds }`. Every client runs the same seeded shuffle
  (`deriveWerewolfRoles`, mulberry32) and learns only its own role. Roles
  are never sent over the wire.
- **Authority**: the host holds the full match state and applies every
  action through `applyWerewolfAction` / `resolveDayVote` /
  `skipCurrentPhase`, then broadcasts a sanitized public state
  (`WEREWOLF_STATE_SYNC`) — phase, round, players (id, name, avatar,
  alive, vote), eliminations, winner, logs, and the pending Hunter shot.
  Night targets are never broadcast (except the Witch reveal above). Each
  client merges the public state with the roles it derived locally; the
  Seer computes their own inspection result locally from the deck; the
  Minion derives the wolf ids locally from the seed and sees them in their
  role dialog.
- **Witch reveal**: the host sends `WEREWOLF_PRIVATE_REVEAL
{ forPlayerId, victimId, timestamp }` right after `finalizeWolfVotes`,
  before the `NIGHT_WITCH` phase starts; only the client whose id matches
  `forPlayerId` shows the victim (and enables heal/poison); every other
  client ignores it (decision D-1, option A).
- **Timers**: the host sets a phase deadline on every state sync and
  auto-advances on timeout (skip the night action, resolve the day vote,
  advance the dawn reveal, skip the Hunter shot). Clients show the
  countdown next to the round number.
- **Leaving**: a player who leaves mid-game is marked out after a
  10-second grace period (or immediately on an explicit leave event).
  Leaving never wins the game for the other side. If the host leaves, the
  earliest remaining player becomes host and rebuilds the authoritative
  state from the last public state — pending night targets are lost in the
  handover (they are never broadcast), so a pending night kill/save may be
  skipped.
- **Events**: `WEREWOLF_GAME_START`, `WEREWOLF_ACTION`,
  `WEREWOLF_STATE_SYNC`, `WEREWOLF_REQUEST_SYNC` (late joiners ask the host
  to re-send the deal and state), `WEREWOLF_PLAYER_LEFT`,
  `WEREWOLF_PRIVATE_REVEAL` (Step 3, Witch only) — all in
  `RealtimeEventType` (`src/shared/types/room.ts`).
- **Sync optimisation**: see plan §5 (P1: cap logs at 20, roster once in
  `GAME_START`, coalesce vote-phase syncs at 200 ms, smarter
  `REQUEST_SYNC` with `hasDeal`, sequence numbers, clock offset). Baseline
  to be measured in Step 0 (plan §Step 0).

## UI

- Play page uses the shared shell: `PageTransition` + `RoomHeader` +
  `GameBoard` (640px stage) + scoreboard in the HUD slot — the same layout
  as Caro. The board never shows role images (that would leak hidden
  roles); the role dialog shows the local player's role image only.
- Guide (`werewolf-rules-content.tsx`): 3 cards (Roles / How to play / Win
  rules). Step 4 turns the `ROLES` array into a registry (one entry per
  role: image, name key, desc key, faction key), renders faction as a tag
  next to the name, token display 40 → 56 px (`w-10 h-10` → `w-14 h-14`),
  adds the night-order list (Doctor → Wolves → Seer → Witch) to
  `HOW_TO_PLAY`, and extends `WIN_RULES` with the Minion ("counts as a
  wolf") and Lycan ("reads as a wolf to the Seer") notes.
- Role dialog (`werewolf-role-dialog.tsx`) shows the role image via a
  `ROLE_IMAGE` map — Step 4 adds `witch`, `lycan`, `minion` entries, and
  the Minion's pack list renders there.
- All text lives in the `werewolf` section of
  `src/messages/{en,vi,ja}.json` (phases, roles, board, scoreboard, dialog,
  play, win, dawn, hunter, lobby, error, log). Error codes
  (`lastErrorCode`) are translated in the play page.
- Config: `src/features/werewolf/config/werewolf-config.ts`
  (`minPlayers` 6, `maxPlayers` 12, night 30s, day vote 60s,
  `timeoutDefeat: false`). No config change is needed for phase-1 roles —
  the Witch reuses the night-action timeout.
- Images: banner `public/games/werewolf.png`, role tokens
  `public/games/werewolf/{werewolf,seer,villager,doctor,hunter}.png`
  (512×512, warm cream background). Step 2 adds
  `{witch,lycan,minion}.png` as bust portraits in the banner's palette
  (indigo / violet / amber) — one token first (Witch) for user approval,
  then the rest; the 5 existing tokens are re-generated in the same style
  only if the user approves.

## Files

- `src/features/werewolf/utils/werewolf-rules.ts` — pure rules engine
  (`createWerewolfMatch`, `applyWerewolfAction`, `resolveDayVote`,
  `skipCurrentPhase`, `evaluateWerewolfWin`, `buildRoleDeck`,
  `deriveWerewolfRoles`, `createSeededRng`) + `werewolf-rules.test.ts`
  (16 tests: deck, doctor save, dawn, day vote, tie, consensus, Hunter
  incl. chain, Seer, invalid actions, seeded deal; Step 3 extends it with
  deck tables for every count 6–12, Witch heal/poison incl. once-per-game
  rejection, Lycan/Minion inspect results, Minion parity).
- `src/features/werewolf/hooks/use-werewolf-room.ts` — realtime hook
  (presence, deal, host authority, timers, leave handling, host migration;
  Step 3 adds the Witch reveal send/receive here).
- `src/features/werewolf/hooks/use-werewolf-game.ts` — old local bot lobby,
  kept for testing only.
- `src/features/werewolf/pages/werewolf-play-page.tsx` — shell + waiting
  room + board + scoreboard + role dialog.
- `src/features/werewolf/components/` — `werewolf-board`,
  `werewolf-scoreboard`, `werewolf-role-dialog`, `werewolf-waiting-room`.
- `src/features/werewolf/config/werewolf-config.ts` — game config.
- `src/features/werewolf/types/index.ts` — `WerewolfMatchState`,
  `WerewolfPublicState`, `WerewolfHunterShot`, enums (Step 3 adds
  `WITCH, LYCAN, MINION` roles, `NIGHT_WITCH` phase, `WITCH_HEAL /
WITCH_POISON` actions, per-player potion flags).

## Guide copy (draft for Step 4)

English base copy. Vietnamese names are fixed (Step 0): Witch = Phù Thủy,
Lycan = Người Lai Sói, Minion = Tay Sai. Vietnamese/Japanese translations
are written in Step 4; no parenthetical dual-language labels, no decorative
emojis (project rule).

### Short copy (one line per role — replaces the current one-liners)

- **Werewolf** — "Werewolf faction. Votes each night for a victim."
- **Seer** — "Village faction. Inspects one player each night."
- **Doctor** — "Village faction. Protects one player each night."
- **Hunter** — "Village faction. Shoots one player when eliminated."
- **Villager** — "Village faction. No night action; votes by day."
- **Witch** — "Village faction. Heals one player or poisons one player —
  once each per game."
- **Lycan** — "Village faction. No night action — but the Seer sees you as
  a Werewolf."
- **Minion** — "Werewolf faction. You know the wolves; they don't know
  you."

### Detailed copy (2–3 sentences per role: what they do at night / how they win / one tip)

- **Werewolf** — "Each night you vote with the other wolves for one
  victim; the majority pick dies at dawn. You win when the wolves equal or
  outnumber the living villagers. Tip: spread suspicion in the day vote —
  a wolf who never argues looks as guilty as one who argues too much."
- **Seer** — "Each night you inspect one living player and learn whether
  they are a Werewolf or a Villager. You win with the village when every
  Wolf (and the Minion) is gone. Tip: a Lycan reads as a Werewolf, so one
  bad result is not proof — share what you saw, but don't trust a single
  inspection blindly."
- **Doctor** — "Each night you protect one living player from the wolves'
  attack — but never the same player two nights in a row. You win with the
  village when every Wolf (and the Minion) is gone. Tip: protect the Seer
  once they reveal themselves, but vary your pick or the wolves will play
  around you."
- **Hunter** — "You have no night action, but when you are eliminated —
  by night kill, poison or day vote — you shoot one living player before
  the game continues. You win with the village when every Wolf (and the
  Minion) is gone. Tip: your shot happens after the vote, so even a Hunter
  voted out at parity can shoot the last Wolf and flip the result."
- **Villager** — "You have no night action; your power is the day vote and
  your judgement. You win with the village when every Wolf (and the
  Minion) is gone. Tip: watch who defends whom — wolves rarely vote for
  their own."
- **Witch** — "You act last each night: the host tells you who the wolves
  attacked, then you may save them with your healing potion or eliminate
  anyone with your poison — each potion works once per game. You win with
  the village when every Wolf (and the Minion) is gone. Tip: don't spend
  both potions on night one; a poison that ignores the Doctor's protection
  is worth more late, when one Wolf is left."
- **Lycan** — "You have no night action and you are an innocent villager —
  but the Seer sees you as a Werewolf, so an inspection can condemn you.
  You win with the village when every Wolf (and the Minion) is gone. Tip:
  if the Seer names you, say so plainly and early — a Lycan who hides the
  false result looks exactly like a Wolf."
- **Minion** — "You have no night action, but you know who the wolves are
  (they don't know you) and you vote with them by day. You win when the
  wolves win — you count as a Wolf, so a 1-wolf + 1-minion endgame is a
  Wolf win. Tip: the Seer reads you as a Villager, so play like the
  villager you appear to be — and never defend a Wolf too loudly."

### i18n keys for Step 4 (`rules` namespace, `src/messages/en.json`, `vi.json`, `ja.json`)

New keys (fixed names — use exactly these):

| Key                      | Content (EN base)                                                      |
| ------------------------ | ---------------------------------------------------------------------- |
| `werewolfRoleWitch`      | Witch / Phù Thủy                                                       |
| `werewolfRoleWitchDesc`  | Short copy above (Witch) — Step 4 uses the detailed copy for the guide |
| `werewolfRoleLycan`      | Lycan / Người Lai Sói                                                  |
| `werewolfRoleLycanDesc`  | Short copy above (Lycan)                                               |
| `werewolfRoleMinion`     | Minion / Tay Sai                                                       |
| `werewolfRoleMinionDesc` | Short copy above (Minion)                                              |

Night-order keys: add the Witch step to the `HOW_TO_PLAY` night-order list
(new/updated key following the existing `werewolfNight*` pattern, e.g. a
`werewolfNightWitch` entry; night order in the guide must match the engine
order in [Night order](#night-order)).

Win-rule keys: extend `WIN_RULES` with the Minion note ("counts as a Wolf
for parity") and the Lycan note ("reads as a Wolf to the Seer") — update the
existing win-rule keys following the current `werewolf*Win*` pattern; no new
top-level section.

Step 4 acceptance: the guide shows 8 roles with the right images, faction
tags and descriptions in **all three languages** (open it in en, vi and ja
— no missing-key fallback text anywhere); the night order in the guide
matches the engine order; the role dialog shows the Minion's pack.

## Known limitations

- The game log (`WerewolfRoundLog.messageKey`) is stored but not rendered
  in the UI yet.
- The scoreboard still receives the dead `currentTurn` / `winner` /
  `opponentProfile` props from the old layout; they are harmless but unused.
- Role tokens for Witch / Lycan / Minion do not exist yet (Step 2); the
  guide and role dialog gain them in Step 4.
- Host migration loses pending night targets (see above).
- Balance: the §3.4 table is a starting point from S1/S2, not a proven mix
  — playtest a few 8- and 12-player games after phase 1 and tune the table;
  record the tuned table here.
