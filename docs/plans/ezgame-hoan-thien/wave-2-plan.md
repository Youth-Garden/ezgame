# Wave 2 Parallel Execution Plan

Updated: 2026-12-30. Owner: lead BA. Base branch: `ezgame-hoan-thien`.
Related docs: `backlog.md`, `inventory.md`, `decisions.md` (D-18, D-28, D-29, D-32, D-33), `billiards/spec.md`, `billiards/local-play-spec.md`.

## 1. Objective

Launch three independent, conflict-free worker tracks in parallel across **BE**, **FE**, and **GAME**. Every track has an exclusive write boundary so branches merge cleanly with zero file collisions against each other and against the in-flight `ez-fe-fnd02` branch.

## 2. File Boundary Matrix (Zero-Conflict Contract)

| Track | Branch (suggested) | Exclusive Write Scope | Must NOT Modify |
|---|---|---|---|
| **BE** (`WAVE2-BE`) | `ez-be-rooms-api` | `src/app/api/rooms/**`, `docs/API.md` | `src/shared/**`, `src/features/**`, `src/messages/**`, `package.json`, `tests/**` |
| **FE** (`WAVE2-FE`) | `ez-fe-word-games` | `src/features/word-duel/**`, `src/features/word-grid/**`, `src/features/vocab-blitz/**`, `docs/games/word-games.md` | `src/app/api/**`, `src/shared/**`, `src/features/bida/**`, `src/features/lobby/**`, `src/messages/**`, `package.json` |
| **GAME** (`WAVE2-GAME`) | `ez-game-bida-wave2` (stacked on `ez-game-bida-04a`) | `src/features/bida/**`, `src/app/play/bida/solo/**`, `tests/sim/bida-game.ts`, `tests/seeds/**`, `docs/games/bida.md` | `src/app/api/**`, `src/shared/**`, `src/features/lobby/**`, `src/features/word-*/**`, `src/features/vocab-blitz/**`, `src/messages/**`, `package.json` |

### Shared-File Integration Rule

- **No Wave 2 worker may edit `src/messages/{en,vi,ja}.json`, `src/shared/**`, `src/features/lobby/**`, `docs/codegraph.md`, or `package.json`.**
- If a track requires new translation keys, use existing keys where possible and list any new key names + en/vi/ja strings in the worker completion report so a single post-wave integration commit merges them cleanly without JSON conflicts.
- `BIDA-05` lobby dialog wiring (`src/features/lobby/components/room-selection-dialog.tsx`, `src/shared/constants/routes.ts`, `src/shared/lib/dialog-route-dispatcher.ts`, `src/shared/components/room-header.tsx`, `src/shared/components/result-dialog.tsx`) is intentionally excluded from `WAVE2-GAME` and will run in a small follow-up commit once `FND-02` and `FND-06` merge.

---

## 3. Track BE: Rooms API Validation, Options, and Tests (`WAVE2-BE` / `PLAT-06`)

### Scope

Harden `src/app/api/rooms/route.ts` with pure, unit-tested validation and room lifecycle management.

### Requirements

1. **Extract pure store and validation modules**:
   - `src/app/api/rooms/room-validation.ts`: pure validators for `POST`, `PUT`, and `GET` payloads/queries.
   - `src/app/api/rooms/room-store.ts`: encapsulated in-memory room registry with injectable clock (`now?: () => number`) for deterministic expiry testing and `clearRooms()` test helper.
   - `src/app/api/rooms/route.ts`: thin Next.js route handlers calling the pure modules.
2. **Strict `POST /api/rooms` validation**:
   - Validate `gameType` strictly against the `GameType` enum from `@/shared/types/room`. Return `400` with structured error code `INVALID_GAME_TYPE` when an unknown string is sent (do not silently coerce invalid values to `CARO`). Allow omitting `gameType` only if documented, or default only on `undefined`.
   - Validate per-game `config` options against the room options matrix in `backlog.md` section 3:
     - `turnTime`: allowed positive finite values (e.g., `15..300` s or `null`/off where permitted).
     - `timeoutDefeat`: boolean, accepted only for `CARO` (strip or reject for games where it has no meaning).
     - `boardSize`: `12 | 15`, accepted only for `CARO`.
     - Werewolf options: preserve existing valid structure without breaking Werewolf room creation.
   - Assign `maxPlayers` per `GameType` (`16` for `WEREWOLF`, `2` for all other games) and `expiresAt` timestamp.
   - Generate a per-room `hostToken` (returned on `POST` creation) to guard privileged state mutations on `PUT`.
3. **Hardened `PUT /api/rooms` validation and capacity**:
   - Require valid `code` (6-char uppercase alphanumeric); return `400` (`MISSING_ROOM_CODE` / `INVALID_ROOM_CODE`) if malformed, `404` (`ROOM_NOT_FOUND` or `ROOM_EXPIRED`) if absent.
   - Validate `status` strictly against `RoomStatus` enum.
   - Validate `playerCount` is an integer in `[0, room.maxPlayers]`; return `409` (`ROOM_FULL`) if an update exceeds `maxPlayers`.
   - Guard `status` and `gameState` mutations: if `hostToken` is present on the room and caller supplies a mismatched token (or lacks authorization when enforcing host-only writes), return `403` (`FORBIDDEN_ROOM_UPDATE`). Keep backward compatibility note in `docs/API.md` for existing clients until FND-05 wires `hostToken`.
4. **Clear `GET /api/rooms?code=...` expiry semantics**:
   - Track recently expired room codes (bounded tombstone set/map) so querying a room that was swept for inactivity or 2-hour TTL returns `410` or `404` with explicit `errorCode: "ROOM_EXPIRED"` vs `"ROOM_NOT_FOUND"`.
   - Return `maxPlayers` and `expiresAt` on active room lookups.
5. **Unit tests (`src/app/api/rooms/route.test.ts`)**:
   - Test `POST` valid creation for each `GameType`, invalid `gameType` rejection, per-game `config` validation (Caro board sizes 12/15 vs invalid 99, turnTime bounds).
   - Test `PUT` status enum validation, capacity overflow (`409`), `releaseImmediate`, missing/unknown room (`400`/`404`), and `hostToken` guard (`403`).
   - Test `GET` active room, unknown room (`ROOM_NOT_FOUND`), empty-room 2-minute sweep, and 2-hour TTL expiry (`ROOM_EXPIRED`) using injected clock.
6. **Documentation**:
   - Update `docs/API.md` (in English, no decorative emojis) to match the exact request/response schemas and error codes.

### Verification

- `bun test src/app/api/rooms/route.test.ts` passes with 0 failures.
- `bunx tsc --noEmit` passes.
- `bun run lint` introduces 0 errors in touched files.

---

## 4. Track FE: Unfinished Word Games (`WAVE2-FE` / `WORD-01`, `WORD-02`, `WORD-03`)

### Scope

Fix defects `D-01`, `D-02`, `D-03`, and `D-04` across `word-duel`, `word-grid`, and `vocab-blitz` within their own feature directories (see `decisions.md` D-18 and D-33).

### Shared Constraint for This Track

- Use the existing `RealtimeEvent` payload fields (`starterWord?: string`, `questions?: unknown[]`) already defined in `src/shared/types/room.ts` without modifying `src/shared/hooks/use-game-room.ts` or `src/shared/types/room.ts`.
- Keep all rules pure functions in `utils/*-rules.ts` with `bun:test` coverage.
- Follow `AGENTS.md`: no `any`, no raw `<button>` (use `<Button>` variants), no inline SVGs (use `<Icons name="..." />`), components under 300 lines.

### Requirements

#### 4.1 WORD-01: Word Duel (`src/features/word-duel/**`) — Fixes `D-01`, `D-04`

1. **Starter word sync (`D-01`)**:
   - When the match starts, HOST generates the starter word deterministically/once, applies it locally so HOST immediately has a target letter on turn 1, and broadcasts it in `GAME_START` (`starterWord`).
   - GUEST waits for/consumes `starterWord` from `GAME_START` (and room sync) rather than inventing a divergent starter word.
   - Ensure the match cannot enter an unplayable state with an empty starter word.
2. **Turn timeout**:
   - Per `backlog.md` section 3, a timeout in Word Duel costs the active player one life (and ends the match if lives reach 0), synced cleanly with the opponent.
3. **Surrender and rematch (`D-04`)**:
   - Handle incoming `PLAYER_SURRENDER` events so both clients transition to finished state with the correct `GameWinner`.
   - Wire `onResetGame` / rematch so both clients reset chain, lives, turn, and receive a fresh starter word from the new starting player.
4. **Tests**:
   - Expand `src/features/word-duel/utils/word-duel-rules.test.ts` to cover starter word initialization, chain validation, life deduction on timeout, elimination win condition, surrender resolution, and reset state.

#### 4.2 WORD-02: Vocab Blitz (`src/features/vocab-blitz/**`) — Fixes `D-02`, `D-04`

1. **Shared questions (`D-02`)**:
   - HOST generates the match question set once and sends it in `GAME_START` (`questions`). Both HOST and GUEST play the exact same ordered question list.
2. **Per-question timer and timeout**:
   - Restart the timer on every question advance.
   - When a question times out, record a missed/unanswered result for that question and advance to the next question automatically.
3. **Joint winner resolution (`D-02`)**:
   - Extract pure match-resolution logic into `src/features/vocab-blitz/utils/vocab-blitz-rules.ts`.
   - Neither client declares a final winner when only one player finishes; wait until both players have submitted/finished all questions (or one surrenders), then resolve winner by score (tie-break by total time or draw).
4. **Surrender and rematch (`D-04`)**:
   - Handle incoming `PLAYER_SURRENDER` and wire `onResetGame` / rematch with a fresh shared question set.
5. **Tests**:
   - Add `src/features/vocab-blitz/utils/vocab-blitz-rules.test.ts` covering shared question matching, per-question timeout scoring, waiting-for-opponent state, joint winner/draw resolution, surrender, and rematch reset.

#### 4.3 WORD-03: Word Grid (`src/features/word-grid/**`) — Fixes `D-03`, `D-04`

1. **End condition (`D-03`, `decisions.md` D-18)**:
   - Implement pure end-condition evaluation in `src/features/word-grid/utils/word-grid-rules.ts`:
     - Match ends when: (a) all tiles are claimed, (b) both players pass in succession, or (c) each player has completed 10 turns (20 total turns).
     - Winner: player with more claimed tiles; tie-breaker: higher score/points; otherwise `GameWinner.DRAW`.
   - Call `setWinner` (and sync result) when any end condition is met.
2. **Guaranteed playable grid**:
   - Ensure grid generation validates that at least one valid dictionary word path exists on the board before returning the grid (retry with bounded attempts or fallback seed).
3. **Turn timeout, surrender, and rematch (`D-04`)**:
   - Per `backlog.md` section 3, a timeout passes the turn (counting as a pass toward the consecutive-pass end condition).
   - Handle incoming `PLAYER_SURRENDER` and wire `onResetGame` / rematch with a fresh guaranteed-playable grid.
4. **Tests**:
   - Expand `src/features/word-grid/utils/word-grid-rules.test.ts` to cover all three end conditions (all tiles claimed, consecutive passes, 10 turns each), tile/point tie-breaking and draw, guaranteed playable grid validation, timeout pass, and surrender.

#### 4.4 Documentation

- Update `docs/games/word-games.md` (in English, no decorative emojis) to document the finalized Word Duel, Vocab Blitz, and Word Grid rules, end conditions, and timeout behaviours.

### Verification

- `bun test src/features/word-duel src/features/word-grid src/features/vocab-blitz` passes with 0 failures.
- `bunx tsc --noEmit` passes.
- `bun run lint` introduces 0 errors in touched files.

---

## 5. Track GAME: Billiards Next Wave (`WAVE2-GAME` / `BIDA-03`, `BIDA-06`, `BIDA-05` Core)

### Prerequisite / Branch Base

Branch `ez-game-bida-wave2` should be created from `ez-game-bida-04a` (after `BIDA-04a` passes its final build/typecheck), so it builds directly on the `BIDA-04a` match driver (`use-bida-match.ts`, `match-driver.ts`, `match-machine.ts`).

### Sub-Deliverables (in recommended commit order)

#### 5.1 Spin, Controls Polish, and Q-12 Landscape Fit (`BIDA-03`)

- **Aim & controls (AC-36 to AC-45, AC-68)**:
  - Fine aim step: change from `0.25` degree to `0.1` degree (`Shift + Arrow` / fine-adjust controls).
  - Block `Space` shot charging while the spin dialog or any modal/dialog is open (AC-40, AC-47).
  - Allow dragging/repositioning the cue ball repeatedly while in ball-in-hand (AC-15).
  - Cancel any active shot charge cleanly on window resize, orientation change, blur, pointer cancel, or second touch (AC-45, AC-52).
  - Ensure spin selection stays clamped inside the legal tip disc, displays beside the power bar, and resets to centre after every shot (AC-42).
  - Enforce 44 px minimum touch targets on billiards action buttons (AC-68).
  - Split `src/features/bida/components/bida-table-2d.tsx` below 300 lines.
- **Fix Q-12 (Major, AC-66, AC-67)**:
  - Fit the entire billiards table and power bar within a landscape phone viewport (`844x390`) without requiring vertical scrolling between aiming and shooting (reduce top offset/header Chrome gap in `bida-play-page.tsx` / `bida-table-2d.tsx` / `bida-power-bar.tsx`).

#### 5.2 AI Opponent / Deterministic 3-Level Bot (`BIDA-06`)

Follow `billiards/local-play-spec.md` section 8 exactly:
- Move `createRandom` to `src/features/bida/utils/seeded-random.ts` (shared by bot and tests).
- Create `src/features/bida/bot/` (pure TypeScript, zero React/Supabase imports):
  - `bot-levels.ts` (Easy, Medium, Hard config table; fixed simulation counts per D-29)
  - `shot-candidates.ts` (legal target + pocket geometry candidates, cut angle & obstruction filters)
  - `shot-value.ts` (post-shot state evaluation using `simulateShot` + rules)
  - `bot-placement.ts` (break and ball-in-hand placement validated by `findPlacementProblem`)
  - `bot-search.ts` (`decideBotAction` and incremental `createBotSearch` yielding per simulated shot)
  - `bot-worker.ts` and `bot-runner.ts` (Web Worker execution with main-thread chunked fallback and 5 s timeout safety per AC-57, AC-91)
- Create `src/features/bida/hooks/use-bida-bot.ts` to connect the bot runner to the match driver with visible think/aim animation (respecting reduced motion, AC-92).
- Add unit tests in `src/features/bida/bot/*.test.ts` (determinism AC-54, legal decisions AC-58, Easy target legality AC-59, worker fallback AC-91) and bot-vs-bot adapter `tests/sim/bida-game.ts` (3 smoke matches per level in `bun test`; record measured single-shot time and win rates for AC-55/AC-56).

#### 5.3 Local 2P (Same-Device) and Solo Play Core (`BIDA-05` Core)

Build the self-contained local play module inside `src/features/bida/` and `src/app/play/bida/solo/page.tsx` without touching `src/features/lobby/**` or `src/shared/**`:
- `src/features/bida/types/local-match.ts`: `BotLevel`, `BreakerChoice`, local settings, and saved match schema.
- `src/features/bida/utils/local/local-settings.ts` and `saved-match.ts` (+ unit tests): pure URL param parsing, defaults, `bida_local_match` and `bida_local_settings` validation/serialization (D-28, AC-49, AC-51, AC-88).
- `src/features/bida/hooks/use-local-match.ts` and `use-saved-match.ts`: connects `use-bida-match` (BIDA-04a driver) + `use-bida-bot` (for bot mode) + pause rules (table 6.3, AC-87) + two-tab `ownerId` lock (AC-89).
- `src/features/bida/components/local/`: turn announcement banner (1.5 s non-blocking for same-device, AC-50), player names dialog (1-24 chars trimmed, AC-50), two-tab lock overlay (`Continue here`, AC-89).
- `src/features/bida/components/bida-scoreboard.tsx`: support optional props-driven names/bot badge while keeping online scoreboard props backward-compatible.
- `src/features/bida/pages/bida-local-play-page.tsx` and `src/app/play/bida/solo/page.tsx`: thin route wrapper exporting `BidaLocalPlayPage`, supporting `/play/bida/solo?mode=bot|same-device&level=medium&breaker=first&clock=45&call=on` directly (AC-48 to AC-52, AC-90).
- Update `docs/games/bida.md` (in English, no decorative emojis).

### Verification

- `bun test src/features/bida` passes with 0 failures (including bot determinism, legal decisions, local settings/save-resume, and cue input tests).
- `bunx tsc --noEmit` passes.
- `bun run lint` introduces 0 errors in touched files.

---

## 6. Post-Wave Integration Steps (After Wave 2 Branches Pass QA)

1. Merge `ez-fe-fnd02` and `FND-06` into `ezgame-hoan-thien`.
2. Merge `WAVE2-BE`, `WAVE2-FE`, and `WAVE2-GAME` (zero file conflicts guaranteed by Section 2).
3. Run one small integration commit to:
   - Add any new i18n keys reported by Wave 2 workers into `src/messages/{en,vi,ja}.json`.
   - Wire `BIDA-05` lobby mode-choice dialog (`src/features/lobby/components/room-selection-dialog.tsx`, `src/shared/constants/routes.ts`, `src/shared/lib/dialog-route-dispatcher.ts`).
   - Update `docs/codegraph.md`.
