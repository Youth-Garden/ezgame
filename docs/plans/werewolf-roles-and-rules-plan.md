# Werewolf Roles & Rules Expansion Plan

> **Status: IMPLEMENTED 2026-11-28 — Phase 1 (Steps 1, 3–6) + bot system (§8) done and verified (tsc 0 errors, bun test 47 pass). Step 2 images BLOCKED (Studio Flow not restarted — 3 role tokens missing); live-game checks pending (12-player game, bot end-to-end, mobile ~390px). No commit/push yet.**
> Written 2026-11-28 (research + read-only audit). The user asked for: (1) the guide role
> images look ugly — fix them; (2) more roles, each analysed in detail and specifically,
> with cited sources from real Werewolf rules on the web; (3) a more detailed plan —
> Werewolf still has a lot to do, from rules to gameplay; (4) a dedicated section on how
> Supabase broadcasts events to players and how to optimise resources, with the rule
> document done carefully and thoroughly; (5) a shared multiplayer waiting-room component.
> Every role in this plan has a source URL. Nothing here is invented.

## Goal

Expand Werewolf (Ma Sói) from 5 roles to 8 in phase 1 (add **Witch, Lycan, Minion**),
with a detailed, source-cited rule document as the source of truth; regenerate the
guide role images to a consistent style that holds up at display size; optimise the
Supabase multiplayer sync (smaller payloads, fewer redundant broadcasts); and extract
the Werewolf waiting room into a shared multiplayer waiting-room component. Phase 2
(Cupid, Village Fool, Lone Wolf) is scoped but deliberately deferred — it needs a
win-condition rework. No bots in real games (bots are test-only, see §8), no new game modes, no backend rewrite.

## Current state (verified 2026-11-28, read-only audit)

### Roles & engine — 5 roles, binary factions

- Roles today (`src/features/werewolf/types/index.ts`): `WerewolfRole` =
  `WEREWOLF, VILLAGER, SEER, DOCTOR, HUNTER`. Factions are binary
  (`WerewolfFaction`: `VILLAGE, WEREWOLF`); `getRoleFaction` maps everything
  except `WEREWOLF` to `VILLAGE` (`werewolf-rules.ts:18`).
- Role deck (`buildRoleDeck`, `werewolf-rules.ts:25`): wolves 1 (4–6 players),
  2 (7–9), 3 (10–12); always 1 Seer + 1 Doctor; Hunter at 6+, a 2nd Hunter at 12;
  the rest Villagers. Same table is documented in `docs/games/werewolf.md`.
- Phases (`WerewolfPhase`): `LOBBY, NIGHT_DOCTOR, NIGHT_WEREWOLF, NIGHT_SEER,
DAY_DAWN, DAY_VOTE, HUNTER_SHOT, GAME_OVER`. Night order is hardcoded:
  Doctor → Wolves → Seer → Dawn (`advanceAfterNightDoctor:265`,
  `advanceAfterNightWerewolf:283`, `resolveDawn:301`). Actions
  (`WerewolfActionType`): `PROTECT, KILL_VOTE, INSPECT, ELIMINATE_VOTE, SKIP,
HUNTER_SHOT` (`applyWerewolfAction:644`).
- Win check (`evaluateWerewolfWin:152`) counts roles, not factions: village wins
  when 0 wolves are alive; wolves win at parity (`aliveWerewolves >=
aliveNonWerewolves`). It has no concept of a third faction or a solo winner —
  this is the main structural limit for phase-2 roles (see §3.3).
- Wolf consensus (`finalizeWolfVotes:473`): all living wolves vote, majority wins,
  tie = no kill. Hunter shot chains (`resumeAfterHunterShot:396`, `HUNTER_SHOT`
  phase). Day vote tally (`tallyDayVotes:512`, `resolveDayVote:544`): most votes
  wins, tie = nobody out. `skipCurrentPhase:86` has one branch per phase;
  `phaseActorMissing` (in `use-werewolf-room.ts`) only knows DOCTOR / WEREWOLF /
  SEER — every new night actor needs a branch in both places.
- Deal is secret by construction: the host broadcasts `{ seed, playerIds }` and
  every client derives the same deck locally (`deriveWerewolfRoles`, mulberry32,
  `werewolf-rules.ts:78`). Roles are never sent over the wire. The Seer computes
  their own inspection result locally. Tests: 16 tests in
  `werewolf-rules.test.ts` (deck, doctor save, dawn, day vote, tie, consensus ×3,
  Hunter ×3, Seer, invalid actions, seeded determinism).
- Config (`config/werewolf-config.ts`): 6–12 players, night action 30s
  (15/30/45 options), day vote 60s (30/60/90 options), `timeoutDefeat: false`
  (timeout skips the action). No config change is needed for phase-1 roles —
  Witch reuses the night-action timeout.

### Guide — short copy, small images

- `src/shared/components/game-rules/werewolf-rules-content.tsx` (3 cards):
  `ROLES` (5 entries, each an image + `rules.werewolfRole<Name>` /
  `rules.werewolfRole<Name>Desc` i18n key), `HOW_TO_PLAY` (Night / Dawn / Day
  vote / Hunter shot), `WIN_RULES` (village wins / wolves win / player count).
- Current role copy (from the live guide, 2026-11-28): one line per role —
  Werewolf "Werewolf faction. Votes each night for a victim."; Seer "Village
  faction. Inspects one player each night."; Doctor "Village faction. Protects
  one player each night."; Hunter "Village faction. Shoots one player when
  eliminated."; Villager "Village faction. No night action; votes by day." No
  faction tag in the UI, no night order, no tips, no edge cases. The user asked
  for each role to be analysed in detail — the current copy is the gap.
- Role dialog (`werewolf-role-dialog.tsx`) shows the role image via a
  `ROLE_IMAGE` map — it reuses the same 5 tokens, so new roles need a token +
  a map entry, nothing else.
- i18n keys live in `src/messages/en.json`, `vi.json`, `ja.json` under the
  `rules` namespace (`werewolfRole*`, `werewolfNight*`, `werewolfVillageWins*`
  …). Every new role needs 2 keys × 3 languages, plus how-to-play / win-rule
  updates.

### Images — AI tokens, inconsistent, displayed tiny

- Files (`public/games/werewolf/`): 5 role tokens at 512×512 —
  `werewolf.png` (385,488 B), `seer.png` (209,209 B), `villager.png`
  (181,924 B), `doctor.png` (161,165 B), `hunter.png` (135,907 B) — plus the
  banner `public/games/werewolf.png` (800×1000, 1,915,270 B, full-bleed
  wolf + moon + village, installed 2026-11-28). All generated via Studio Flow
  (Gemini) with tightened prompts (single full-body character, centred,
  isolated on solid warm cream background, no scenery / shadow / text).
- History: the first set "looked weird / not up to standard" and was
  regenerated once (2026-11-26). The user still says the guide images look ugly.
- Why they read as ugly (diagnosed from code + the user's screenshot, no
  pixel-peeping needed):
  1. **Displayed at 40×40 px** (`w-10 h-10`, `object-cover` in
     `werewolf-rules-content.tsx`) — a full-body 512px character squeezed to
     40px loses all detail and turns muddy; `object-cover` crops the frame
     unpredictably.
  2. **Five separate generation jobs** — framing, pose, palette and face
     quality vary token to token; there is no shared style sheet across the set.
  3. **Style mismatch with the rest of the game**: the tokens are flat
     characters isolated on warm cream, while the banner (and the other games'
     banners) are rich full-bleed night scenes in indigo / violet / amber. The
     user already flagged the banner style gap once; the tokens have the same
     problem at small size.
  4. AI face/hand artefacts are invisible at generation size and visible at
     40px only as "something looks off" — which is exactly the user's complaint.
- Gate: image regeneration needs Studio Flow running with the fixed pipeline
  (the lag fix + `remove_bg: false` cover mode are done in code but the user
  has not restarted it yet). Do not start Step 2 until the restart is done.

### Multiplayer sync — one public channel, full-state broadcast every change

Full audit in §6. Short version (`src/features/werewolf/hooks/use-werewolf-room.ts`,
~700 lines, plus event types in `src/shared/types/room.ts`):

- One Supabase Realtime channel per room: `room-<CODE>`, public
  (`private: false`), presence key = `clientId`, broadcast `self: false,
ack: true`. One broadcast event name (`game_event`) carrying a discriminated
  `RealtimeEvent` union.
- Five Werewolf event types: `WEREWOLF_GAME_START` (host → all, once at start;
  `{ seed, playerIds, startedBy, timestamp }`), `WEREWOLF_ACTION` (non-host →
  host; `{ actorId, actionType, targetId, timestamp }`), `WEREWOLF_STATE_SYNC`
  (host → all after **every** state change; full `WerewolfPublicState`),
  `WEREWOLF_REQUEST_SYNC` (every client once, 800 ms after subscribe),
  `WEREWOLF_PLAYER_LEFT` (explicit leave).
- `toPublicState` strips roles/factions/inspection results, but re-sends
  everything else every time: phase, round, all 12 players (`id, name,
avatarUrl, isAlive, votedTargetId`), both elimination ids, winner, win
  reason, the **whole `logs` array (grows unboundedly, never truncated)** and
  `pendingHunterShot`, plus `phaseDeadline`. The countdown itself is local
  (1 s `setInterval`, no traffic) — good.
- Presence: `track({ id, role, joinedAt, name, avatarSeed, avatarStyle })` on
  `SUBSCRIBED`; `sync` rebuilds the whole peer list; `join` appends; `leave`
  removes + (host only, game running) a 10 s grace timer before marking the
  player out. Host migration rebuilds authority from the last public state and
  re-broadcasts; pending night targets are lost in the handover (never
  broadcast — documented in `docs/games/werewolf.md`). Cleanup on unmount
  removes the channel and clears timers.
- Known waste (to be measured in Step 0, fixed in Step 5): avatar URLs + names
  re-sent on every sync although they never change mid-game; `logs` grows
  linearly with rounds; every vote triggers a full-state broadcast (vote
  storm: 12 voters ≈ 12 `ACTION` + 12 `STATE_SYNC` in a burst);
  `REQUEST_SYNC` is sent by every client even when no game is running, and the
  host answers with up to 2 broadcasts per requester; no sequence number, so a
  stale / out-of-order sync can overwrite newer state (`timestamp` is wall
  clock, skew-prone); `ack: true` is a per-channel setting, so every send
  waits for server acknowledgement.

### Waiting room — Werewolf has a real lobby, other games don't

- `src/features/werewolf/components/werewolf-waiting-room.tsx` (~130 lines,
  polished 2026-11-28): no header row (title + "1/6 players joined" removed);
  a 2-col (sm: 3-col) grid of player tiles (Avatar + name + Host badge on the
  earliest joiner) and empty slots built with the **same** tile structure
  (40 px dashed circle where the avatar is, `text-sm` where the name is —
  exactly 64 px like a filled card); host Start button (disabled until
  `minPlayers`); "need more players" hint; min–max footer; offline / joining
  notices. Card shell: `rounded-2xl bg-card p-5 sm:p-8`, `sm:-translate-y-7`
  (up by half the RoomHeader height so its middle sits at the viewport middle);
  the play-page wrapper is `max-w-[720px]` while waiting, `640px` once started.
  Props: `players, isHost, minPlayers, maxPlayers, targetPlayerCount,
isSupabaseConfigured, isChannelReady, onStartGame`.
- Vocab Blitz (`vocab-blitz-play-page.tsx:133`): no roster at all — the pending
  state is a bare card with just the `waiting-opponent.png` icon (112×112, no
  text). The host starts from the scoreboard (`isGameStarted / isHost /
onStartGame` props on `VocabBlitzScoreboard`).
- Word Duel / Word Grid (2-player): no lobby at all — waiting is a centre pill
  in `GameScoreboard` (`isWaiting` + `waitingText`, "Waiting for opponent…"
  shortened to "Waiting" + ping dot) plus an input-bar line
  (`waitingForOpponentToJoin`). The game auto-starts via the Match VS dialog
  (`useMatchVsTrigger` in `use-game-room.ts`) when the opponent joins.
- `use-game-room.ts` (shared, 2-player): exposes `isOpponentOnline,
opponentProfile, isGameStarted, isHost, startGame`; roles are X/O, host =
  role X; it fires `REQUEST_ROOM_SYNC` when the opponent comes online. It has
  no roster concept — max 2 players. `use-room-realtime.ts` is the shared
  presence + broadcast transport underneath it (same `room-<CODE>` channel
  shape Werewolf uses, with role assignment and `GAME_START / GAME_MOVE` …).

## Sources (web research, 2026-11-28)

Every role below cites at least one of these. Where sources disagree (e.g. night
order, Doctor vs Guardian naming), the plan says so and picks one rule.

| #   | Source                                                               | URL                                                                   | What it contributed                                                                                                                                                                                      |
| --- | -------------------------------------------------------------------- | --------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | GameClique — Werewolf Game Roles Explained                           | https://www.gameclique.app/en/werewolf/roles/                         | 13-role table (team / ability / wakes up), per-role detail, night order (Thief → Cupid → Lovers → Sleepover → Guardian → Seer → Werewolves → Lone Wolf → Witch), role mix by player count 6–18           |
| S2  | KraftyLab — Werewolf Game Rules, Roles and a Free Online Role Dealer | https://www.kraftylab.com/blog/werewolf-game                          | Core + Hunter + Witch; role table 7–20 players; moderator night script (wolves → Doctor → Seer → Witch)                                                                                                  |
| S3  | Hangtime — How to Play Werewolf (the Party Game)                     | https://hangtime.games/rules/werewolf                                 | Classic roles incl. Bodyguard (= Doctor), Witch, Hunter, Cupid, Little Girl; role table with "good roles to add" per count                                                                               |
| S4  | Handcrafted Games — Werewolf Game Rules (PDF)                        | https://www.handcraftedgames.co/documents/werewolfgame-rules.pdf      | Guardian (cannot protect self), Lycan (reads as werewolf to Seer), Witch potions (once each), night order Seer → Guardian → Wolves → Witch                                                               |
| S5  | Official Game Rules — One Night Ultimate Werewolf                    | https://officialgamerules.org/game-rules/one-night-ultimate-werewolf/ | ONUW base 12 roles incl. Minion, Tanner, Doppelgänger, Mason, Robber, Troublemaker, Drunk, Insomniac — cited only to show which ONUW roles do NOT transfer to multi-night play                           |
| S6  | TheRuleBook — Werewolf (Mafia) Rules                                 | https://www.therulebook.com/party-games/werewolf/                     | Core + optional table incl. Hunter, Witch, Cupid, Bodyguard, Village Idiot                                                                                                                               |
| S7  | Ultimate Werewolf (Wikipedia mirror)                                 | https://wiki-gateway.eudic.net/wikipedia_en/Ultimate_Werewolf.html    | 40+ Ultimate roles (Alpha Wolf, Cursed, Mystic Wolf, Wolf Cub, Dream Wolf, Sorcerer, Minion, Doppelgänger, Drunk…) — expansion scope, mostly rejected for phase 1                                        |
| S8  | BoardGameInformer — How to play Ultimate Werewolf                    | https://boardgameinformer.com/how-to-play-ultimate-werewolf/          | Basic vs advanced roles (Alpha Wolf, Cursed, Mystic Wolf, Hunter, Witch)                                                                                                                                 |
| S9  | FateRound — Mafia Online roles                                       | https://dev.fateround.com/games/mafia                                 | Mafia-variant roles (Mayor, Vigilante, Tracker, Detective, Jester, Serial Killer, Arsonist, Little Girl) — variants appendix, not classic Werewolf                                                       |
| S10 | Werewolf Detailed Rule Manual v1.7.0 (Chinese rules)                 | https://lrcpzl.wtx132.com/en/reference/rules                          | Special wolves (Wolf Beauty, White Wolf King, Hidden Werewolf, Werewolf King, Wraith Rider, Stone Statue Ghost); guard + save on the same target kills the target (a variant rule — see Witch edge case) |

## Role proposals

### 3.1 Phase 1 — add now (3 roles → 8 total)

#### Witch — Phù Thủy (Village) — highest priority, the biggest classic gap

- **What it is:** the most-played special role after Seer/Doctor. Every source
  lists it in the core set (S1, S2, S3, S4, S6). The current game has no
  counter to a night kill except the Doctor's blind protect — the Witch is the
  reactive answer.
- **Night action (new phase `NIGHT_WITCH`, last in the night):** the Witch
  learns who the wolves attacked, then may use **one healing potion** (save
  that player, once per game) and/or **one poison potion** (eliminate any
  player, once per game). Each potion works once per game; using both early
  leaves her with nothing for the endgame (S1, S2, S4).
- **Win condition:** village (wins when all werewolves are eliminated).
- **Interaction with existing roles:**
  - Doctor: the Doctor protects blind; the Witch reacts to the actual victim.
    If both save the same target, the target **survives** (picked rule —
    the S10 variant where guard + save kills the target is rejected as
    counter-intuitive; document the pick in the rule doc).
  - Poison bypasses the Doctor's protection (S1: "The shield stops the
    wolves, not the Witch's poison").
  - Seer: unaffected. Hunter: if the Witch poisons a Hunter, the Hunter still
    gets their shot (same chaining as today). Wolves: a poisoned wolf dies at
    dawn like a night victim and is revealed in the dawn text.
- **Deck impact:** Witch joins at 7+ players (see table in §3.4).
- **Engine impact (medium):** new phase + new action types + per-player
  potion flags + a **private reveal problem** (see §5, decision D-1): the
  Witch must be told the victim, but night targets are never broadcast today.
  The host already knows the victim; the reveal must reach only the Witch's
  client.
- **Sources:** S1, S2, S3, S4, S6.

#### Lycan — Người Lai Sói (Village, reads as Wolf) — cheap, high deduction value

- **What it is:** an innocent villager who "looks" like a werewolf when
  investigated (S4: "Lycans will be revealed as werewolves even though they
  are innocent").
- **Night action:** none — passive. The only effect is on the Seer's result.
- **Win condition:** village (counts as a non-wolf for parity).
- **Interaction:** Seer inspecting a Lycan gets `WEREWOLF` — this creates
  exactly the false-positive the Seer must reason about, and gives wolves a
  plausible "the Seer is lying / mistaken" defence. Wolves gain nothing
  directly (they still must kill the Lycan at night or vote them out).
- **Deck impact:** Lycan joins at 8+ players (see table).
- **Engine impact (low):** one mapping change — `INSPECT` returns `WEREWOLF`
  when the target is a Lycan. No new phase, no new action type, no new state
  beyond the role itself. `evaluateWerewolfWin` already counts by role, so a
  Lycan counts as a non-wolf automatically.
- **Sources:** S4.

#### Minion — Tay Sai (Werewolf faction) — cheap, fixes a wolf-side weakness

- **What it is:** works with the werewolves; **knows who the wolves are, but
  the wolves do not know the Minion** (S5, S7). Wins with the wolves.
- **Night action:** none — passive (does not vote on the kill, does not wake
  with the pack in the classic version; S7: "the moderator decides whether
  you work with the werewolves or the vampires" — here, always the wolves).
- **Win condition:** werewolf faction — wins when the wolves win; counts as a
  wolf for parity (so a 1-wolf + 1-minion endgame is a wolf win, same as 2
  wolves).
- **Interaction:** the Minion is the wolves' hidden vote in the day and a
  Seer trap: the Seer sees the Minion as `VILLAGER` (they are not a werewolf
  — S5 lists the Minion as its own tile; the plan picks "reads as villager"
  and documents it). The Minion's knowledge is deal-time only: the client
  derives the wolf ids locally from the seed, so **no network change** is
  needed to reveal them.
- **Deck impact:** Minion joins at 9+ players (see table).
- **Engine impact (low):** role + faction mapping (`getRoleFaction`:
  `MINION → WEREWOLF`) + win-count change (`evaluateWerewolfWin` must count
  Minion as a wolf for parity) + deal-time reveal in the Minion's role dialog.
  No new phase.
- **Sources:** S5, S7, S8.

### 3.2 Phase 2 — scoped, deliberately deferred (needs a win-condition rework)

These three are all well-sourced and wanted, but each one breaks the binary
`evaluateWerewolfWin` / `getRoleFaction` assumption, so they ship as a second
plan after phase 1 is played and balanced.

#### Cupid — Thần Tình Yêu (Village, first night only)

- **Action:** on night 1 only, picks two players as Lovers; the lovers learn
  each other. If one Lover is eliminated, the other dies of a broken heart
  (S1, S3, S6). If the Lovers are a wolf and a villager, they play against
  everyone and win only by being the last two standing (S1).
- **Engine impact (high):** new first-night-only phase `NIGHT_CUPID`; lovers
  state (`loverOf` map); death chaining on night kill AND day vote (a Lover
  voted out kills their partner — which can itself trigger a Hunter shot);
  a **third win condition** (lovers win as a pair). `WerewolfWinReason` needs a
  `LOVERS_WIN` value and the win check must run after every elimination,
  including chained ones.
- **Sources:** S1, S3, S6.

#### Village Fool — Kẻ Ngốc (Village)

- **Action:** none. **Effect:** if the village votes the Fool out, the Fool
  stays — but loses their vote for the rest of the game (S1; S6 "Village
  Idiot": "If voted out, revealed as the Village Idiot and survives — but
  loses their vote").
- **Engine impact (medium):** `resolveDayVote` needs a survived-once flag per
  player; the Fool's vote must be ignored afterwards (vote tally + UI must
  show they cannot vote); the reveal ("the Fool survives") is public.
- **Sources:** S1, S6.

#### Lone Wolf — Sói Đơn Độc (solo faction)

- **Action:** wakes with the pack (the other wolves think it is one of them)
  but wants to win alone; every second night it may secretly eliminate one of
  the other wolves (S1).
- **Engine impact (high):** a solo faction (`WerewolfFaction.LONE_WOLF`),
  a second-night-only night action, and a solo win condition (last one
  standing). The win check becomes three-way; the wolf-vote consensus must
  exclude the Lone Wolf's secret kill.
- **Sources:** S1.

### 3.3 Considered and NOT proposed (with reasons — so nobody re-adds them blindly)

| Role                                                                                                        | Why not                                                                                                                                                                                                                                                                                               | Source      |
| ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- |
| Guardian / Bodyguard                                                                                        | **Duplicate of Doctor.** Every source describes the same job (protect one player a night, never the same twice). S3: "Bodyguard, sometimes Doctor". Keep one role, document the alias in the rule doc.                                                                                                | S3, S4, S6  |
| Little Girl (Cô Bé)                                                                                         | "Peek while the wolves are awake" does not translate to a phone UI where actions are sequential private taps — there is no shared "eyes closed" moment to peek into. A digital adaptation (reveal a random wolf, X% chance the wolves learn who you are) would be a new design, not the classic role. | S3, S9      |
| Thief, Sleepover Guest, Scapegoat, Peeker                                                                   | GameClique twists (S1) that need spare cards / a shared night moment / tie rules this engine does not have. Revisit only if the user asks for the GameClique set specifically.                                                                                                                        | S1          |
| Robber, Troublemaker, Drunk, Doppelgänger, Mason, Insomniac                                                 | One Night Ultimate Werewolf roles (S5) — they swap cards during a single night. This is a multi-night game with no card swapping. Not transferable.                                                                                                                                                   | S5          |
| Alpha Wolf, Cursed, Mystic Wolf, Wolf Cub, Dream Wolf, Sorcerer, Wraith Rider, Wolf Beauty, White Wolf King | Ultimate Werewolf expansion set (S7, S8, S10) — 40+ roles with interacting exceptions (curses, awakenings, counter-kills). Each one is a rules subsystem; the set is a different game.                                                                                                                | S7, S8, S10 |
| Tanner / Jester                                                                                             | Solo "win by being voted out" (S5, S9). Implementable, but it rewards playing badly and warps the day vote for new players. Park it; revisit after phase 2 if the user wants solo roles.                                                                                                              | S5, S9      |
| Mayor, Vigilante, Tracker, Detective, Priest                                                                | Mafia-variant roles (S9), not classic Werewolf. Mayor (double vote) is the only cheap one — keep as a phase-3 candidate, not now.                                                                                                                                                                     | S9          |
| Hunter (2nd)                                                                                                | Already exists at 12 players. No change.                                                                                                                                                                                                                                                              | —           |

### 3.4 New role table (6–12 players, phase 1)

Preserves today's wolf counts (1 / 2 / 3 at 6 / 7–9 / 10–12) and Hunter
thresholds (1 at 6+, 2nd at 12). New roles enter one at a time so each count
stays playable and balanced: Witch at 7, Lycan at 8, Minion at 9.

| Players | Wolves | Seer | Doctor | Hunter | Witch | Lycan | Minion | Villagers |
| ------- | ------ | ---- | ------ | ------ | ----- | ----- | ------ | --------- |
| 6       | 1      | 1    | 1      | 1      | 0     | 0     | 0      | 2         |
| 7       | 2      | 1    | 1      | 1      | 1     | 0     | 0      | 1         |
| 8       | 2      | 1    | 1      | 1      | 1     | 1     | 0      | 1         |
| 9       | 2      | 1    | 1      | 1      | 1     | 1     | 1      | 1         |
| 10      | 3      | 1    | 1      | 1      | 1     | 1     | 1      | 1         |
| 11      | 3      | 1    | 1      | 1      | 1     | 1     | 1      | 2         |
| 12      | 3      | 1    | 1      | 2      | 1     | 1     | 1      | 2         |

(Counts verified: each row sums to the player count. Adapted from the S2
7–20 table and the S1 6–18 mix, scaled to this game's 6–12 range and to the
existing wolf/Hunter thresholds. The table is a starting point — tune after
playtesting; do not treat it as sacred.)

### 3.5 Night order (phase 1)

Sources disagree on the early order — S2's script is wolves → Doctor → Seer →
Witch; S4 is Seer → Guardian → Wolves → Witch; S1 is Guardian → Seer →
Werewolves → Witch — **but all agree the Witch acts last**, because she reacts
to the wolves' pick. The current engine order is Doctor → Wolves → Seer, so
the change is append-only:

`NIGHT_DOCTOR → NIGHT_WEREWOLF → NIGHT_SEER → NIGHT_WITCH → DAY_DAWN → DAY_VOTE`

Phases with no living actor are skipped automatically, as today
(`skipCurrentPhase` / `phaseActorMissing`). Lycan and Minion need no phase.

## Options considered

### Role scope

- **(a) +3 roles now (Witch, Lycan, Minion), phase 2 later — RECOMMENDED.**
  Smallest engine delta that closes the biggest classic gaps; Lycan/Minion are
  nearly free; only the Witch needs a new phase. Playable and balanceable at
  every count 6–12.
- **(b) +6 roles now (add Cupid, Village Fool, Lone Wolf).** Rejected for
  phase 1: all three need the win-condition rework (§3.2), which is the
  riskiest engine change in the whole plan. Doing it in the same pass as the
  Witch's private reveal doubles the blast radius.
- **(c) Full Ultimate Werewolf set (40+ roles).** Rejected: it is a different
  game (S7, S10) — curses, awakenings, counter-kills — and this app's
  host-authoritative, seeded-deal engine is not built for it.

### Role images

- **(a) Regenerate tokens as bust portraits in the banner's palette, display
  bigger — RECOMMENDED, combined with (d).** Bust (head + shoulders) reads at
  40–56 px where full-body does not; one style sheet (night palette
  indigo/violet/amber, consistent background, consistent framing) across all 8
  tokens; display at 56 px in the guide.
- **(b) Flat vector-style icons (like the Bida ball SVGs).** Fallback if
  regeneration still looks bad: crisp at any size, zero AI artefacts, but
  loses the "character card" feel the user originally wanted. Keep as the
  fallback, not the first try.
- **(c) Full-bleed scene tokens (character in a scene, like the banner).**
  Rejected for tokens: a scene at 56 px is noise; the banner works because it
  is 800 px wide.
- **(d) Keep the current images, redesign the guide layout only (bigger
  image, name + desc beside it).** Do this anyway (token display 40 → 56 px),
  but on its own it does not fix the inconsistent style — the user already
  rejected the set twice.

### Witch private reveal (decision D-1 — needs the user's call)

- **(A) Targeted broadcast with `forPlayerId` — RECOMMENDED.** The host sends
  a `WEREWOLF_PRIVATE_REVEAL { forPlayerId: <witch id>, victimId }` broadcast;
  every client receives it (broadcast cannot target one client) but only the
  Witch's client acts on it. Trust-model note, stated honestly: this is no
  weaker than today's design — roles are derived locally from a shared seed,
  so a modified client can already learn every role. The payload is visible
  to anyone inspecting network traffic, exactly like the seed is today.
- **(B) Witch acts blind.** The Witch picks a player to heal without knowing
  the victim (and poisons blind). No new event type, but it changes the role:
  the heal becomes a gamble, not a reaction. Rejected — it is not the Witch
  any source describes (S1, S2, S4 all have the Witch learn the victim).

### Supabase sync

- **(a) P1 trims + coalescing + sequence numbers — RECOMMENDED now.** No
  protocol change for other games, no client merge logic beyond a `seq`
  check, measurable immediately.
- **(b) Delta syncs (+ periodic full sync).** After P1 is measured; needs
  client-side merge + gap fallback. Do not build it blind — only if P1 still
  leaves the payload above budget.
- **(c) Split channels / server-side authority.** Non-goal: the
  host-authoritative design is a deliberate product choice (no backend game
  server); a second channel is a possible P2 follow-up, not part of this plan.

### Waiting room

- **(a) Extract the shared component from the Werewolf waiting room —
  RECOMMENDED.** The Werewolf lobby is the only real roster lobby; extracting
  it is a pure move with no behaviour change.
- **(b) Build a new shared component from scratch.** Rejected: it would
  re-decide every detail the Werewolf lobby already settled (tile size, empty
  slots, host Start, notices).
- **(c) Leave every game with its own waiting UI.** Rejected: Vocab Blitz
  already duplicates the "waiting" concept with a different visual (icon-only
  card), and any future N-player game would duplicate it a third time.

## Recommendation

Phase 1: Witch + Lycan + Minion (§3.1), the rule document (§Step 1),
image regeneration (§Step 2), engine + config (§Step 3), guide + i18n
(§Step 4), Supabase P1 (§Step 5), shared waiting-room component (§Step 6).
Phase 2 (separate plan, after phase 1 is played): Cupid + Village Fool +
Lone Wolf + the win-condition rework.

## Step 0 — Baseline & decisions (before touching anything)

- **Record the baseline:** guide screenshots (rules dialog at desktop +
  mobile, role dialog); the 5 token files + sizes; `bun test`
  (`werewolf-rules.test.ts`, 16 tests) result; `bunx tsc --noEmit` result;
  Supabase baseline for a 12-player game — count broadcasts by type and
  payload bytes for one full game (host console log, or Supabase dashboard →
  Realtime metrics). Without this, Step 5 has nothing to compare against.
- **Fix first (not part of this plan):** `werewolf-play-page.tsx` currently
  has a syntax error — missing a closing `>` on a div at line 122, introduced
  2026-11-28 ~14:10 by concurrent work (7 tsc errors). The dev error overlay
  shows on all pages until it is fixed. Fix it before running the Step 0
  baseline, or the baseline numbers are meaningless.
- **Decisions needed from the user (approval gates — do not proceed past
  Step 0 without them):**
  1. Role list for phase 1 (default: Witch, Lycan, Minion).
  2. Vietnamese role names (proposed: Witch = Phù Thủy, Lycan = Người Lai
     Sói, Minion = Tay Sai; Cupid = Thần Tình Yêu, Village Fool = Kẻ Ngốc,
     Lone Wolf = Sói Đơn Độc for phase 2). Confirm or correct.
  3. Image style: bust portraits in the banner palette (recommended) vs keep
     full-body cream style.
  4. Witch private reveal: option (A) targeted broadcast (recommended) vs (B)
     blind Witch.
  5. Vocab Blitz: adopt the shared waiting room (§Step 6) or keep its
     icon-only pending card.
- **Acceptance:** baseline numbers recorded in this plan (append them here);
  all 5 decisions answered; Studio Flow restarted with the fixed pipeline
  (required for Step 2).
- **Baseline measured 2026-11-28 (by coordinator, before Step 1):**
  - `bun node_modules/typescript/bin/tsc --noEmit` — 0 errors.
  - `bun test src/features/werewolf/utils/werewolf-rules.test.ts` — 16 pass, 0 fail.
  - `werewolf-play-page.tsx` line 122 already has the closing `>` on the div (confirmed — the ~14:10 syntax error is fixed; do not re-fix).
  - Supabase live-game baseline for a 12-player game NOT yet measured — needs one real 12-player game (broadcasts by type + payload bytes); Step 5 has nothing to compare against until then.

## Step 1 — Rule document (the careful doc — source of truth)

This is the step the user emphasised: the rule document must be done
carefully and thoroughly, before any code. It is reviewed on its own.

- Rewrite `docs/games/werewolf.md` as the source of truth: all 8 roles with
  faction, night action, win condition and source URL (§3.1); the new role
  table (§3.4); the night order (§3.5); win conditions including Minion
  (counts as a wolf for parity) and Lycan (counts as a villager, reads as a
  wolf to the Seer); edge cases, each decided explicitly:
  - Doctor + Witch save the same target → the target **survives** (S10's
    guard + save kills the target is rejected — document the pick).
  - Witch poison bypasses the Doctor's protection (S1).
  - Witch poison on a Hunter → the Hunter still gets their shot (same
    chaining as today).
  - Witch poison on a Wolf → dies at dawn, revealed like a night victim.
  - Seer inspecting a Lycan → `WEREWOLF` (S4); inspecting a Minion →
    `VILLAGER`.
  - Doctor cannot protect the same player two nights in a row (existing
    rule, keep).
  - Day vote tie → nobody out (existing rule, keep); a Hunter voted out at
    parity can still shoot the last Wolf and flip the result (existing rule,
    keep).
  - Night targets are never broadcast (existing secrecy rule, keep — except
    the Witch reveal, decision D-1).
- Draft the guide copy (short + detailed per role) and the i18n key list for
  Step 4. The guide's "Roles & Factions" section becomes: token, name,
  faction tag, 2–3 sentence description (what they do at night / how they
  win / one tip) — replacing the current one-liners.
- **Acceptance:** the user reads and approves `docs/games/werewolf.md`;
  every role has a source URL; every edge case above has a decided rule
  written down; no role, rule or number in the doc is unsourced. **Do not
  start Steps 2–6 until this is approved.**

## Step 2 — Images (regenerate, one token first)

- **Style sheet (write it down before generating):** bust portrait (head +
  shoulders, not full-body); single character, centred; background and
  palette matched to the Werewolf banner (indigo / violet / amber night
  tones, not warm cream); no text, no scenery, no shadow; 512×512 PNG.
  One sheet for all 8 tokens so the set is consistent.
- **Mood (user decision 2026-11-28): DARK / FIERCE, not cute.** Dark eerie
  tones, dramatic lighting, cold sharp tense expressions — fits the night /
  moon palette of the Werewolf banner. NEVER cute / friendly cartoon, never
  the bright cream background of the old 5 tokens.
- **Style (user decision 2026-11-28): 2.5D stylized semi-flat illustration**
  (flat colors + soft cel shading, slight depth — like the existing role
  tokens). NEVER realistic painting / 3D render / photorealistic detail.
  (Discarded: cute Witch job 7334d837; dark realistic Witch job 997509c3.
  Current retake: 2.5D + dark job e1023604.)
- **Process:** generate **one token first (Witch)** → user approves the style
  → generate the other 2 new tokens → re-generate the 5 existing tokens in
  the same style (only if the user approves the new style for them too;
  otherwise keep the existing 5 and accept a mixed set — decision point).
  Use each job's raw image before background removal; check every image by
  opening it before installing (standing rule: never install a generated
  image without looking at it).
- **Display:** guide token `w-10 h-10` (40 px) → `w-14 h-14` (56 px) in
  `werewolf-rules-content.tsx`; the role dialog reuses the same tokens
  through `ROLE_IMAGE` (no code change there beyond the map entries).
- **Files:** `public/games/werewolf/{witch,lycan,minion}.png` (+ the 5
  re-generated tokens if approved). Keep the old tokens backed up outside the
  repo before overwriting.
- **Acceptance:** the user eyeballs all 8 tokens at guide size (56 px) and
  at role-dialog size; consistent framing / background / palette across the
  set; no visible face or hand artefacts at display size; each token reads
  as its role at 56 px (a stranger can tell Witch from Doctor).

## Step 3 — Engine & config (phase-1 roles)

Files: `src/features/werewolf/types/index.ts`,
`src/features/werewolf/utils/werewolf-rules.ts`,
`src/features/werewolf/utils/werewolf-rules.test.ts`,
`src/features/werewolf/hooks/use-werewolf-room.ts` (Witch reveal only).
No change to `werewolf-config.ts` (6–12 players, timeouts unchanged).

- **Types:** `WerewolfRole += WITCH, LYCAN, MINION`;
  `WerewolfPhase += NIGHT_WITCH`; `WerewolfActionType += WITCH_HEAL,
WITCH_POISON` (or `HEAL / POISON` — pick one name, keep the existing
  `PROTECT / KILL_VOTE / INSPECT` style); `WerewolfPlayerState +=
witchHealUsed: boolean, witchPoisonUsed: boolean` (per-player potion
  flags; false for non-Witches); `WerewolfMatchState` needs no new top-level
  field — the night victim is already `nightKillTargetId`.
- **`buildRoleDeck`** (`werewolf-rules.ts:25`): implement the §3.4 table.
  Keep the wolf thresholds (1 / 2 / 3) and Hunter thresholds (6+, 2nd at 12)
  exactly as today.
- **`getRoleFaction`:** `MINION → WEREWOLF`, `LYCAN → VILLAGE` (Witch →
  VILLAGE). Everything else unchanged.
- **`evaluateWerewolfWin`:** count Minion as a wolf for parity (a 1-wolf +
  1-minion endgame is a wolf win). Lycan counts as a non-wolf (already the
  case — it counts by role). No faction-field change.
- **Seer `INSPECT`:** target is a Lycan → result `WEREWOLF` (S4); target is
  a Minion → `VILLAGER`. Both are local computations (the Seer already
  computes their result locally from the derived deck) — no network change.
- **Witch heal / poison** (`applyWerewolfAction`): heal sets
  `nightSavedPlayerId` (same field the Doctor uses — the dawn resolution
  already spares the saved player); poison sets a night elimination directly
  (bypasses the Doctor — do not route it through `nightSavedPlayerId`).
  Enforce once-per-game in the engine: a second heal/poison returns an
  error code (`WITCH_POTION_USED`); the UI disables the buttons after use
  (the engine is the authority, the UI is a convenience).
- **Night flow:** `advanceAfterNightWerewolf` → `NIGHT_SEER` →
  (new) `advanceAfterNightSeer` → `NIGHT_WITCH` → `resolveDawn`. Add a
  `NIGHT_WITCH` branch to `skipCurrentPhase` (timeout skips the Witch's
  action) and to `phaseActorMissing` (skip the phase entirely when the
  Witch is dead). `timeoutForPhase` in `use-werewolf-room.ts` already maps
  "night action" phases to `nightSeconds` — add `NIGHT_WITCH` to its list
  (the Witch uses the same night-action timeout).
- **Witch private reveal (decision D-1, option A):** new event
  `WEREWOLF_PRIVATE_REVEAL { forPlayerId, victimId, timestamp }` in
  `src/shared/types/room.ts` (`RealtimeEventType` + the `RealtimeEvent`
  union). The host sends it right after `finalizeWolfVotes`, before the
  `NIGHT_WITCH` phase starts; only the client whose id matches `forPlayerId`
  shows the victim (and enables heal/poison); every other client ignores it.
  Document the trust-model note (§Options considered, D-1) in the code
  comment, not just in this plan.
- **Minion deal-time reveal:** the Minion's client derives the wolf ids
  locally from the seed (same mechanism as the Seer's local result). Show
  them in the Minion's role dialog ("Your pack: …"). No network change.
- **Tests** (`werewolf-rules.test.ts`, extend the existing 16): deck tables
  for every count 6–12 (exact role multiset per §3.4); Witch heal saves the
  wolf victim; Witch poison kills anyone incl. a Doctor-protected player;
  second heal / second poison rejected; Witch phase skipped when the Witch
  is dead; Lycan inspected as `WEREWOLF`; Minion counts as a wolf for parity
  (1 wolf + 1 minion vs 1 villager = wolf win); Minion inspected as
  `VILLAGER`.
- **Acceptance:** `bun test` passes (16 existing + new tests); `bunx tsc
--noEmit` clean; a 12-player test game deals exactly the §3.4 row; the
  Witch can heal once and poison once, never twice; a dead Witch never
  blocks the night.

## Step 4 — Guide content + i18n

- **`werewolf-rules-content.tsx`:** turn the `ROLES` array into a small
  registry (one entry per role: image, name key, desc key, faction key) so
  adding a role is one entry; render faction as a tag next to the name;
  token display `w-10 h-10` → `w-14 h-14`; add the night-order list
  (Doctor → Wolves → Seer → Witch) to `HOW_TO_PLAY`; extend `WIN_RULES`
  with Minion ("counts as a wolf") and the Lycan note ("reads as a wolf to
  the Seer"). Keep the 3-card layout (Roles / How to play / Win rules) —
  no layout redesign in this step.
- **Role dialog:** `ROLE_IMAGE` map += `witch, lycan, minion` (the dialog
  already reuses the tokens; verify the Minion's pack list renders there).
- **i18n** (`src/messages/en.json`, `vi.json`, `ja.json`, `rules`
  namespace): new keys per role — `werewolfRoleWitch`,
  `werewolfRoleWitchDesc`, `werewolfRoleLycan`, `werewolfRoleLycanDesc`,
  `werewolfRoleMinion`, `werewolfRoleMinionDesc` — plus night-order and
  win-rule key updates. Vietnamese names as decided in Step 0 (proposed:
  Phù Thủy / Người Lai Sói / Tay Sai). No parenthetical dual-language
  labels, no decorative emojis (project rule).
- **Acceptance:** the guide shows 8 roles with the right images, faction
  tags and descriptions in **all three languages** (open it in en, vi and
  ja — no missing-key fallback text anywhere); the night order in the guide
  matches the engine order (§3.5); the role dialog shows the Minion's pack.

## Step 5 — Supabase sync optimisation (resource use)

### 5.0 Current-state audit (verified 2026-11-28 — see "Current state" above)

| Item                    | Today                                                                                                                                                                                                                                                          |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Channel                 | One per room: `room-<CODE>`, public, presence key `clientId`, broadcast `self: false, ack: true` (`use-werewolf-room.ts`, channel setup effect)                                                                                                                |
| Presence                | `track({ id, role, joinedAt, name, avatarSeed, avatarStyle })` on `SUBSCRIBED`; `sync` rebuilds the whole peer list; `join` appends; `leave` removes + host starts a 10 s grace timer, then marks the player out                                               |
| Broadcast               | Single event name `game_event`, payload = `RealtimeEvent` union (`room.ts`)                                                                                                                                                                                    |
| `WEREWOLF_GAME_START`   | Host → all, once at start **and** again on every `REQUEST_SYNC`; `{ seed, playerIds, startedBy, timestamp }`                                                                                                                                                   |
| `WEREWOLF_ACTION`       | Non-host → host (but broadcast to **all** clients; non-hosts ignore it); one per action (every wolf vote, every day vote)                                                                                                                                      |
| `WEREWOLF_STATE_SYNC`   | Host → all after **every** state change; **full** `WerewolfPublicState` (phase, round, 12 players with `id, name, avatarUrl, isAlive, votedTargetId`, both elimination ids, winner, win reason, **whole `logs` array**, `pendingHunterShot`) + `phaseDeadline` |
| `WEREWOLF_REQUEST_SYNC` | Every client once, 800 ms after subscribe — even when no game is running                                                                                                                                                                                       |
| `WEREWOLF_PLAYER_LEFT`  | Explicit leave only; host marks the player out                                                                                                                                                                                                                 |
| Countdown               | Local 1 s interval from `phaseDeadline`; no traffic                                                                                                                                                                                                            |
| Host migration          | New host rebuilds from the last public state it received, re-broadcasts; pending night targets are lost (never broadcast)                                                                                                                                      |
| Cleanup                 | Unmount clears the phase timer + leave timers and calls `supabase.removeChannel`                                                                                                                                                                               |

### 5.1 Measured waste (quantify in Step 0, then fix)

1. **Roster re-sent on every sync.** `avatarUrl` (~90 chars, DiceBear URL)
   - `name` per player never change mid-game, yet ride in every
     `STATE_SYNC` — ~1–1.5 KB of the ~2–3 KB payload for a 12-player game.
2. **`logs` grows unboundedly.** One entry per phase event (~4–6 per round),
   never truncated — after 10 rounds ~50 entries, and every sync re-sends
   all of them.
3. **Vote storm.** Each day/night vote is `ACTION` → host applies → full
   `STATE_SYNC`. 12 voters ≈ 12 + 12 broadcasts in a burst, each carrying
   the full state.
4. **`REQUEST_SYNC` for everyone.** Every client sends it once on
   subscribe; the host answers with up to 2 broadcasts (`GAME_START` +
   `STATE_SYNC`) per requester, to everybody — including requesters that
   already hold the deal.
5. **No sequence number.** A delayed / duplicate `STATE_SYNC` can overwrite
   newer state. `timestamp` is wall-clock `Date.now()` (skew-prone), and the
   countdown inherits the skew.
6. **`ack: true` is per-channel**, not per message — every send waits for
   server acknowledgement. Do not flip it blindly; measure first.

### 5.2 P1 — do now (low risk, no protocol change for other games)

- **(a) Cap the logs in the public state.** `toPublicState` sends only the
  last 20 log entries. (The host keeps the full log locally; the public
  view never needs more than the recent rounds.)
- **(b) Send the roster once.** `GAME_START` carries the roster
  (`id, name, avatarUrl` per player). Later `STATE_SYNC`s carry only
  `id, isAlive, votedTargetId` per player; clients cache the roster by id
  and merge. A client that missed the roster (late joiner) gets it via the
  `REQUEST_SYNC` reply (which already re-sends `GAME_START`).
- **(c) Coalesce syncs during vote phases.** The host applies actions
  immediately but broadcasts `STATE_SYNC` at most once per 200 ms (trailing
  debounce) while in `NIGHT_WEREWOLF` / `DAY_VOTE`. The live vote display
  stays near-real-time; the burst becomes 1–2 broadcasts instead of ~12.
  Outside vote phases (single-actor phases, dawn, Hunter shot) the broadcast
  stays immediate — no debounce where only one message is expected.
- **(d) Smarter `REQUEST_SYNC`.** The request carries `hasDeal: boolean`;
  the host skips re-sending `GAME_START` when the requester already holds
  the deal, and sends `STATE_SYNC` only. (Broadcast still reaches everyone
  — it cannot target one client — but the reply shrinks from 2 messages to
  1 for the common case.)
- **(e) Sequence numbers.** The host keeps a monotonic `seq` counter,
  incremented on every `STATE_SYNC`; clients ignore any sync with
  `seq <= lastAppliedSeq`. Add `seq` to the `WEREWOLF_STATE_SYNC` payload
  type in `room.ts`. This also fixes the host-migration case (the new host
  continues from the highest `seq` it saw).
- **(f) Clock offset for the countdown.** Include the host's `Date.now()` as
  `serverTime` in `STATE_SYNC`; each client computes
  `offset = serverTime - Date.now()` once per sync and applies it to the
  displayed countdown. No extra messages, removes the skew.
- **(g) Measure before touching `ack`.** Record the send latency with
  `ack: true` in the Step 0 baseline; only consider a second channel for
  best-effort syncs if the measurement shows it matters. Do not change the
  channel config in P1.

### 5.3 P2 — after P1 is measured (only if the payload is still above budget)

- **Delta syncs.** `STATE_SYNC` becomes `{ seq, phase, round,
changedPlayers[], eliminations, winner, newLogs[], phaseDeadline }`; a
  full sync is sent every 5th sync and on every `REQUEST_SYNC` reply.
  Clients apply deltas on top of the cached state and request a full sync
  on any `seq` gap. This is real client merge logic — build it only with
  the P1 numbers in hand, and keep the full-sync fallback.
- **Split channels (possible, not planned).** Presence/roster on one channel,
  game broadcasts on another — only if Supabase metrics show presence
  traffic interfering with game traffic. Explicitly out of this plan.

### 5.4 Acceptance (Supabase section — measured, not vibes)

- Step 0 baseline recorded (broadcasts by type + payload bytes for a
  12-player game, one full game).
- After P1, the same game uses **≤ 40% of the baseline `STATE_SYNC`
  bytes** (no avatar/name repeat, logs capped) and **≤ 50% of the baseline
  broadcast count** in vote phases (coalescing).
- No behaviour change visible to players: vote storm (12 voters), late
  joiner mid-game, host leaves mid-game (migration), player leaves (10 s
  grace), spectator view — all pass the Step 7 checklist.
- Stale-sync test: a delayed / duplicate `STATE_SYNC` (lower `seq`) is
  ignored and never overwrites newer state.
- Countdown matches the host's within 1 s on two devices with different
  clocks (offset fix).
- `bun run build` passes; no change to `use-room-realtime.ts` or any other
  game's sync (Werewolf only).

## Step 6 — Shared multiplayer waiting-room component

### 6.0 Why

The Werewolf lobby is the only real roster lobby in the app, and it was just
polished (no header, equal-size tiles, 720 px, centred ignoring the header).
Vocab Blitz duplicates the "waiting" concept with a different visual
(icon-only card), and any future N-player game would duplicate it a third
time. Extract the Werewolf lobby into a shared component; migrate Werewolf
first (pure move, no visual change); decide Vocab Blitz separately.

### 6.1 Design

- **Location:** `src/shared/components/multiplayer-waiting-room.tsx`
  (next to `multiplayer-scoreboard.tsx`, the same shared surface family).
  Keep it under 300 lines (project rule); split the tile into a local
  sub-component inside the same file if it grows.
- **What is shared (moved verbatim from the Werewolf lobby):** the card shell
  (`rounded-2xl bg-card p-5 sm:p-8`); the roster grid (2 cols, sm: 3 cols);
  the player tile (Avatar + name + Host badge) and the empty slot built with
  the **same** tile structure (40 px dashed circle + `text-sm` waiting text,
  exactly the filled tile's height); the connection notices (offline /
  joining); the footer (Start button + "need more players" hint + min–max
  range). The `sm:-translate-y-7` header compensation stays on the **card**
  for now (see the note in §6.3 — it arguably belongs in the stage layout).
- **What stays per-game:** the player list and host identity (each game maps
  its own presence shape to the shared one); whether there is a Start button
  at all (Werewolf: yes, host-only; 2-player games: no lobby); the labels
  (see i18n below); the page width / centring (the play page owns
  `max-w-[720px]` vs `640px` — the component does not decide its own width).
- **Props (draft API — finalise in the implementation, do not gold-plate):**
  ```ts
  interface WaitingRoomPlayer {
    id: string;
    name: string;
    avatarUrl: string;
  }
  interface MultiplayerWaitingRoomProps {
    players: WaitingRoomPlayer[]; // joined players, earliest first
    hostId: string | null; // host badge by id (not by index — more robust than today's index-0 rule)
    targetPlayerCount: number; // slots to render (filled + empty)
    minPlayers: number;
    maxPlayers: number;
    isHost: boolean;
    canStart?: boolean; // default: players.length >= minPlayers
    onStartGame?: () => void; // omitted = no Start button (games without a host start)
    connectionState: "offline" | "joining" | "ready";
    labels: {
      waiting: string; // empty slot + non-host status text
      host: string; // Host badge
      startGame: string;
      needMorePlayers: string; // shown with { min } interpolated by the caller
      playersRange: string; // e.g. "6–12 Players" (caller interpolates min–max)
      offline: string;
      joining: string;
    };
    footer?: ReactNode; // optional game-specific extra under the Start button
  }
  ```
- **i18n:** follow the `MultiplayerScoreboard` pattern — the shared component
  takes plain strings, each game passes its own translated strings. No
  `useTranslations` inside the shared component, no namespace prop. (The
  current Werewolf lobby uses `useTranslations("werewolf")` + `("games")`
  internally; that moves to the caller.)
- **Data mapping (one thin mapper per game):** Werewolf maps
  `WerewolfRoomPlayer[]` → `WaitingRoomPlayer[]` (id / name / avatarUrl are
  already there; `hostId` = earliest joiner's id). A future game maps its own
  presence shape the same way. Do not make the shared component accept
  `PlayerPresence` / `OpponentProfile` directly — those shapes differ per
  game and would leak game concerns into the shared component.

### 6.2 Migration

1. **Create the shared component from the Werewolf lobby** (move, don't
   rewrite): copy the lobby's JSX, replace its internal translations with
   the `labels` prop, replace the index-0 host rule with `hostId`. Werewolf
   switches to it with the same props it already has. **No visual change
   is the point of this step.**
2. **Vocab Blitz — decision from Step 0, option A or B:**
   - (A) Adopt the shared roster with 2 slots (me + waiting opponent),
     replacing the icon-only pending card. The `waiting-opponent.png` icon
     is retired (or kept as the empty slot's avatar — not recommended: the
     illustration turns muddy at 40 px, the same problem as the role tokens).
   - (B) Keep the icon-only pending card. Vocab Blitz is a 2-player game;
     a 2-slot roster adds little over the icon + the scoreboard's waiting
     pill. **Default recommendation: (B)** — do not force the roster where
     the game has no lobby.
3. **Word Duel / Word Grid — not migrated (non-goal).** They have no lobby
   by design; the Match VS dialog + scoreboard pill is their waiting UI.
   Adding a lobby screen to 2-player games is a product decision, not a
   refactor.

### 6.3 Open points (decide during implementation, not before)

- The `sm:-translate-y-7` header compensation: it currently lives on the
  Werewolf waiting-room card, but the offset is a property of the **page
  layout** (RoomHeader height vs the centred stage), not of the waiting
  room. If a second game adopts the component, the compensation should
  move into the shared stage layout (`game-stage.tsx`) instead of being
  copied per game. Do **not** change `game-stage.tsx` in this plan — it is
  used by 7 play pages; flag it as a follow-up.
- `targetPlayerCount` vs `minPlayers`: Werewolf renders
  `targetPlayerCount` slots (the room's chosen size, default 8) while the
  footer shows the min–max range. Keep both props — do not collapse them.

### 6.4 Acceptance

- Werewolf lobby is pixel-identical before / after (screenshots desktop +
  mobile, 1 player + 6 players + 12 players): same tiles, same empty slots,
  same Start button behaviour, same notices.
- `bunx tsc --noEmit` clean; no behaviour change (host Start, need-more
  hint, offline / joining states all still work).
- Vocab Blitz decision (A or B) recorded; if (A), its pending state shows
  the shared roster with 2 slots and the Start flow still works.

## Step 7 — Docs & verification

- Update `docs/games/werewolf.md` (the Step 1 rewrite is the source of
  truth — keep it in sync with the engine as Steps 3–6 land), and
  `docs/codegraph.md` §2 if it lists the werewolf files (new role files,
  the shared waiting-room component, the new Supabase event type).
- Mark this plan done (append the completion note + date at the top).
- **User runs** (the assistant does not auto-run build / tests — project
  rule): `bun test` (`werewolf-rules.test.ts`, 16 existing + new tests),
  `bun run build`, `bunx tsc --noEmit` (use
  `bun node_modules/typescript/bin/tsc --noEmit` — `bunx tsc` times out),
  `bun run format:check`.
- **Manual checklist (12-player game, 2 tabs + 1 phone if possible):**
  deal shows the §3.4 row for the chosen count; Witch heal saves the wolf
  victim; Witch poison kills anyone incl. a Doctor-protected player; Witch
  cannot heal/poison twice; Lycan inspected as a wolf; Minion wins with the
  wolves and sees their pack; night order is Doctor → Wolves → Seer →
  Witch; late joiner mid-game gets the deal + state; host leaves mid-game
  (migration works, game continues); player leaves (10 s grace, then out);
  spectator view; guide in en / vi / ja (no missing keys); waiting room
  identical to before (Step 6); mobile ~390 px layout (roster, guide,
  dialogs).
- **Supabase checklist:** the §5.4 numbers (payload ≤ 40% of baseline,
  vote-phase broadcasts ≤ 50%, stale-sync ignored, countdown within 1 s
  across devices).

## Testing plan & bot system (test-only)

> Added 2026-11-28, at the user's request ("how do we get 6–12 people to
> test, can we add bots, build a bot system to test with"). **Status:
> awaiting review together with the rest of this plan; implement after core
> Phase 1 (Steps 1–6) is done.** Bots are test-only: they exist so a full
> game can be tested with one human, and must never appear in a real game.

### 8.1 Why bots, and the rule that governs them

- The standing rule was "no bots in Werewolf — play like real life, bots
  only when the user explicitly asks for testing". The user has now
  explicitly asked for bots **to test with**, so bots are allowed under
  that rule — test-only, default off, confined to test rooms (§8.5).
- Design principle, in one line: a bot must be **indistinguishable from a
  human to the engine and the network path** (same channel, same events,
  same seeded deal — otherwise the test proves nothing), and
  **unmistakable as a bot to every human** (name prefix, badge, test-room
  flag — otherwise a bot leaks into a real game unnoticed).
- Bots are a test harness, not a game feature: no bot difficulty levels,
  no bot personalities, no bot-vs-bot showcase. If a test needs a smarter
  bot, improve the decision table (§8.3) — never special-case the engine
  for bots.

### 8.2 Test plan — scenarios

`[BOT]` = runnable with bots filling the missing seats (1 human: the host).
`[HUMAN]` = needs real people / devices; bots cannot cover it.

#### 8.2.1 Player counts & roles (all [BOT])

- 6 / 8 / 12 players: a full game completes with bots filling every seat
  except the host; the dealt deck matches the §3.4 row for that count.
- Witch heal saves the wolf victim (victim alive at dawn, heal potion
  spent). [BOT] — needs the Witch reveal (§8.8, assumption A-1).
- Witch poison kills anyone, including a Doctor-protected player (poison
  bypasses the protect, §3.1). [BOT]
- Second heal / second poison rejected: the engine returns
  `WITCH_POTION_USED` and the UI disables the buttons after use (§Step 3).
  [BOT]
- Witch phase skipped when the Witch is dead (no living Witch → night goes
  straight to dawn, §3.5). [BOT]
- Lycan inspected as `WEREWOLF`; Minion inspected as `VILLAGER` (§3.1).
  [BOT] — needs a bot (or human) Seer inspecting a bot Lycan / Minion.
- Minion counts as a wolf for parity: 1 wolf + 1 minion vs 1 villager =
  wolf win (§Step 3 tests + one live game). [BOT]
- Minion sees the pack in the role dialog (deal-time reveal, §Step 3).
  [BOT] — verify in the bot's derived state, not on screen (bots have no
  screen; check the derived wolf ids in the bot log, §8.2.3).

#### 8.2.2 Edge cases & sync (mixed)

- Host leaves mid-game → host migration: the game continues under the next
  host (§5.0). **[HUMAN] — needs 2 humans** (host + one more human); bots
  fill the rest. A bot must never become host (§8.6, guard G-4).
- Hunter shot chains: a Hunter eliminated (night or day) shoots, and a shot
  that kills another Hunter chains again. [BOT]
- Day vote tie → nobody out (§3.1, existing rule). [BOT] — bots can be
  forced to split votes evenly for this case.
- Vote storm, 12 voters: all bots vote in the same burst; measure broadcasts
  by type + payload bytes and compare with the §5.4 budget (vote-phase
  broadcasts ≤ 50% of the Step 0 baseline). [BOT] — this is the scenario
  the bot system exists for: 12 humans cannot be gathered on demand.
- Late joiner mid-game: a human joins a running bot-filled game and gets the
  deal + current state via `REQUEST_SYNC` (§5.0). **[HUMAN] — 1 human
  joining.**
- Spectator: a human joins after the game started and watches (no role, no
  actions). [HUMAN]
- Stale sync ignored: a delayed / duplicate `STATE_SYNC` with a lower `seq`
  never overwrites newer state (§5.4). [BOT] — replay an old sync from the
  bot log; **blocked until the client-side `seq` check lands** (§8.8,
  assumption A-3: the check is not in the code yet).
- Countdown within 1 s across devices with different clocks (§5.4, P1-f).
  **[HUMAN] — 2 devices.**
- Guide in en / vi / ja: all 8 roles, no missing-key fallback text anywhere
  (§Step 4 acceptance). [HUMAN] — eyeball, bots cannot read.
- Waiting room identical before / after Step 6 (tiles, empty slots, Start
  button, notices) — plus the bot badge, which appears only in test rooms
  (§8.6). [HUMAN] — screenshots desktop + mobile.
- Mobile ~390 px layout (roster, guide, dialogs) in a bot-filled game.
  [HUMAN]

#### 8.2.3 What the bot run must log

- Every bot action (phase, actor, action type, target, accepted / rejected
  - error code) with a timestamp, so a failed scenario can be replayed from
    the log instead of re-played by hand.
- Per-game summary: rounds played, eliminations by cause (night kill /
  poison / day vote / Hunter shot), winner + win reason, broadcast counts
  by type (for the §5.4 comparison).

### 8.3 Bot decision table (one rule per phase / role)

Bots decide from exactly what a human client knows: the public state
(`STATE_SYNC`), their own derived role (from the shared seed, same as any
client), their own inspection history, and — for the Witch — the private
reveal (assumption A-1). A bot never reads the host state, never reads
another player's derived role, and never calls the engine directly. All
probabilities are starting values; tune them only if a scenario cannot be
reproduced.

| Phase / role                 | Bot does                                                                                                                                                                                                                                                                     | Notes                                                                                                                                                                                                                                                                                                              |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `NIGHT_DOCTOR` (Doctor bot)  | Protect a random alive player (not self 80% / self 20%); never the player protected last night                                                                                                                                                                               | Engine rule: Doctor cannot protect the same player two nights in a row. No valid target → `SKIP`.                                                                                                                                                                                                                  |
| `NIGHT_WEREWOLF` (wolf bots) | All wolf bots vote the **same** target: the first wolf bot picks a random alive non-wolf; the others follow it                                                                                                                                                               | Wolf bots derive the pack from the seed (same mechanism as the Minion's deal-time reveal) and never vote a pack member. If a human wolf is in the pack, bots read the public `votedTargetId` and follow the human's vote when one exists — this tests consensus with a human in the loop.                          |
| `NIGHT_SEER` (Seer bot)      | Inspect a random alive player never inspected before                                                                                                                                                                                                                         | Never self. The bot stores the result locally, like a human Seer.                                                                                                                                                                                                                                                  |
| `NIGHT_WITCH` (Witch bot)    | Heal: if the reveal named a victim, heal when the victim is the Witch herself (always) or with 70% probability otherwise; if no reveal arrived, **never heal blind**. Poison: with 15% probability per night, poison a random alive player other than self; otherwise `SKIP` | A blind heal would mask the missing reveal (A-1) — the scenario is marked blocked instead of faked. `SKIP` (or the phase timeout) ends the Witch's turn.                                                                                                                                                           |
| `DAY_VOTE` (all alive bots)  | Vote with 90% probability, abstain 10%; target is a weighted random among alive players other than self                                                                                                                                                                      | Weight ×3 toward a player the bot inspected as `WEREWOLF` (Seer bot); ×2 toward the current plurality target in the public `votedTargetId` (follow the room); ×0 for pack members — wolf / Minion bots never vote their own pack. A Minion bot votes for a random alive non-pack player (defends the pack by day). |
| `HUNTER_SHOT` (Hunter bot)   | Shoot a random alive player other than self; if the bot inspected someone as `WEREWOLF`, shoot them                                                                                                                                                                          | The bot must answer even when the game is about to end; a chained shot (shot kills another Hunter) chains again.                                                                                                                                                                                                   |
| Lycan / Villager             | No night action (passive); day vote per the `DAY_VOTE` row                                                                                                                                                                                                                   | —                                                                                                                                                                                                                                                                                                                  |
| Minion                       | No night action, does not vote on the night kill (classic rule, §3.1); day vote per the `DAY_VOTE` row                                                                                                                                                                       | —                                                                                                                                                                                                                                                                                                                  |
| Timing (all bots)            | Each bot acts after a random 0.5–2 s delay from the phase start                                                                                                                                                                                                              | A realistic burst exercises the 200 ms sync coalescing (§5.2-c) the way humans do; all-at-once would not. Bots never act after the phase deadline — the host's timeout skips them, same as a slow human.                                                                                                           |

### 8.4 Configuration — how many bots, which roles

- The host adds bots one at a time from the waiting room ("Add bot" button,
  host-only, test rooms only, §8.5). Each bot fills one empty slot, up to
  `targetPlayerCount` (default 8, room config; the room's chosen size,
  §6.3). "Remove bot" takes one out — the bot leaves the channel, presence
  `leave` fires, and the roster shrinks; mid-game removal follows the same
  10 s grace → marked out as a human leaver (§5.0), which is itself a
  useful test.
- Bots count toward `minPlayers` for Start: `startGame` builds `playerIds`
  from the presence roster (`use-werewolf-room.ts`, `startGame`), and bots
  are presence entries like anyone else — no change needed there. A game of
  1 human + 5 bots starts exactly like a 6-human game.
- Roles are NOT chosen for bots: every player — human or bot — gets their
  role from the same seeded deal (`deriveWerewolfRoles`, `buildRoleDeck`).
  A bot never requests a role, and there is no "make this bot the Witch"
  button: forcing a role would test a different deal than the real one. If
  a scenario needs a specific role on a bot (e.g. Witch-bot heal test),
  re-deal (leave + re-add bots, or restart the room) until the seed deals
  it — or run the scenario with the role on the human and bots in the other
  seats. Note the seed in the bot log so the deal is reproducible.
- Bot names come from a fixed pool (`bot-names.ts`, e.g. `[BOT] An`,
  `[BOT] Bình`, … — Vietnamese first names, distinct per bot, numbered if
  the pool runs out). A bot's `clientId` is `bot_<random>` (never collides
  with a human `client_<random>` id, `getOrCreateClientId`).

### 8.5 On / off — the test-room flag

- A room is a test room only when its config carries `allowBots: true`
  (name to finalise at implementation; stored in the room config the server
  already returns — `useWerewolfRoom` fetches it via
  `GET /api/rooms?code=`, `roomConfig`). **Default: off.** The flag is NOT
  in the normal Create Room flow — there is no "allow bots" toggle on the
  create screen, so a normal room can never be created with bots on.
- The only way to turn it on is the dev-mode entry point — **decided at
  implementation (2026-11-28, revised 2026-11-28): a floating test panel,
  rendered by the play page only when `process.env.NODE_ENV !==
"production"`** (no URL param — the old `?test=1` entry was removed the
  same day). The panel is dynamically imported (`next/dynamic`, `ssr:
false`), so a production build never loads the bot code at all. The entry
  point must not be reachable from the normal lobby flow.
- The floating panel shows the "Add bot" controls only when `allowBots` is
  true AND the viewer is the host. In a normal room (or a production
  build) the panel does not exist — not disabled, absent — so there is
  nothing to tap by accident. The panel is collapsible to a small floating
  button; hidden that way, the screen looks like the production view.
- The flag is visible to every client (it rides in the room config), so any
  client can show "test room" state; the game-start guard (§8.6, G-1) runs
  on the host, where the deal happens.

### 8.6 Separation from real game code + guards so bots never leak

- Module: `src/features/werewolf/bots/` — `bot-client.ts` (channel +
  presence + the action loop), `bot-decisions.ts` (the §8.3 table as pure,
  unit-testable functions), `bot-names.ts` (name pool),
  `werewolf-test-panel.tsx` (the floating dev test panel). Nothing else in
  the werewolf feature imports from `bots/`; the play page dynamically
  imports the test panel (dev builds only) instead of rendering bot
  controls in the waiting room.
- Bots act through the network, never through the engine: a bot sends
  `WEREWOLF_ACTION` on its own channel instance, exactly like a non-host
  human (`submitAction`, non-host branch). The host applies it with
  `applyWerewolfAction` and broadcasts the sync. A bot never calls
  `applyWerewolfAction`, `skipCurrentPhase`, or any engine function
  directly, and never touches `hostStateRef` — if a test passes only
  because a bot bypassed the network, it tested nothing.
- No engine change for bots: `werewolf-rules.ts` is untouched. The only
  hook changes are the ones listed here: read `allowBots` from `roomConfig`;
  Add / Remove bot controls in the waiting room; the game-start guard (G-1);
  host candidacy skips bots (G-4). `room.ts` needs no new event type (bots
  reuse `WEREWOLF_ACTION` / `WEREWOLF_STATE_SYNC` / `WEREWOLF_REQUEST_SYNC`
  / `WEREWOLF_PLAYER_LEFT`).
- Identity in the roster: a bot is identified by both its `clientId` prefix
  (`bot_`) and its name prefix (`[BOT]`). The engine already has an `isBot`
  field (`WerewolfPlayerInput.isBot?`, `WerewolfPlayerState.isBot`) — reuse
  it: `buildRoster` must map it from the presence entry instead of
  hard-coding `isBot: false` as it does today (a real code gap the bot
  implementation must fix, otherwise the engine cannot tell a bot from a
  human). If the implementation also adds an optional `isBot` to the
  `PlayerPresence` type, use it as the primary signal and keep the two
  prefixes as the human-visible fallback.

Guards — each independently sufficient; all ship:

- **G-1 Game-start guard.** `startGame` refuses when any presence entry is
  a bot and `allowBots` is false — set `lastErrorCode` (e.g.
  `BOTS_NOT_ALLOWED`) and do not deal. This is the last line of defence:
  even if a bot somehow joined a normal room, the game cannot start with
  it in.
- **G-2 No entry point.** No bot control exists outside a test room (§8.5)
  — a bot can only be added by the host, from the floating test panel, of
  a test room.
- **G-3 Visible label.** Every bot renders as `[BOT] <name>` in the waiting
  room, the scoreboard and the player tiles, plus a BOT badge on its avatar
  tile (small addition to the shared waiting-room tile props, §6.1 —
  bot-only, test rooms only). A human always sees which seats are bots
  before pressing Start.
- **G-4 Host candidacy.** Host is the earliest joiner (`isHost`,
  `use-werewolf-room.ts`) — bots are excluded from host candidacy (host =
  earliest non-bot joiner). If the human host leaves mid-game, migration
  goes to the next human, never to a bot (a bot has no host-state loop and
  would stall the game). If no human remains, the game stalls — acceptable
  for test-only; document it, do not build bot hosting.
- **G-5 Bots die with the host tab.** Bots run in the host tab (§8.7);
  closing it removes every bot (presence `leave`), so no bot can outlive
  the test session or linger in the room.

### 8.7 Where bots run

- **Recommended: the host tab simulates the bot clients locally.** Each bot
  is a `BotClient` instance in the host tab with its own `clientId`
  (`bot_<random>`), its own Supabase channel object on `room-<CODE>` (same
  channel name, presence key = the bot's id), and its own decision loop
  driven by the `STATE_SYNC`s it receives. One tab, 11 bots, zero extra
  browser windows — and every bot still goes through the real presence +
  broadcast path, because each channel object is a real subscriber. The
  host tab already holds the host loop; the bots are additional lightweight
  subscribers in the same tab.
- **One Supabase client per bot (learned 2026-11-28, fixes the invisible-bot
  bug):** each `BotClient` must use its own client
  (`createBotSupabaseClient` in `src/shared/lib/supabase.ts`), NOT the
  shared `getSupabaseClient()` singleton. realtime-js reuses channel
  objects by topic per client, so bots sharing the singleton silently got
  the host's channel object, their presence-key config was ignored, and
  their `track()` never registered — the test panel counted 9 bots while
  the waiting room showed only empty slots. A dedicated client per bot
  gives each bot its own socket, channel and presence key.
- Cost: one channel per bot (12 channels for a 12-player game) + one
  decision timer per bot. No new server, no new Supabase project, no
  background worker.
- **Future, not now: real separate tabs** — open N tabs with `?bot=1`, each
  tab runs one `BotClient` as its own human-like client. Closer to reality
  (separate network, separate clocks — useful for the countdown-skew test),
  but needs N windows and is not required to test the engine or the sync
  path. Do not build it in the first bot pass.
- What bots do NOT get: no bot hosting (G-4), no bot UI (bots have no screen
  — their state is visible only in the host tab's bot log, §8.2.3), no
  persistence (bots exist only for the session).

### 8.8 Assumptions at time of writing (verify at implementation — do not work around in bot code)

- **A-1 Witch reveal (decision D-1, option A).** The Witch-bot heal decision
  needs the private reveal. `WEREWOLF_PRIVATE_REVEAL` is NOT yet in
  `room.ts` or the hook (verified by read 2026-11-28) — Step 3 still has to
  land it. Until it lands, the Witch bot never heals (a blind heal would
  mask the missing reveal) and the heal scenario is marked blocked, not
  faked.
- **A-2 Hook gaps from Step 3.** `phaseActorMissing` and `timeoutForPhase`
  in `use-werewolf-room.ts` have no `NIGHT_WITCH` branch yet, and the local
  Seer result in `submitAction` does not handle Lycan (it returns `VILLAGER`
  for a Lycan; the engine returns `WEREWOLF`). The bot decision table
  assumes Step 3 closes these; a bot test that fails because of one of these
  gaps is a Step 3 bug, not a bot bug.
- **A-3 Sync gaps from Step 5.** The host sends `seq` + `serverTime`
  (`sendStateSyncNow`), but the `STATE_SYNC` handler does not check `seq`
  yet (`lastAppliedSeqRef` is never updated on receipt) and the
  `REQUEST_SYNC` reply still sends the full `toPublicState` without `seq`
  and re-sends `GAME_START` unconditionally (no `hasDeal` check). The
  stale-sync scenario (§8.2.2) is blocked until the client-side `seq` check
  lands.
- **A-4 Engine (Step 3) already landed in `werewolf-rules.ts`** (verified by
  read 2026-11-28): roles, deck table, `NIGHT_WITCH` phase + skip branch,
  potion flags, `nightPoisonTargetId`, Lycan / Minion inspect results,
  Minion parity. The `isBot` field already exists in the types
  (`WerewolfPlayerInput.isBot?`, `WerewolfPlayerState.isBot`) — the bot
  design reuses it; no new engine flag is needed.
- **A-5 The shared waiting room (§Step 6) already landed:**
  `werewolf-waiting-room.tsx` is a thin wrapper over
  `MultiplayerWaitingRoom`. The bot badge is a small addition to that shared
  tile, not a new lobby.

### 8.9 Acceptance (bot system)

- A full game (6, 8 and 12 players) completes with 1 human + bots, no
  errors, no stuck phase; the §8.2 scenarios pass and the bot log (§8.2.3)
  records every action.
- Attempting to start a game with a bot in a normal room (flag off) is
  refused with an error code; no deal is broadcast.
- Bots are visibly labelled in the waiting room and scoreboard; removing a
  bot mid-game follows the normal leave path (10 s grace, then out).
- `git diff` for the bot pass touches only `src/features/werewolf/bots/`,
  the waiting-room controls, and the small hook changes listed in §8.6 —
  `werewolf-rules.ts` is untouched.
- No behaviour change in a normal room: with the flag off, the waiting room,
  the deal and the sync are byte-identical to before (the test panel does
  not exist at all — in a production build the bot code is never loaded).

## Non-goals

- No bots in real games. Bots exist only as a test tool (§8: test-only, default off, test-room flag, `[BOT]` label, game-start guard). No bot in a normal room, ever. (The standing rule was "bots only when the user explicitly asks for testing" — the user asked for test bots on 2026-11-28, so §8 is that exception, scoped to testing.)
- No new game modes, no ONUW / Ultimate expansion roles in phase 1, no
  Cupid / Village Fool / Lone Wolf in phase 1 (phase 2, separate plan).
- No server-side game authority, no second Supabase channel, no change to
  `use-room-realtime.ts` or any other game's sync.
- No `game-stage.tsx` change (the header-compensation follow-up is flagged,
  not done here).
- No lobby for 2-player games (Word Duel / Word Grid keep the scoreboard
  pill + Match VS dialog).
- No visual redesign of the guide beyond the token size (40 → 56 px) and
  the faction tags; no redesign of the board, scoreboard or role dialog.
- No git commit or push (a new explicit ask is needed for each commit).

## Risks

- **Witch private reveal vs the trust model.** The reveal payload is visible
  to anyone inspecting the channel, exactly like the deal seed is today.
  The user must accept this (decision D-1) — the alternative (blind Witch)
  changes the role. Mitigation: document it in the code comment and in
  `docs/games/werewolf.md`; no stronger secrecy is possible without a game
  server (non-goal).
- **Balance.** The new roles shift win rates and there is no automated
  balance test — the §3.4 table is a starting point from S1/S2, not a
  proven mix. Mitigation: playtest a few 8- and 12-player games after
  phase 1 and tune the table; record the tuned table in the doc.
- **Image quality (third attempt).** The user has rejected two token sets
  already. Mitigation: the 1-token approval gate (§Step 2) — never generate
  the full set before the style is approved; the flat-icon fallback (§Options
  considered) exists if generation fails again.
- **Scope creep via phase-2 roles.** Cupid / Lone Wolf need the win-condition
  rework — the biggest engine risk in the whole plan. Mitigation: they are
  explicitly out of phase 1; a separate plan is written after phase 1 is
  played.
- **Supabase delta sync complexity.** P2 needs client merge logic and a gap
  fallback; building it before P1 is measured risks wasted work. Mitigation:
  P2 is gated on the P1 numbers (§5.4).
- **i18n quality.** 3 languages × 8 roles + night order + win rules.
  Mitigation: the user reviews the Vietnamese copy; English / Japanese
  follow the existing key patterns; the Step 4 acceptance requires opening
  the guide in all three languages.
- **Concurrent work.** Other chats edit the same checkout (the
  `werewolf-play-page.tsx` syntax error at line 122 is a live example).
  Mitigation: check `git status` before editing a file; fix the known
  syntax error in Step 0 before baselining; do not touch files another
  session owns.
- **Test bots leaking into a real game.** A bot in a normal room would play with real players who did not agree to play against bots — the exact thing the standing "no bots" rule forbids. Mitigation (defence in depth, §8.6): the `allowBots` flag defaults to off and has no toggle in the normal Create Room flow; the Add-bot control renders only in test rooms; every bot carries the `[BOT]` name prefix + badge; `startGame` refuses to deal when a bot is present and the flag is off (G-1); bots can never become host (G-4) and die with the host tab (G-5). Acceptance (§8.9) requires proving the refusal in a normal room.
