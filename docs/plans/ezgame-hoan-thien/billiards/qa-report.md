# QA Report: BIDA-00

Commit `2a7f762` on `Kaitou/ez-game-bida`, checked on 2026-12-25 by lead QA in a separate worktree. Old behaviour was taken from `98d959e`. Both were production builds connected to `tests/support/fake-realtime-server.mjs`. **Not verified against the real service.**

**Verdict: pass.** The defects B-01 to B-06 are gone. Two new defects were found; neither belongs to the scope of BIDA-00.

## 1. Commands

| Check | `98d959e` | `2a7f762` |
| --- | --- | --- |
| `bun install --frozen-lockfile` | exit 0 | exit 0 |
| `bun test` | 175 pass, 0 fail | 262 pass, 0 fail, 24 files |
| `bunx tsc --noEmit` | exit 0 | exit 0 |
| `bun run lint` | exit 1, 60 errors | exit 1, 58 errors, 6 of them in billiards (8 before) |
| `bun run build` | exit 0 | exit 0 |
| QA's own tests, `tests/billiards/bida-00-acceptance.test.ts` | not applicable, new functions | 37 pass, 0 fail |

QA's tests are in commit `e63fea3` on `Kaitou/ez-qa-bida00`. They were written from the spec, not from the developer's tests.

## 2. The old defects

| Defect | Cases | On `98d959e` | On `2a7f762` |
| --- | --- | --- | --- |
| B-01 last ball called a foul | BT-017 to 020 | Rules: wrong in 28 of 28 cases (14 balls, both seats) | Pass: 28 of 28; also played in the browser, ball 3 down, same player continues, no foul |
| B-02 aim beside the pointer | BT-040, AC-36 | 0.7 to 8.8 degrees off at 1366x768, up to 9.0 at 844x390 | Pass: at most 0.09 degrees |
| B-03 vertical table | AC-36, AC-67 | 34 to 151 degrees off, one of four shots did not fire | Pass: at most 0.11 degrees at 1366x768, 0.15 at 390x844 |
| B-04 touch | AC-37, AC-38 | A finger drag on the table fires a shot; no power bar | Pass at 844x390 and 390x844: a drag fires nothing, pulling the bar back to zero cancels, 40 on the bar shoots with 40 |
| B-05, B-06 refresh rate | AC-24 | REFRESH_OLD | REFRESH_NEW |

How it was measured: a scripted opponent sets exact tables and records the shots the page sends. Aim is the difference between the sent angle and the angle to the clicked point, for four targets per size.

## 3. Two clients

| Step | `98d959e` | `2a7f762` |
| --- | --- | --- |
| Only HOST may break | pass | pass |
| Nobody can shoot while the balls roll | pass | pass |
| The turn passes on both pages | pass | pass |
| GUEST reloads during the match | pass | pass |
| GUEST surrenders, nobody can shoot | **fail**: GUEST can still shoot | pass |
| HOST accepts the rematch, GUEST breaks on both pages | **not reached**: HOST gets no rematch request | pass |
| HOST surrenders, GUEST accepts, HOST breaks | not reached | pass |

## 4. Defects

### Q-12 Billiards does not fit a phone on its side: major

- Steps: play at 844x390. Expected: the whole table and the power bar are visible.
- Actual: the table starts 170 px from the top of a 390 px screen, so its lower part and most of the power bar are below the screen. The player has to scroll between aiming and shooting.
- Already planned in BIDA-04a; listed so that it is checked there. Role: GAME, UI.

### Q-13 A hidden page stops the match for both players: minor

- Steps: two pages in one browser window. HOST shoots, then HOST's tab is hidden before the balls stop.
- Expected: the turn passes within the time of the shot.
- Actual: neither player could shoot during the 9 s that were measured. The shot is simulated only while the page is visible, and the result is sent when it ends.
- Seen in the first test run, before the test kept both tabs animated. How it recovers was not tested. The same happens on `98d959e` by design of the code.
- Role: BA to decide the expected behaviour, then GAME.

## 5. Not run

| Case | Reason |
| --- | --- |
| Real Supabase service | No configuration in this copy |
| Real phone, safe areas, two fingers | No device; touch was sent through the browser's own touch input |
| Sounds | Cannot be heard by the test |
| Criteria beyond BIDA-00 | Belong to BIDA-01 and later: ball in hand after a timeout, four-ball break, head string, frozen balls, exact placement limits, 0.1 degree fine aim |
| Reload during a rolling shot, both players offline, late or repeated messages | Planned for BIDA-05 |

## 6. Repeat it

```bash
bun tests/support/fake-realtime-server.mjs 3111
bun tests/support/scripted-opponent.mjs http://127.0.0.1:3111 3112
bun tests/e2e/run-billiards.mjs desktop --base=http://127.0.0.1:3113
```

Groups: `desktop`, `phone`, `pair`, `refresh`. Three failures of the first runs were faults of the test scripts and were corrected before these results: a stale table size in an unfocused tab, a hidden tab without animation frames, and a fake display clock that depended on the speed of the machine.
