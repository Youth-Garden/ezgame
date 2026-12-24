# Billiards (8-Ball)

## Goal

A complete 8-ball game that feels right with mouse and touch, playable alone against a bot, by two people on one device, and online with results decided by the server.

## Scope / Out of scope

In scope: rules, physics corrections, aiming, bot, solo and shared-device modes, online play, sound, responsive, performance.

Out of scope: 9-ball, snooker, carom, jump and masse shots, cue shop, currency, ranked matchmaking, tournaments, 3D.

## Users and permissions

| User | Can do |
|---|---|
| Solo player | Control their own seat; the bot controls the other |
| Shared-device players | Each controls the table on their own turn |
| Online player | Act only for their own seat and turn, checked by the server |
| Online spectator | Watch only |

No account is required.

## Current state

Files in `src/features/bida/`: rules in `utils/bida-rules.ts`, physics in `utils/bida-engine.ts`, aim in `utils/bida-aim.ts`, drawing in `utils/bida-2d-render.ts`, input in `hooks/use-bida-cue-interaction.ts`, match in `hooks/use-bida-game.ts`, sync in `hooks/use-bida-realtime-sync.ts`. Known defects: `inventory.md`, B-01 to B-14.

The engine is kept. Lengths are table units: table 840x440, ball radius 13.5, view 940x540. "Head string" is the vertical line at x = 210; the area behind it is x <= 210. The foot spot is (571.2, 220).

Match phases: `BREAK`, `BALL_IN_HAND`, `AIMING`, `ROLLING`, `CHOOSING_GROUP`, `BREAK_DECISION`, `GAME_OVER`. The rules are one pure function: state plus action gives a new state or a typed rejection.

## Requirements

### Rules: break

- AC-01: When a match starts, then 15 balls are racked with the 8-ball in the centre and one solid and one stripe in the rear corners. The breaker may place the cue ball anywhere behind the head string.
- AC-02: When a break pockets an object ball or drives at least four object balls to a cushion, then the break is legal. The breaker continues only if an object ball was pocketed without a foul.
- AC-03: When a break has no foul but is not legal, then the opponent chooses to play the table as it is or to re-rack and break. A break that hits the rack but sends no ball to a cushion belongs here; it is not a foul.
- AC-04: When a break touches no ball or pockets the cue ball, then it is a foul. Pocketed object balls stay down and the opponent has ball in hand behind the head string.
- AC-05: When the 8-ball is pocketed on the break, then it is respotted and nobody loses. Without a foul the breaker continues; with a foul AC-04 applies.
- AC-06: When the break ends, then the table is open whatever was pocketed.

### Rules: groups and turns

- AC-07: When a player legally pockets balls of one group on an open table after the break, then that group is theirs and the other goes to the opponent.
- AC-08: When balls of both groups are legally pocketed on an open table, then the shooter chooses a group before the next shot. The bot chooses automatically.
- AC-09: When the table is open, then any object ball except the 8-ball may be hit first.
- AC-10: When a player legally pockets at least one ball of their group, then they continue. Pocketing only opponent balls ends the turn, and those balls stay down.
- AC-11: When a player legally pockets the last ball of their group, then there is no foul and they continue on the 8-ball. Legal targets are judged from the table **before** the shot.

### Rules: fouls and ball in hand

- AC-12: When any of these happens, then it is a foul with its own code: cue ball pocketed; no ball hit; wrong ball hit first; no ball pocketed and no ball reaches a cushion after contact; first contact behind the head string (AC-16); shot clock expired. An illegal cue-ball position is never a foul: it is rejected before the shot (AC-15).
- AC-13: When an object ball was touching a cushion before the shot, then being pushed into that cushion does not satisfy the cushion requirement. It must leave and return, or another ball must reach a cushion.
- AC-14: When a foul happens after the break, then the opponent has ball in hand anywhere. A shot-clock foul before the break shot passes the break to the opponent. A clock that expires while the cue ball is restricted to behind the head string also gives ball in hand anywhere.
- AC-15: When a player has ball in hand, then they can move the cue ball repeatedly until they shoot. Overlapping, out-of-table and, when restricted, beyond-head-string positions are rejected visibly and the last legal position is kept. Touching a ball or cushion without overlap is allowed. A shot from an illegal position is rejected in every mode: state, turn and clock stay as they were.
- AC-16: When ball in hand is restricted to behind the head string, then the first object ball hit must be beyond it, unless the cue ball crosses the line first. Otherwise it is a foul.
- AC-17: When a ball is respotted on an occupied spot, then it goes to the nearest free position on the long axis toward the foot cushion, or toward the head if none is free. It never overlaps another ball.
- AC-18: When several fouls happen in one shot, then one penalty applies and the message shows the first in this order: cue ball pocketed, no contact, wrong ball, first contact behind the head string, no cushion.

### Rules: 8-ball and result

- AC-19: When a player whose group was cleared before the shot legally pockets the 8-ball in the called pocket, then they win.
- AC-20: When the 8-ball is pocketed early, in the wrong pocket, on the same shot as the player's last group ball, or together with a foul, then the shooter loses. The break is the only exception. If a ball counts as early, that reason is shown even when the shot was also a foul. Otherwise a foul is shown before a wrong pocket.
- AC-21: When a player is on the 8-ball, then they must choose a pocket before shooting. "Call the 8-ball pocket" is on by default and can be turned off before the match. A pocket sent when no call is needed is ignored.
- AC-22: When 20 consecutive turns, counted over both players, pass without a pocketed object ball, then the rack is replayed with the same breaker. If this happens again after three replays, the match is a draw. A turn is one visit to the table, however many shots it has; a visit ended by the clock counts. An object ball that stays down resets the count, even on a foul. A re-rack or replay also resets it. A replay takes priority over the choice in AC-03: if the 20th dry turn is also a weak break, the rack is replayed and no choice is offered.
- AC-23: When a match ends or a player surrenders, then the phase is `GAME_OVER`, further actions are rejected, and one result appears with the reason. In a rematch the other player breaks, and all clients agree. "The other player" means the one who did not break the last rack; after a re-rack or a passed break, the player who actually broke it counts. If both players ask for a rematch, that is an agreement.

### Physics

- AC-24: When the same initial state and shot are run at display rates of 30, 60, 120 and 144 Hz, then all final positions are identical. Rendering never changes the simulation.
- AC-25: When two moving balls collide without a cushion in that substep, then total linear momentum changes by less than 0.1%.
- AC-26: When no shot is being applied, then total kinetic energy including spin never increases between substeps beyond a relative rounding error of 1e-6.
- AC-27: When 10,000 seeded shots at 1 to 100% power are run, then no ball passes through a ball or cushion, leaves the table without being pocketed, overlaps another at rest by more than 0.1 unit, or becomes an invalid number.
- AC-28: When any shot is played, then all balls stop within 20 seconds of simulated time. Reaching that limit fails the test; it is never used to settle a match.
- AC-29: When a centre hit starts at 300 units/s, then the ball stops after 290.7 units within 2%. Rolling starts at 5/7 of the initial speed within 1%.
- AC-30: When a stunned cue ball hits a resting ball head-on at speed v, then the target leaves at 0.975v and the cue ball at 0.025v, within 1%.
- AC-31: When a ball without side spin hits a cushion at a right angle, then it returns at 0.80 of its speed within 1%.
- AC-32: When a stunned cue ball makes a 30-degree cut, then the target leaves within 4 degrees of the line of centres and the cue ball within 6 degrees of the tangent line.
- AC-33: When follow, stun and draw are played on the same straight shot, then the cue ball finishes ahead of, near and behind the contact point. Left and right spin change the cushion rebound in opposite directions.
- AC-34: When a ball reaches a pocket, then it meets rounded or angled jaws rather than an abrupt cushion end. A slow accurate ball drops, and an off-line fast ball can rattle out.
- AC-35: When a shot ends, then the engine reports first contact, cushion contacts per ball, pocketed balls in order with their pockets, and impact speeds. Rules use only this report and the state before the shot.

If tuning changes a constant, then AC-29 to AC-31 are recalculated from the formula in the same commit. They are not adjusted to match output.

Derivations: sliding distance is `(v0^2 - (5/7 v0)^2) / (2 * 450)` = 49.0; rolling distance is `(5/7 v0)^2 / (2 * 95)` = 241.7. Head-on speeds are `(1 +/- 0.95) / 2`.

### Aiming and input

- AC-36: When a pointer is over a table point, then drawing and input use the same transform. Mapping there and back differs by less than 0.5 unit in both orientations and at every matrix size.
- AC-37: When the player drags on the table by touch, then the aim turns and no shot is fired. A tap aims at that point.
- AC-38: When the player uses the power control, then power is a proportion of the control's length, not of screen pixels. Release shoots; returning to zero cancels.
- AC-39: When a mouse is used, then the player can aim by moving, set power by pulling back or with the power control, and cancel with Escape or right click. The aim is fixed while pulling. Only movement backward along the aim adds power, measured in table units; sideways movement adds none, moving forward again reduces it, and releasing at zero cancels.
- AC-40: When a keyboard is used, then arrow keys adjust the aim (Shift for fine steps), Space charges and releases, and focus is visible. Space works while the clock runs.
- AC-41: When mouse and touch produce the same angle, power and spin, then the simulation result is identical.
- AC-42: When the player selects a cue-ball point, then the choice stays inside the allowed disc, is shown beside the power control, and returns to centre after the shot.
- AC-43: When aiming, then the table shows the cue path, ghost ball, target direction and cue-ball direction after contact. An illegal first target has a shape cue as well as a colour.
- AC-44: When the target is a straight shot without a cushion, then the predicted and simulated target directions differ by at most 2 degrees.
- AC-45: When a pointer is cancelled, the window loses focus, a second finger touches, or a dialog opens during charging, then the shot is cancelled.

### Match flow

- AC-46: When the browser tab is hidden during a shot and returns, then the shot completes with the same result and without a burst of repeated sounds.
- AC-47: When balls are rolling, a dialog is open, or the match is over, then shooting is impossible. Double release fires one shot.
- AC-48: When a player opens billiards, then they can choose solo, shared device or online. Solo and shared device work without network configuration.
- AC-49: When starting solo, then the player picks bot level, who breaks, shot clock (off, 30, 45, 60, 90 s; default 45) and the 8-ball call rule. The last choices are remembered.
- AC-50: When two people share a device, then the active player's name and group are clear, control passes automatically, and names can be edited. A name has 1 to 24 characters after trimming; an empty name becomes the translated "Player 1" or "Player 2".
- AC-51: When the page is reloaded during a solo or shared-device match, then the match resumes from the last settled state. A shot in progress is replayed from its start.
- AC-52: When the device rotates or the window resizes, then balls, turn, clock, aim and spin are unchanged. A charge in progress is cancelled and no shot is fired; the player charges again.

### Bot

- AC-53: When the bot plays, then it uses the same rules, engine and actions as a player, and never changes the state directly.
- AC-54: When level, seed and state are the same, then the bot chooses the same shot.
- AC-55: When 200 seeded matches are played per pairing with alternating breaks, then Medium beats Easy in at least 65%, Hard beats Medium in at least 65%, and Hard beats Easy in at least 85%. Draws count as not won.
- AC-56: When 200 seeded matches are played at each level against itself, then none crashes, stalls or breaks a rule, and at least 98% end with a winner. A failing seed is saved and can be replayed.
- AC-57: When the bot thinks, then it decides within 1.5 s under 4x CPU slowdown, no main-thread task exceeds 50 ms, and leaving the match stops it.
- AC-58: When the bot has a decision to make (ball in hand, group, pocket call, break option), then it always makes a legal one.
- AC-59: When Easy plays, then it makes visible human-like errors in angle and power. It does not deliberately foul.

### Interface and sound

- AC-60: When it is a player's turn, then turn, group, balls left, clock, foul and legal target are understandable without the rules page.
- AC-61: When a foul or result occurs, then the message uses its code and appears in the active language: en, vi or ja. The same applies to every match end reason, to a refused cue-ball position and to a missing pocket call. Other refusals are not shown; the client returns to the valid state.
- AC-62: When balls, cushions, pockets or the cue make contact, then the matching licensed sound plays. Volume follows impact speed, and simultaneous sounds are limited so a break does not distort.
- AC-63: When sound is off, then nothing plays and the choice survives a reload.
- AC-64: When reduced motion is requested, then decorative animation stops while ball movement remains.
- AC-65: When solids and stripes are shown at the smallest size, then they can be told apart without colour. Both themes keep text contrast of at least 4.5:1.

### Responsive

- AC-66: When opened at any matrix size, then the whole table, turn, clock, spin and power controls fit without horizontal overflow, and playing needs no scrolling.
- AC-67: When a phone is in landscape, then the horizontal table is used with controls beside it; this is the preferred phone layout. When it is upright, then the table rotates to vertical and stays fully playable, with a dismissible hint that landscape gives a larger table. Rotation is never forced, and a manual choice overrides the default.
- AC-68: When played by touch, then controls are at least 44x44 px, stay out of safe areas and do not trigger page scroll, zoom or text selection.
- AC-69: When the browser bar expands or collapses, then no control is hidden and the aim does not change.

### Performance

- AC-70: When a full-power break runs at 390x844 with 4x CPU slowdown, then average FPS is at least 55 and the 95th percentile frame is at most 20 ms. Record device, browser, power state and refresh rate.
- AC-71: When a rack is played on a real mid-range phone, then the same limits apply. If no phone is available, the result is reported as not run.
- AC-72: When the player is only aiming, then the clock does not re-render the table each frame, and an unchanged table is not redrawn.
- AC-73: When ten matches are played in a row, then timers, listeners and memory return to a stable level.

### Online

Details: `api-contract.md`.

- AC-74: When an online shot is accepted, then the server simulates it and its state is the result. Clients cannot send positions, fouls, groups or winners.
- AC-75: When the wrong seat, an old version, or invalid data is sent, then the server rejects it and the state is unchanged.
- AC-76: When the same shot is sent twice with one action ID, then it is applied once and both responses match.
- AC-77: When a client's own animation differs from the server result, then it settles on the server state without an error.
- AC-78: When a player reloads or reconnects, then seat, phase, ball in hand, groups, clock and result are restored.
- AC-79: When a third person opens a full match, then they can only watch.
- AC-80: When the shot clock expires, then the server applies one foul, even if the active client is closed.
- AC-81: When a player is absent for 60 s after the match has started, then the opponent may claim the win. Returning earlier cancels it. The caller checks the 60 s; the rules machine does not.
- AC-82: When realtime messages are unavailable, then polling keeps the match playable and the page shows that the connection is limited.

### Added criteria

- AC-83: When a player needs a small correction, then a fine-adjust control beside the table changes the aim by at most 0.1 degree per step, works by touch, mouse and keyboard, and never fires a shot.
- AC-84: When a player selects billiards in the lobby, then the first choice is "Play the bot", "Same device" or "Online". The first two open the setup in AC-49 and go straight to the table without a room code. Online keeps the current create and join tabs. Back returns to the mode choice, and each mode has a link that can be opened directly.
- AC-85: When the clock expires in `CHOOSING_GROUP`, then the shooter gets the group of the first ball pocketed in that shot and continues. When it expires in `BREAK_DECISION`, then the table is played as it is. Neither is a foul, and the clock restarts.
- AC-86: When a shot cannot be settled (the balls do not stop in time or the report is refused), then it is simulated once more. If that fails too, the match returns to the state before the shot, the player is told and can shoot again, and the input is logged. A match never stays in `ROLLING`.
- AC-87: When the tab is hidden, or the menu, rules, names or surrender dialog is open in a local match, then the shot clock and the bot pause and continue afterwards. The spin dialog and pocket choice do not pause. Online matches never pause.
- AC-88: When an unfinished local match exists, then starting another one asks before discarding it, and opening a different mode asks which to play. A finished match is not offered again. Damaged data is discarded with a notice. Leaving needs no confirmation unless the match cannot be saved.
- AC-89: When the same local match is open in two tabs, then only one can play. The other is locked and can take over without losing a shot.
- AC-90: When a local match ends, then one press starts a rematch and the other player breaks. In same-device mode the result names the winner instead of showing victory or defeat.
- AC-91: When the bot's search fails or gives no answer in 5 s, then the bot still plays a legal action and the match continues.
- AC-92: When the bot shoots, then the player sees the cue aim and pull back first. Table input is off during the bot's turn; the menu still works.

## Entry flow from the lobby

Details: `local-play-spec.md`.

1. Game card opens the existing game dialog, now starting with the mode choice.
2. Bot or same device: setup (level or names, breaker, clock, 8-ball call), then `/play/bida/solo` with the mode and settings in the query.
3. Online: existing create and join tabs, then `/play/bida/<CODE>`.
4. An unfinished local match shows "Resume" above the mode choice.

Games without a finished local mode show only Online, using the same dialog.

## Defect coverage

| Defect | Criteria | Defect | Criteria |
|---|---|---|---|
| B-01 | AC-11 | B-08 | AC-15, AC-17 |
| B-02 | AC-36 | B-09 | AC-23, AC-47 |
| B-03 | AC-36, AC-67 | B-10 | AC-23 |
| B-04 | AC-37, AC-38, AC-83 | B-11 | AC-14, AC-78 |
| B-05 | AC-24 | B-12 | AC-13 |
| B-06 | AC-24, AC-28 | B-13 | AC-61 |
| B-07 | AC-02 to AC-04, AC-16 | B-14 | AC-62 |

## Interface states

| State | Behaviour |
|---|---|
| Loading | Table-shaped placeholder of the final size |
| Waiting for opponent | Invite link, plus a way to play the bot instead |
| Bot thinking | Turn indicator on the bot; table input off, menu still works |
| Connection lost | Table stays visible and locked; retry status shown |
| Match not found or expired | Explanation and a button to create a new match |
| Storage unavailable | Match works; a note says it cannot be resumed |
| Not allowed | Spectator label, no controls |

## Effect on existing features

- `useGameRoom` and the lobby gain modes; the other games must keep working.
- The client-decided online mode stays until AC-74 to AC-82 pass, then is removed. It is labelled beta until then.
- Matter.js and the old simulation are removed only after no code uses them.
- `docs/games/bida.md`, the module README and the rules dialog must match this spec.

## Changes

Criterion codes are stable. New criteria take the next number; removed ones are marked, never reused.

| Date | Change | Tell |
|---|---|---|
| 2026-12-24 | First version, AC-01 to AC-82 | GAME, FE, BE, UI, QA |
| 2026-12-24 | AC-67 reworded to prefer landscape; AC-83 and AC-84 added | UI, FE, QA |
| 2026-12-24 | QA questions answered in AC-12, AC-15, AC-22, AC-49, AC-50 and AC-52. AC-16 foul listed in AC-12 and AC-18. AC-39 confirms the BIDA-00 mouse pull. AC-85 added | GAME, FE, BE, QA |
| 2026-12-24 | Seven choices made in BIDA-01 confirmed in AC-03, AC-14, AC-20 to AC-23. AC-61 and AC-81 clarified. AC-86 to AC-92 added; details for local play in `local-play-spec.md` | GAME, FE, UI, QA |

## Decisions

All dated 2026-12-24, made by the lead BA: `../decisions.md`, D-04 to D-11 and D-27 to D-30. Rules follow common World Standardised 8-ball practice from the author's knowledge, simplified where recorded. The official text was not consulted in this round; QA should not treat this spec as a certified rule book.
