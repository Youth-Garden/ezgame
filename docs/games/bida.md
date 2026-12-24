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
   - Failing to drive any ball to a rail after contact.
   - Consequence: Turn ends, opponent receives Ball-in-Hand (can place the cue ball anywhere on the table).
4. **Win Condition**:
   - Clearing all 7 object balls of assigned group, followed by legally pocketing the 8-ball in any pocket.
5. **Loss Conditions**:
   - Pocketing the 8-ball while own group balls were still on the table before the shot, including on the same shot as the last group ball.
   - Scratching the cue ball while pocketing the 8-ball on the same shot.
   - Knocking the 8-ball off the table.

## Rendering

- 2D canvas renderer (`components/bida-table-2d.tsx` + `utils/bida-2d-render.ts`): the table (wood rails, felt, pockets, diamonds, spots) is drawn once to a 2x offscreen canvas and blitted per frame; balls, cue stick and aim guides are drawn live. The canvas is scaled by `min(devicePixelRatio, 2)`; vertical mode rotates the drawing context 90 degrees.
- One mapping for drawing and input (`utils/bida-view-transform.ts`): the 840x440 table sits inside a 940x540 view with a 50-unit frame. `getViewMatrix` places the view on the canvas; aiming and cue ball placement use its inverse (`screenToTable`). Never convert pointer coordinates anywhere else.
- Physics is Matter.js (`utils/bida-simulation.ts`, `bida-physics.ts`, `bida-cushions.ts`) on a 840x440 table (ball radius 13.5, 6 pockets); the renderer only draws the physics state.
- Aim guides are pure 2D (`utils/bida-aim.ts`): aim line, ghost ball, target trajectory, cue-ball tangent, illegal-target and foul markers.
- No three.js / WebGL: the former 3D renderer and the 14.4 MB `pool-table.glb` were removed (2026-11-28); the removed files are backed up under `D:\learn\backups\bida\removed-3d\`.
