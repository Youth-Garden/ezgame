# 8-Ball Pool (Bida) Technical Specification & Game Rules

## Overview

8-Ball Pool is a cue sport played with a cue stick and 16 balls (1 cue ball, 7 solid balls, 7 striped balls, and 1 eight-ball). The objective is to claim a group of balls, pocket all balls of that group, and legally pocket the 8-ball.

## Ball Groups

- **Solids (#1 - #7)**: Completely solid colors.
- **Stripes (#9 - #15)**: White band with colored stripes.
- **8-Ball (Black #8)**: Neutral deciding ball.
- **Cue Ball (White #0)**: Used by players to strike object balls.

## Game Rules & Progression

1. **Open Table**: On the break and before any group is determined, the table is open. Pocketing a ball on an open table assigns that group to the active player.
2. **Continuing Turn**: As long as a player legally pockets a ball belonging to their assigned group, their turn continues.
3. **Fouls (Lỗi bi cái / Scratch)**:
   - Pocketing the cue ball (scratch).
   - Failing to hit a legal ball first. The legal target is judged from the table before the shot: a player who still had a group ball must hit that group first, so pocketing the last group ball is legal and keeps the turn.
   - Failing to drive any ball to a rail after contact. This is not checked on the break, but a break that touches no ball is a foul.
   - Consequence: Turn ends, opponent receives Ball-in-Hand (can place the cue ball anywhere on the table).
   - A cue ball or 8-ball put back on its spot never overlaps another ball: it goes to the nearest free place on the long axis toward the foot cushion, or toward the head if there is none.
   - The rules return a `BidaFoulCode`; its text comes from `game.bidaFoul` in each language file.
4. **Win Condition**:
   - Clearing all 7 object balls of assigned group, followed by legally pocketing the 8-ball in any pocket.
5. **Loss Conditions**:
   - Pocketing the 8-ball while own group balls were still on the table before the shot, including on the same shot as the last group ball.
   - Scratching the cue ball while pocketing the 8-ball on the same shot.
   - Knocking the 8-ball off the table.

## Match State Machine

`utils/match/` holds the complete rules as pure functions. **The page does not use them yet**: until BIDA-04 connects them it still runs `utils/bida-rules.ts`, described under "Game Rules & Progression" above. Types are in `types/match.ts`.

- `createMatch(breaker, options)` and `applyAction(state, action)` in `match-machine.ts` are the entry points for solo, same-device, bot and server play. `applyAction` returns a new state or a typed `MatchRejection`; a rejection never changes the state and is never a foul.
- The state is plain JSON. There is no React, DOM, timer or randomness inside.
- **Shot**: `SHOOT` moves to `ROLLING` and stores `pendingShot`. Whoever runs the physics answers with `SHOT_SETTLED`, the same `shotId` and a `ShotReport`. The rules use only that report and the table before the shot.
- **Clock**: the driver owns the timer. It restarts it when `clockId` changes, stops it when `isClockRunning` is false, and sends `TIME_EXPIRED` with the `clockId` it was timing. Moving the cue ball does not restart it.
- **Phases**: `BREAK`, `BALL_IN_HAND`, `AIMING`, `ROLLING`, `CHOOSING_GROUP`, `BREAK_DECISION`, `GAME_OVER`.

| File | Content |
|---|---|
| `table-geometry.ts` | Head string, cue ball placement, respotting, balls resting on a cushion |
| `foul-rules.ts` | Fouls in their fixed order, legal break |
| `group-rules.ts` | Groups, legal targets, pocket call, 8-ball result |
| `settle-shot.ts` | Applies a report: who plays next and in which phase |
| `match-flow.ts` | New rack, end of a turn, 20 dry turns, ball in hand |
| `match-machine.ts` | Actions, checks, clock, surrender, rematch |

Real shots reach the rules through `match/engine-shot.ts`: `simulateShot` plays a pending shot without a display and returns the `ShotReport`, or null if the balls did not stop within 20 simulated seconds, which is a fault and never a result. A driver that animates the shot calls `getShotReport()` on its own simulation instead.

Behaviour that is easy to get wrong:

- A break that reaches no cushion is a weak break, not a foul: the opponent plays on or re-racks. After a re-rack the player who chose it is the breaker, and the next rematch alternates from there.
- A clock that expires before the break shot passes the break. At any later point it gives ball in hand anywhere, also when the player was restricted to behind the head string.
- An 8-ball respotted after the break is not a ball that stays down, so it does not reset the count of dry turns.
- An early 8-ball is reported as early even when the shot was also a foul.

## Online Match Flow

- The shooter sends the shot, both clients simulate it, and the shooter's settled state is authoritative.
- **End of a match**: a result, a surrender or an opponent who left sets the `GAME_OVER` phase. Shots, placements and timeouts are ignored until a rematch, and the table is also locked before the match starts. A rematch accepted by both players at once starts only once.
- **Room sync**: a client that knows more than a fresh page answers a sync request with balls, turn, groups, ball in hand, foul, break state, result and breaker (`buildSyncPayload` in `utils/bida-match.ts`).
- **Rematch**: the shared `useGameRoom` flow handles request and accept. The other player breaks each time; both clients derive this from who broke the previous rack (`utils/bida-match.ts`), and the breaker is part of every state sync so a reloaded client still agrees.

## Controls

Input is a pure state machine (`utils/bida-cue-input.ts`) fed by pointer events through `hooks/use-bida-cue-interaction.ts`. Points are converted to table units first, so both orientations and every screen size behave the same.

- **Mouse**: move to aim, press and pull back along the aim for power (157 table units is full power), release to shoot. With ball in hand, a click on a free spot places the cue ball.
- **Touch and pen**: drag on the table to aim, tap to aim at that point. With ball in hand, a tap on a free spot places the cue ball. The table never shoots by touch.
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
- The physics clock is independent of the display (`utils/bida-shot-runner.ts`). Frame time is accumulated and spent in fixed 1/60 s steps, at most 5 per frame, so a shot ends in the same state at any refresh rate; below 12 frames per second it plays slower instead of skipping. A shot is stopped after 1200 steps (20 s of simulated time) as a safety net. All velocities are cleared when a shot ends. The renderer blends the last two steps.
- Aim guides are pure 2D (`utils/bida-aim.ts`): aim line, ghost ball, target trajectory, cue-ball tangent, illegal-target and foul markers.
- No three.js / WebGL: the former 3D renderer and the 14.4 MB `pool-table.glb` were removed (2026-11-28); the removed files are backed up under `D:\learn\backups\bida\removed-3d\`.
