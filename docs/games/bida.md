# 8-Ball Pool (Bida) Technical Specification & Game Rules

## Overview

8-Ball Pool is a cue sport played with a cue stick and 16 balls (1 cue ball, 7 solid balls, 7 striped balls, and 1 eight-ball). The objective is to claim a group of balls, pocket all balls of that group, and legally pocket the 8-ball.

## Ball Groups

- **Solids (#1 - #7)**: Completely solid colors.
- **Stripes (#9 - #15)**: White band with colored stripes.
- **8-Ball (Black #8)**: Neutral deciding ball.
- **Cue Ball (White #0)**: Used by players to strike object balls.

## Game Rules & Progression

The page plays by the match state machine described below. The acceptance criteria are in the billiards spec (AC-01 to AC-23, AC-85, AC-86).

1. **Break**: the breaker may place the cue ball anywhere behind the head string. A break is legal when an object ball is pocketed or four object balls reach a cushion. A break without a foul that is not legal lets the opponent play on or re-rack. An 8-ball pocketed on the break is respotted.
2. **Open table**: the table is open until a player legally pockets balls of one group after the break. If both groups fall in one shot, the shooter chooses.
3. **Continuing turn**: a player who legally pockets a ball of their own group shoots again.
4. **Fouls**: cue ball pocketed, no ball hit, wrong ball hit first, first contact behind the head string with a restricted cue ball, no cushion after contact, shot clock expired. The opponent gets ball in hand anywhere; after a foul on the break, behind the head string. Each foul is a `BidaFoulCode` with a text under `game.bidaFoul`.
5. **Ball in hand**: the cue ball can be moved as often as the player likes before the shot. A refused position leaves it where it was and shows why.
6. **8-ball**: a player whose group was cleared before the shot must name a pocket (on by default) and wins by pocketing the 8-ball there. Pocketing it early, in another pocket or together with a foul loses the match.
7. **No progress**: after 20 turns without a pocketed ball the rack is replayed; after three replays the match is a draw.
8. **End**: a result, a surrender or an abandoned match sets `GAME_OVER` with a `MatchEndReason`, shown from `game.bidaEndReason`.

## Match State Machine

`utils/match/` holds the complete rules as pure functions, and the play page runs on them through the match driver. Types are in `types/match.ts`.

- `createMatch(breaker, options)` and `applyAction(state, action)` in `match-machine.ts` are the entry points for solo, same-device, bot and server play. `applyAction` returns a new state or a typed `MatchRejection`; a rejection never changes the state and is never a foul.
- The state is plain JSON. There is no React, DOM, timer or randomness inside.
- **Shot**: `SHOOT` moves to `ROLLING` and stores `pendingShot`. Whoever runs the physics answers with `SHOT_SETTLED`, the same `shotId` and a `ShotReport`. The rules use only that report and the table before the shot.
- **Voided shot**: `SHOT_VOIDED` with the `shotId` returns the table, turn, phase and ball in hand to what they were when the shot was fired, restarts the clock and drops the pocket call (AC-86).
- **Clock**: the driver owns the timer. It restarts it when `clockId` changes, stops it when `isClockRunning` is false, and sends `TIME_EXPIRED` with the `clockId` it was timing. Moving the cue ball does not restart it.
- **Phases**: `BREAK`, `BALL_IN_HAND`, `AIMING`, `ROLLING`, `CHOOSING_GROUP`, `BREAK_DECISION`, `GAME_OVER`.

| File | Content |
|---|---|
| `table-geometry.ts` | Head string, cue ball placement, respotting, balls resting on a cushion |
| `foul-rules.ts` | Fouls in their fixed order, legal break |
| `group-rules.ts` | Groups, legal targets, pocket call, 8-ball result |
| `settle-shot.ts` | Applies a report: who plays next and in which phase |
| `match-flow.ts` | New rack, end of a turn, 20 dry turns, ball in hand |
| `match-machine.ts` | Actions, checks, clock, surrender, rematch, voided shot |
| `shot-playback.ts` | One pending shot on a display, with the engine report |
| `match-driver.ts` | Rules, playback and clock together; notices; states from another client |
| `match-view.ts` | What the table may do in each phase, pocket under a tap, winner for the result dialog |
| `match-wire.ts` | Shape checks for messages from another client |

Real shots reach the rules through `match/engine-shot.ts`: `simulateShot` plays a pending shot without a display and returns the `ShotReport`, or null if the balls did not stop within 20 simulated seconds, which is a fault and never a result. The driver animates the shot through `shot-playback.ts`, which reads `getShotReport()` from its own simulation; both ways give the same report.

Behaviour that is easy to get wrong:

- A break that reaches no cushion is a weak break, not a foul: the opponent plays on or re-racks. After a re-rack the player who chose it is the breaker, and the next rematch alternates from there.
- A clock that expires before the break shot passes the break. At any later point it gives ball in hand anywhere, also when the player was restricted to behind the head string.
- An 8-ball respotted after the break is not a ball that stays down, so it does not reset the count of dry turns.
- An early 8-ball is reported as early even when the shot was also a foul.

## Match Driver

`utils/match/match-driver.ts` joins the rules, the shot playback and the shot clock. It is pure: no React, timers or network. The caller feeds it animation frames, clock ticks and whatever arrives from elsewhere, and listens for changes. `hooks/use-bida-match.ts` wraps it for React and needs no room, so the solo and same-device page uses the same hook.

| Hook input | Meaning |
|---|---|
| `createInitialState` | The starting `MatchState`, read once. A state saved in `ROLLING` replays its shot from the start |
| `controlledSeats` | Seats that may act from this device: one online, both on a shared device, none for a spectator |
| `isPaused` | Stops the shot clock. A rolling shot is never paused |
| `onChange` | Every accepted change with its cause, for saving and for sending |

| Hook output | Meaning |
|---|---|
| `state`, `getState` | The current `MatchState` |
| `dispatch(action)` | A table action or surrender of a controlled seat; returns accepted or the rejection |
| `balls`, `liveBallsRef`, `prevBallsRef`, `lastStepAtRef` | Ball positions for the table, per frame while a shot rolls |
| `clock` | Whole seconds left, fraction, total and warning; undefined values when the match has no clock |
| `notice` | A `MatchNotice` to show, cleared after 4 s or by the next accepted action |
| `applyExternalAction`, `adoptState`, `startRematch`, `claimAbandoned` | For a second client, the room or a server |

Behaviour:

- **One shot per release**: a second `SHOOT` meets the `ROLLING` phase and is refused. Nothing can be done at the table while balls roll or after the match is over.
- **Shot playback** (`match/shot-playback.ts`): the shot runner plays the pending shot on the display and hands over the engine's `getShotReport()`. The result depends only on the shot, never on the frame rate.
- **Hidden tab**: when the tab goes out of view, or a shot starts while it is hidden, the rest of the shot is played at once without sound. The result is the same as on screen.
- **A shot that cannot be settled** (AC-86): if the balls do not stop in 20 simulated seconds or the rules refuse the report, the shot is simulated once more without a display. If that fails too, the input is logged, the shot is voided and the player sees `SHOT_NOT_SETTLED`. The match never stays in `ROLLING`.
- **Shot clock**: restarts when `clockId` changes, stands still while paused, while balls roll and after the end. Only a client that controls the seat at the table sends `TIME_EXPIRED`; the other one shows zero until the result arrives.
- **Notices** (AC-61): a refused cue-ball position, a missing pocket call and a voided shot have a `MatchNotice` with a text under `game.bidaNotice`. Other refusals are not shown.
- **Abandoned match**: `claimAbandoned` refuses unless the opponent has been away for 60 s.
- **States from elsewhere**: shot count and clock number only go up, also across a rematch, so they order two states of one match. An older state is ignored, and a finished match is never reopened by a state of the same age. The settled result of the shot being shown is held until the animation has ended.

## Online Match Flow

Online play is decided by the clients until the server takes over (BIDA-08). `hooks/use-bida-online-match.ts` connects the driver to the room channel.

- **Table actions**: placing the cue ball, shooting, choosing a group and the break decision travel as `BIDA_ACTION` with the same action the rules accept. The other client applies it to its own machine and plays the shot with its own engine. A shot taken with ball in hand always carries the cue-ball position.
- **Settled state**: after a shot, a timeout or a voided shot, the client of the player at the table sends the whole `MatchState` as `BIDA_STATE_SYNC`, and the other client takes it over.
- **Room sync**: a client that knows more than a fresh page answers `REQUEST_ROOM_SYNC` with its whole state as `RESPONSE_BIDA_SYNC`. A client that joins while balls roll replays the shot from its start. If the shooter reloads during a shot, the other client still settles it and answers the sync.
- **Start, surrender, rematch**: the shared `useGameRoom` flow is unchanged. A surrender becomes `SURRENDER`; an accepted rematch calls `startRematch` on both clients, which is refused unless the match is over, so it starts once and the other player breaks. The room awards a match after its own 15 s grace period, earlier than the 60 s of AC-81; the page ends the match with it.
- **Incoming messages** are checked for shape in `match/match-wire.ts` so that a damaged message cannot break the page. This is not protection against cheating.
- Moving this page to the shared match flow is BIDA-04b.

## Controls

Input is a pure state machine (`utils/bida-cue-input.ts`) fed by pointer events through `hooks/use-bida-cue-interaction.ts`. Points are converted to table units first, so both orientations and every screen size behave the same.

- **Mouse**: move to aim, press and pull back along the aim for power (157 table units is full power), release to shoot. While moving the cue ball, a click on a free spot places it.
- **Touch and pen**: drag on the table to aim, tap to aim at that point. While moving the cue ball, a tap on a free spot places it. The table never shoots by touch.
- **Ball in hand**: after a foul the table starts in "move the cue ball" mode and returns to aiming after a placement. "Move cue ball" and "Aim from here" in the status line switch between the two as often as the player likes. On the break the table starts in aiming mode with the cue ball on the head spot.
- **Pocket call**: when the 8-ball must be called, the pockets show a dashed ring; a tap or click on a pocket calls it and gives it a solid ring. Shooting without a call is refused with a notice.
- **Status line** (`components/bida-match-status.tsx`): between the scoreboard and the table, with a fixed height. It shows the decision that is open with its buttons (group, weak break), the hint for the current step, the notice for a refusal and the reason when the match is over.
- **Power bar** (any pointer): power is the position along the bar. Release shoots, returning to the start cancels, and a tap without a drag does nothing.
- **Fine adjustment**: two buttons turn the aim by 0.25 degrees.
- **Keyboard**: hold Space to charge (full power after 0.8 s), release to shoot.
- **Spin**: chosen in a dialog, used by the next shot only, then back to the centre.
- **Cancel**: Escape, right click, a second finger, a cancelled pointer, losing window focus or losing the turn. A cancelled shot keeps the aim and the spin.
- **Orientation**: upright phones start with the table rotated 90 degrees and suggest turning the phone. The orientation button overrides this. On landscape phones the controls stand beside the table.

## Rendering

- 2D canvas renderer (`components/bida-table-2d.tsx` + `utils/bida-2d-render.ts`): the table (wood rails, felt, pockets, diamonds, spots) is drawn once to a 2x offscreen canvas and blitted per frame; balls, cue stick and aim guides are drawn live. The canvas is scaled by `min(devicePixelRatio, 2)`; vertical mode rotates the drawing context 90 degrees.
- One mapping for drawing and input (`utils/bida-view-transform.ts`): the 840x440 table sits inside a 940x540 view with a 50-unit frame. `getViewMatrix` places the view on the canvas; aiming and cue ball placement use its inverse (`screenToTable`). Never convert pointer coordinates anywhere else.
- Physics is the custom engine in `utils/bida-engine.ts` on a 840x440 table (ball radius 13.5, 6 pockets); the renderer only draws the physics state. The older Matter.js simulation in `utils/bida-simulation.ts` is switched off.
- **Collisions** use the moment of contact inside a substep, not the overlapping positions after it, so a cut goes the same way at every speed.
- **Pocket jaws** (`utils/bida-rails.ts`): each cushion is straight up to a rounded end. The engine and the aim guide read the same shape. The free width for a ball was chosen to keep the difficulty from before there were jaws.
- **Shot report**: `utils/bida-shot-recorder.ts` listens to the engine (first contact, cushions per ball, pockets in order, impact speeds) and never influences it.
- **Physics tests**: `bida-physics-laws.test.ts` holds values calculated from formulas; after a retune, calculate them again and never copy the output. `bida-seeded-shots.test.ts` runs 200 random shots by default. The 10,000 of AC-27 are ten ranges: set `BIDA_SEED_RANGE` to 0 to 9. Failing seeds are saved in `test-results/bida-seeds`.
- The physics clock is independent of the display (`utils/bida-shot-runner.ts`). Frame time is accumulated and spent in fixed 1/60 s steps, at most 5 per frame, so a shot ends in the same state at any refresh rate; below 12 frames per second it plays slower instead of skipping. A shot is stopped after 1200 steps (20 s of simulated time) as a safety net; such a shot gives no report and is never settled. All velocities are cleared when a shot ends. The renderer blends the last two steps.
- Aim guides are pure 2D (`utils/bida-aim.ts`): aim line, ghost ball, target trajectory, cue-ball tangent, illegal-target and foul markers.
- No three.js / WebGL: the former 3D renderer and the 14.4 MB `pool-table.glb` were removed (2026-11-28); the removed files are backed up under `D:\learn\backups\bida\removed-3d\`.
