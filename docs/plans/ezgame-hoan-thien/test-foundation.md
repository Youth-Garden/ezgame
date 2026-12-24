# Test Foundation

Written on 2026-12-24 by lead QA on baseline `98d959e`. Everything here uses `bun:test`, Aside and packages already in the repo. No dependency was added.

## 1. Self-play runner

`tests/sim/self-play.ts` plays seeded matches of any game whose rules are pure functions. A game supplies one adapter:

| Member                              | Purpose                                                |
| ----------------------------------- | ------------------------------------------------------ |
| `createState(rng)`                  | First state; random setup must use the given generator |
| `legalActions(state)`               | Every action allowed now                               |
| `chooseAction(state, actions, rng)` | The player: random today, a bot later                  |
| `apply(state, action)`              | Next state, without changing the old one               |
| `result(state)`                     | Label when the match is over, otherwise null           |
| `check(before, action, after)`      | Throws when a rule is broken; optional                 |
| `maxTurns`                          | A match that reaches it is a failure, not a draw       |

What it reports: result counts, longest match, and each failure with its seed and complete action list. A failure is any exception, a state with no legal action and no result, or too many turns.

Failing matches are written to `tests/seeds/<game>-<seed>.json`. The suite replays saved seeds on every run, so a fixed defect stays covered.

### Proof on Caro

`tests/sim/caro-game.ts` runs the product function `checkWin` and compares every position with a separate scan of the whole board. The suite plays 300 matches at 15x15 and 500 at 6x6, where draws are common. It also proves that the runner detects a match that never ends, a stuck match, and a wrong winner.

Limit: turn order and move legality for Caro live inside the `useCaroGame` hook. The adapter restates them, so self-play covers `checkWin` only. A pure `applyMove` would let the same runner cover the real transition.

### For the owner of FND-01

- Add one adapter per game and keep the runner unchanged. Chess, Xiangqi and Animal Chess already have rule modules.
- Billiards: `Action` is a shot, a placement or a choice; `apply` runs the engine to rest; `check` holds the property tests from the billiards test plan.
- Give a bot its own generator derived from the match seed, so that changing how a bot thinks does not change the setup.
- Split long series by `firstSeed`; ranges are independent and can run side by side.
- Type-checking test files needs Bun types (`@types/bun`, development only). `package.json` belongs to GAME in this round, so it was not changed here.

## 2. Responsive check

`tests/e2e/run-responsive.mjs` starts an Aside run for one page group and prints a table. Measured results are in `qa-baseline.md`.

```bash
bun tests/e2e/run-responsive.mjs site --base=http://localhost:3110 --out=result.json
```

Groups: `site`, `dialogs`, `board`, `board2`, `words`. They are separate because Aside stops a script after 120 seconds. Run them one after another: parallel Aside tabs slow each other down until they reach that limit.

Each page is loaded once, resized through seven sizes, and measured at each size. It is then loaded again at the last size, and the two results are compared, so a layout that is only right after a reload is found. It measures:

- horizontal overflow of the document;
- the board and the scoreboard: size, pixels that no scrolling can reveal, and pixels below the screen;
- controls smaller than 44x44 px, and the smallest board cell;
- whether the page and board content stayed the same through every resize.

It also collects console errors and warnings, failed requests and HTTP errors. Aside gives no access to uncaught exceptions: a deliberate `throw` in a test page appeared in none of its logs. An empty message list therefore does not prove that a page has no errors.

Limits: the board is found by `data-game-type` and the scoreboard as the element before it. The browser is a resized desktop window, so safe areas, a moving browser bar and a real touch screen are not covered. Whether a match survives rotation needs a running match, which needs two clients.

Screenshots: Aside recolours light pages into dark ones, so black chess pieces look white. Before judging colours, add `<meta name="darkreader-lock">` to the page and wait until no `style.darkreader` is left.

## 3. Two clients without Supabase

### Recommendation

Use a small local server that speaks the Supabase Realtime protocol. The application runs unchanged with its real client library; only the address differs:

```bash
bun tests/support/fake-realtime-server.mjs 3111
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3111 NEXT_PUBLIC_SUPABASE_ANON_KEY=local-test-key bun run dev -p 3110
```

A proof is in `tests/support/`. Its test connects real `@supabase/supabase-js` clients in Bun, with the channel settings used by `useRoomRealtime`, and passes. Two real pages have not been connected through it yet.

| Option                                         | Good                                                                                                                                                                     | Weak                                                     |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------- |
| **Local realtime server (recommended for QA)** | No product change; covers the real client library, presence, role assignment and reconnects; can later delay, drop or repeat messages; works across browsers and devices | Imitates a protocol, which may change with the library   |
| BroadcastChannel transport (FND-02)            | Useful to players without configuration; nothing to start                                                                                                                | Product code; skips the client library; one browser only |
| Mocked hook in unit tests                      | Fast                                                                                                                                                                     | Does not test two real pages                             |

The two are complementary: FND-02 is a feature and needs its own tests, while the local server lets QA test the online path.

Every result from either one is reported as "not verified against the real service".

### Planned two-client cases, for each two-player game

1. Join: roles are opposite, both see the opponent, and the match starts on both sides.
2. Moves alternate and both boards match after every move.
3. Reload each side during a match: board, turn and clock return.
4. Timeout, surrender and rematch show the same result and the same first player on both sides.
5. A third client joins.
6. A client closes; a client is offline for 3 s, then for 10 s.
7. Repeated, late and reordered messages.
8. Rotation during a match.

In Aside, use one tab per player. `client_id` is in `sessionStorage`, so two tabs opened separately are two players.
