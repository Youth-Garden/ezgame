# Test Plan: Billiards (8-Ball)

Written on 2026-12-24 by lead QA from the owner's goal and `billiards/spec.md` (AC-01 to AC-92, as corrected in commit `7eb7f37`), not from the code. Results are kept in separate QA reports. A case that cannot run is reported as "not run" with its reason.

## 1. How the cases run

| Method      | Meaning                                                                                     |
| ----------- | ------------------------------------------------------------------------------------------- |
| Auto        | `bun:test` on pure rules, simulation or mapping functions                                   |
| Aside       | Real input in the browser on localhost                                                      |
| API         | HTTP requests against a local server                                                        |
| Two clients | Two seats on a local or fake transport; recorded as "not verified against the real service" |

- Distances are table units: 840x440, ball radius 13.5, head string x = 210.
- Every random run uses a seed. A failure saves its seed and input under `tests/seeds/` and stays in the suite.
- Long runs (AC-27, AC-55, AC-56) are divided by seed range so groups can run side by side without dropping a check.
- Every case marked "Auto + Aside" needs both results to pass.

## 2. Responsive matrix used by the Aside cases

360x640, 390x844, 640x360, 844x390, 768x1024, 1366x768, 1920x1080. Light and dark themes; en, vi and ja. Desktop emulation does not reproduce safe areas or a moving browser bar, so AC-68 and AC-69 also need a real phone.

## 3. Cases

### Break

| Case   | AC    | Group      | Setup                                  | Steps                                                                                                                                    | Expected                                                                                                                          | Method       |
| ------ | ----- | ---------- | -------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| BT-001 | AC-01 | Happy      | New match                              | Read the rack                                                                                                                            | 15 distinct balls touching but not overlapping; 8-ball in the centre; one solid and one stripe in the rear corners; phase `BREAK` | Auto         |
| BT-002 | AC-01 | Boundary   | New match                              | Place the cue ball at x=210, then x=210.5                                                                                                | First accepted, second rejected and shown as invalid                                                                              | Auto + Aside |
| BT-003 | AC-02 | Happy      | Legal rack                             | Break that pockets one object ball, no foul                                                                                              | Legal; breaker continues                                                                                                          | Auto         |
| BT-004 | AC-02 | Boundary   | Reports with no pocketed ball          | Exactly 3, then exactly 4 distinct object balls reach a cushion; one ball reaching two cushions counts once; the cue ball does not count | 3 is not legal, 4 is legal and the turn passes                                                                                    | Auto         |
| BT-005 | AC-03 | Happy      | Break without foul, 3 balls to cushion | Opponent picks play on; repeat with re-rack                                                                                              | Play on keeps positions; re-rack makes the opponent the breaker with a full rack                                                  | Auto + Aside |
| BT-006 | AC-03 | Permission | Same                                   | The breaker, not the opponent, sends the decision                                                                                        | Rejected, state unchanged                                                                                                         | Auto         |
| BT-007 | AC-04 | Happy      | Break                                  | Cue ball touches nothing; repeat with cue ball pocketed plus two object balls down                                                       | Foul with the matching code; object balls stay down; opponent has ball in hand behind the head string                             | Auto         |
| BT-008 | AC-05 | Happy      | Break                                  | 8-ball pocketed, no foul                                                                                                                 | 8-ball respotted, breaker continues, no winner                                                                                    | Auto         |
| BT-009 | AC-05 | Hard       | Break                                  | 8-ball and cue ball pocketed together                                                                                                    | 8-ball respotted, foul, opponent behind the head string, no winner                                                                | Auto         |
| BT-010 | AC-06 | Happy      | Break                                  | Pocket two solids and no stripe                                                                                                          | Table still open, both groups null                                                                                                | Auto         |

### Groups, turns and the last ball

| Case   | AC    | Group      | Setup                                            | Steps                                                                                        | Expected                                                                                                  | Method       |
| ------ | ----- | ---------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------ |
| BT-011 | AC-07 | Happy      | Open table after the break                       | Hit a stripe first and pocket a stripe                                                       | Shooter has stripes, opponent solids, shooter continues                                                   | Auto         |
| BT-012 | AC-07 | Hard       | Open table                                       | Hit a solid first and pocket only a stripe; then pocket a solid with a foul                  | First: stripes assigned. Second: no group assigned                                                        | Auto         |
| BT-013 | AC-08 | Happy      | Open table                                       | Legally pocket one of each group; choose stripes                                             | Phase `CHOOSING_GROUP`, shooting blocked until the choice, then groups set and play continues             | Auto + Aside |
| BT-014 | AC-08 | Permission | `CHOOSING_GROUP`                                 | Opponent sends the choice; bot reaches this phase                                            | Opponent rejected; bot chooses without input                                                              | Auto         |
| BT-015 | AC-09 | Happy      | Open table                                       | Hit first: solid, stripe, 8-ball                                                             | Solid and stripe legal; 8-ball is a wrong-ball foul                                                       | Auto         |
| BT-016 | AC-10 | Happy      | Groups set                                       | Pocket own ball; pocket only an opponent ball; pocket one of each                            | Continue; turn ends and ball stays down; continue                                                         | Auto         |
| BT-017 | AC-11 | Happy      | Groups set, exactly one own ball left            | Hit it first and pocket it                                                                   | No foul, same player continues, 8-ball is now the target                                                  | Auto + Aside |
| BT-018 | AC-11 | Boundary   | Same, for solids and for stripes, HOST and GUEST | Repeat with every ball id 1-7 and 9-15 as the last one                                       | Same result in all 14 cases                                                                               | Auto         |
| BT-019 | AC-11 | Hard       | Same                                             | Pocket the last own ball and an opponent ball in one shot; then hit the 8-ball first instead | First: no foul, continues. Second: wrong-ball foul, because one own ball was on the table before the shot | Auto         |
| BT-020 | AC-11 | Regression | Defect B-01                                      | Shot that pockets the last own ball, on the code before and after the fix                    | Fails before, passes after                                                                                | Auto         |

### Fouls

| Case   | AC    | Group      | Setup                                          | Steps                                                                                                                                                             | Expected                                                                                          | Method       |
| ------ | ----- | ---------- | ---------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------ |
| BT-021 | AC-12 | Happy      | Groups set, one table per code                 | Cue ball pocketed                                                                                                                                                 | Code for cue ball pocketed; one penalty                                                           | Auto         |
| BT-022 | AC-12 | Happy      | Same                                           | No ball hit                                                                                                                                                       | Code for no contact                                                                               | Auto         |
| BT-023 | AC-12 | Happy      | Same                                           | Opponent ball first; 8-ball first while own balls remain                                                                                                          | Code for wrong ball                                                                               | Auto         |
| BT-024 | AC-12 | Happy      | Same                                           | Legal first hit, nothing pocketed, no cushion after contact                                                                                                       | Code for no cushion                                                                               | Auto         |
| BT-025 | AC-12 | Boundary   | Same                                           | Cushion reached only before contact; only by the cue ball after contact; only by an object ball after contact                                                     | Foul; legal; legal                                                                                | Auto         |
| BT-026 | AC-12 | Validation | Ball in hand                                   | Shoot from an overlapping or out-of-table position                                                                                                                | Rejected in every mode, never a foul: state, turn and clock unchanged, nothing simulated          | Auto         |
| BT-027 | AC-12 | System     | Clock 30 s                                     | Let the clock expire while aiming and while charging                                                                                                              | One clock foul, charge cancelled, opponent has ball in hand                                       | Auto + Aside |
| BT-028 | AC-13 | Happy      | Object ball touching a cushion                 | Push it along or into that cushion, nothing pocketed                                                                                                              | No-cushion foul                                                                                   | Auto         |
| BT-029 | AC-13 | Boundary   | Gap to the cushion 0, then 0.5 unit            | Same shot                                                                                                                                                         | Gap 0 does not count; gap 0.5 counts                                                              | Auto         |
| BT-030 | AC-13 | Hard       | Frozen ball                                    | It leaves and returns; or another ball reaches a cushion                                                                                                          | Legal in both cases                                                                               | Auto         |
| BT-031 | AC-14 | Happy      | Any foul after the break                       | Finish the shot                                                                                                                                                   | Opponent may place the cue ball anywhere                                                          | Auto + Aside |
| BT-032 | AC-14 | Boundary   | Before the break shot                          | Let the clock expire                                                                                                                                              | Opponent becomes the breaker, full rack, no ball in hand anywhere                                 | Auto         |
| BT-033 | AC-16 | Happy      | Restricted ball in hand                        | Hit a ball behind the line directly; hit a ball beyond it                                                                                                         | Foul with its own code (first contact behind the head string); legal                              | Auto         |
| BT-034 | AC-16 | Boundary   | Restricted, target centre at x=210 and x=210.5 | Direct shot at each                                                                                                                                               | 210 counts as behind and is a foul; 210.5 is legal                                                | Auto         |
| BT-035 | AC-16 | Hard       | Restricted                                     | Cue ball crosses the line, rebounds, then hits a ball behind it                                                                                                   | Legal                                                                                             | Auto         |
| BT-036 | AC-18 | Happy      | Two or more fouls in one shot                  | Wrong ball + cue ball pocketed; wrong ball + no cushion; no contact + cue ball pocketed; wrong ball + behind the head string; behind the head string + no cushion | One penalty; order: cue ball pocketed, no contact, wrong ball, behind the head string, no cushion | Auto         |

### Placement and respotting

| Case   | AC    | Group      | Setup                                                  | Steps                                                                                      | Expected                                                              | Method       |
| ------ | ----- | ---------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------- | ------------ |
| BT-037 | AC-15 | Happy      | Ball in hand                                           | Place, move three times, then shoot                                                        | Every move allowed until the shot; last position used                 | Auto + Aside |
| BT-038 | AC-15 | Validation | Ball in hand                                           | Drop on a ball, outside the table, in a pocket mouth, beyond the line when restricted, NaN | Rejected and visibly marked; last legal position kept                 | Auto + Aside |
| BT-039 | AC-15 | Boundary   | One object ball                                        | Centre distance 26.9, 27.0, 27.1 (two radii = 27); cue ball touching each cushion          | Overlap rejected; touching a ball or cushion without overlap accepted | Auto         |
| BT-040 | AC-15 | Hard       | Touch, vertical table                                  | Place at the four corners and compare with the ball drawn                                  | Ball appears under the finger within 0.5 unit                         | Aside        |
| BT-041 | AC-17 | Happy      | Foot spot (571.2, 220) free                            | Respot the 8-ball                                                                          | Placed on the spot                                                    | Auto         |
| BT-042 | AC-17 | Boundary   | Spot occupied; whole line to the foot cushion occupied | Respot                                                                                     | Nearest free point toward the foot; then toward the head; no overlap  | Auto         |
| BT-043 | AC-17 | Hard       | 1,000 seeded layouts                                   | Respot the 8-ball and place the cue ball                                                   | No distance below 27, always on the long axis                         | Auto         |

### 8-ball and result

| Case   | AC    | Group    | Setup                                        | Steps                                                                                                  | Expected                                                                       | Method       |
| ------ | ----- | -------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------ | ------------ |
| BT-044 | AC-19 | Happy    | Group cleared before the shot, pocket called | Pocket the 8-ball there                                                                                | Shooter wins, phase `GAME_OVER`                                                | Auto + Aside |
| BT-045 | AC-19 | Hard     | Same                                         | 8-ball enters the called pocket after a cushion or a combination                                       | Win if no foul                                                                 | Auto         |
| BT-046 | AC-20 | Happy    | Own balls remain                             | Pocket the 8-ball                                                                                      | Shooter loses                                                                  | Auto         |
| BT-047 | AC-20 | Happy    | Group cleared                                | 8-ball in another pocket                                                                               | Shooter loses                                                                  | Auto         |
| BT-048 | AC-20 | Hard     | One own ball left                            | Pocket it and the 8-ball on the same shot, both orders                                                 | Shooter loses                                                                  | Auto         |
| BT-049 | AC-20 | Hard     | Group cleared                                | 8-ball in the called pocket and cue ball pocketed; 8-ball after wrong first hit                        | Shooter loses                                                                  | Auto         |
| BT-050 | AC-20 | Boundary | Open table after the break                   | Pocket the 8-ball                                                                                      | Shooter loses; only the break is exempt                                        | Auto         |
| BT-051 | AC-21 | Happy    | Group cleared                                | Shoot without a call, then call and shoot                                                              | Blocked with a message; then allowed                                           | Auto + Aside |
| BT-052 | AC-21 | Boundary | Call option off                              | Pocket the 8-ball in any pocket                                                                        | Win without a call                                                             | Auto         |
| BT-053 | AC-22 | Boundary | Seeded state                                 | 19 dry turns over both players, then a pocketed ball; 20 dry turns; the same again after three replays | Counter resets; rack replayed with the same breaker; the fourth time is a draw | Auto         |
| BT-054 | AC-23 | Happy    | Playing                                      | Surrender as HOST and as GUEST                                                                         | Other seat wins, one result with the reason                                    | Auto + Aside |
| BT-055 | AC-23 | Hard     | `GAME_OVER`                                  | Shoot, place, choose group, let the clock expire                                                       | All rejected, result unchanged                                                 | Auto + Aside |
| BT-056 | AC-23 | Happy    | Finished match                               | Rematch three times                                                                                    | Break alternates; rack, groups, fouls, call, spin and clock are reset          | Auto + Aside |
| BT-057 | AC-23 | Hard     | Two clients                                  | Both accept the rematch at once; repeat with HOST and GUEST accepting                                  | Both clients name the same breaker                                             | Two clients  |

### Simulation: refresh rate and properties

| Case   | AC    | Group      | Setup                                                          | Steps                                                                        | Expected                                                                                               | Method          |
| ------ | ----- | ---------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------- |
| BT-058 | AC-24 | Happy      | Same table and shot                                            | Drive the shot runner at 30, 60, 120 and 144 Hz                              | All 16 final states and the report are strictly equal                                                  | Auto            |
| BT-059 | AC-24 | Hard       | 200 seeded shots                                               | Same with random frame times 1-50 ms, one 2 s pause and duplicate timestamps | Equal to the 60 Hz result                                                                              | Auto            |
| BT-060 | AC-24 | Regression | Defects B-05, B-06                                             | Real page with the CPU slowed 4x                                             | Shot lasts the same table time; never cut off                                                          | Aside           |
| BT-061 | AC-25 | Happy      | Seeded pairs of moving balls, no cushion in the substep        | Collide at head-on, 15, 30, 45, 60 and 75 degrees                            | Momentum change below 0.1% in x and y                                                                  | Auto            |
| BT-062 | AC-25 | Boundary   | Power 1% and 100%; near-grazing contact                        | Same                                                                         | Same limit; no invalid number                                                                          | Auto            |
| BT-063 | AC-26 | Happy      | 1,000 seeded shots                                             | Sum translational and spin energy after every substep                        | No relative increase above 1e-6                                                                        | Auto            |
| BT-064 | AC-26 | Hard       | Full spin into a cushion; three-ball contact; full rack        | Same                                                                         | Same limit                                                                                             | Auto            |
| BT-065 | AC-27 | Happy      | 10,000 seeded shots, power 1-100%, random spin and layouts     | Check every substep and the rest state                                       | No tunnelling, no escape, rest overlap at most 0.1, all numbers finite, pocketed only through a pocket | Auto, 10 groups |
| BT-066 | AC-27 | Hard       | Ball at each jaw and frozen to each cushion                    | 100% power into it from 36 angles                                            | Same checks                                                                                            | Auto            |
| BT-067 | AC-28 | Happy      | Same runs as AC-27                                             | Record the simulated stop time                                               | Maximum at most 20 s; report the slowest seed                                                          | Auto            |
| BT-068 | AC-29 | Happy      | Empty table, centre hit at 300                                 | Measure travel and speed when rolling starts                                 | 290.7 within 2%; 214.3 within 1%                                                                       | Auto            |
| BT-069 | AC-30 | Happy      | Stunned head-on hit at 200 and 600                             | Measure both speeds right after contact                                      | 0.975v and 0.025v within 1%                                                                            | Auto            |
| BT-070 | AC-31 | Happy      | No side spin, right angle, each of four sides                  | Measure the rebound                                                          | 0.80 of the speed within 1%, same on all sides                                                         | Auto            |
| BT-071 | AC-32 | Happy      | Stunned 30-degree cut, left and right                          | Measure directions                                                           | Target within 4 degrees of the line of centres; cue ball within 6 degrees of the tangent               | Auto            |
| BT-072 | AC-33 | Happy      | Straight shot                                                  | Follow, stun, draw; then left and right spin into a cushion                  | Ends ahead, near, behind; rebounds change in opposite directions, mirrored                             | Auto            |
| BT-073 | AC-34 | Happy      | Each pocket                                                    | Slow accurate ball; fast off-line ball                                       | First drops in all six; a rattling case exists and stays on the table                                  | Auto + Aside    |
| BT-074 | AC-34 | Boundary   | Each jaw                                                       | Move the aim across the mouth in 0.5-unit steps                              | One continuous dropping window, mirror-symmetrical                                                     | Auto            |
| BT-075 | AC-35 | Happy      | Built tables with known outcomes                               | Read the shot report                                                         | First contact, cushion contacts per ball, pocket order with pockets and impact speeds are right        | Auto            |
| BT-076 | AC-35 | Hard       | Two balls hit in the same substep; two balls pocketed together | Read the report twice                                                        | Order is stable between runs                                                                           | Auto            |

### Aiming and input: mouse against touch

| Case   | AC    | Group      | Setup                                             | Steps                                                                  | Expected                                                                       | Method       |
| ------ | ----- | ---------- | ------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ------------ |
| BT-077 | AC-36 | Happy      | Horizontal and vertical, 7 sizes                  | Map a 20x10 grid to the screen and back                                | Error below 0.5 unit                                                           | Auto         |
| BT-078 | AC-36 | Hard       | Page scrolled, zoomed 125%, pixel ratio 1, 2, 3   | Click the centre of each ball                                          | Aim passes through that ball                                                   | Aside        |
| BT-079 | AC-37 | Happy      | Touch                                             | Drag across the table; tap a point                                     | Drag turns the aim and fires nothing; tap aims at the point                    | Aside        |
| BT-080 | AC-38 | Happy      | Touch                                             | Pull power to 50%, release; pull, return to zero, release              | Fires at 50%; second is cancelled                                              | Aside        |
| BT-081 | AC-38 | Boundary   | Control at 360x640 and 1920x1080                  | Same proportion of the length                                          | Same power at both sizes; range 0-100                                          | Auto + Aside |
| BT-082 | AC-39 | Happy      | Mouse                                             | Move, pull back, release; Escape; right click                          | Fires once; both cancel; the aim does not move while pulling                   | Aside        |
| BT-083 | AC-40 | Happy      | Keyboard only                                     | Arrows, Shift+arrows, Space, Tab                                       | Coarse and fine steps, charge and release, visible focus                       | Aside        |
| BT-084 | AC-40 | Regression | Clock running (inventory: Space loses its charge) | Hold Space for 1 s                                                     | Power rises steadily and fires on release                                      | Aside        |
| BT-085 | AC-41 | Happy      | Same table                                        | Same angle, power and spin from mouse, touch and keyboard              | Same shot input and identical final positions                                  | Auto + Aside |
| BT-086 | AC-42 | Boundary   | Spin control                                      | Pick centre, rim, outside the disc                                     | Outside is limited to the rim; value shown; back to centre after the shot      | Auto + Aside |
| BT-087 | AC-43 | Happy      | Own ball, then opponent ball in line              | Look at the guides in both themes                                      | Cue path, ghost ball and both directions shown; illegal target has a shape cue | Aside        |
| BT-088 | AC-44 | Happy      | 500 seeded direct shots, no cushion               | Compare predicted and simulated target direction                       | At most 2 degrees                                                              | Auto         |
| BT-089 | AC-45 | Hard       | Charging                                          | Pointer cancel, window blur, second finger, dialog opens, capture lost | Cancelled each time; next shot works                                           | Aside        |
| BT-090 | AC-83 | Happy      | Fine control                                      | One step by touch, mouse, keyboard; hold it                            | At most 0.1 degree per step; nothing fires                                     | Auto + Aside |

### Match flow and modes

| Case   | AC    | Group      | Setup                                              | Steps                                                              | Expected                                                                                                  | Method       |
| ------ | ----- | ---------- | -------------------------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- | ------------ |
| BT-091 | AC-46 | Hard       | Ball rolling                                       | Hide the tab for 10 s, return                                      | Same final state as an uninterrupted shot; no burst of sound                                              | Aside        |
| BT-092 | AC-47 | Hard       | Rolling, dialog open, match over                   | Shoot; double release within 50 ms                                 | Nothing fires; double release fires one shot                                                              | Auto + Aside |
| BT-093 | AC-48 | Happy      | No Supabase settings                               | Open each mode                                                     | Solo and same device reach the table; online explains itself                                              | Aside        |
| BT-094 | AC-49 | Happy      | Solo setup                                         | Change every option, start, reopen                                 | Clock choices are off, 30, 45, 60, 90 s with 45 as default; options used in the match and remembered      | Aside        |
| BT-095 | AC-49 | Validation | Stored or URL options damaged                      | Unknown level, clock of -1, 31 or text                             | Falls back to defaults, no crash                                                                          | Auto + Aside |
| BT-096 | AC-50 | Happy      | Same device                                        | Play three turns; rename to Vietnamese text and emoji              | Name, group and control follow the turn                                                                   | Aside        |
| BT-097 | AC-50 | Boundary   | Names in en, vi, ja                                | Empty, spaces, 1, 24, 25 and 500 characters, spaces around a name  | Trimmed; 1-24 characters; empty becomes the translated Player 1 or Player 2; layout intact                | Auto + Aside |
| BT-098 | AC-51 | Happy      | Local match                                        | Reload while aiming, with ball in hand, during a shot              | Last settled state restored; the shot replays to the same result                                          | Aside        |
| BT-099 | AC-51 | System     | Storage blocked, full or damaged                   | Play and reload                                                    | Match works; note says it cannot resume                                                                   | Aside        |
| BT-100 | AC-52 | Hard       | Mid-match: aiming, charging, rolling, ball in hand | Rotate 390x844 to 844x390 and back; resize                         | Balls, turn, clock, aim and spin unchanged; a charge is cancelled and nothing fires; charging again works | Aside        |
| BT-101 | AC-84 | Happy      | Lobby                                              | Choose bot, same device, online; use Back; open each link directly | Flow as in the spec; no room code for local modes                                                         | Aside        |
| BT-102 | AC-84 | Regression | Lobby                                              | Open the other eight games                                         | Only modes that exist are offered; create and join still work                                             | Aside        |

### Bot and self-play (starts when BIDA-06 delivers a bot)

| Case   | AC    | Group | Setup                                              | Steps                                                          | Expected                                                                                     | Method                                |
| ------ | ----- | ----- | -------------------------------------------------- | -------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ------------------------------------- |
| BT-103 | AC-53 | Happy | Bot seat                                           | Record actions for one match and replay them through the rules | Same states; no other write path                                                             | Auto                                  |
| BT-104 | AC-54 | Happy | 100 seeded states per level                        | Ask twice                                                      | Same shot                                                                                    | Auto                                  |
| BT-105 | AC-55 | Happy | 200 seeded matches per pairing, alternating breaks | Medium-Easy, Hard-Medium, Hard-Easy                            | At least 65%, 65%, 85%; draws count as not won                                               | Auto, split by pairing and seed range |
| BT-106 | AC-56 | Happy | 200 seeded matches per level against itself        | Run to the end                                                 | No crash, stall or broken rule; at least 98% have a winner; failures saved                   | Auto, split by level and seed range   |
| BT-107 | AC-56 | Hard  | Every saved seed                                   | Replay                                                         | No longer fails                                                                              | Auto                                  |
| BT-108 | AC-57 | Happy | 4x CPU slowdown                                    | Record long tasks for 20 decisions per level                   | Decision within 1.5 s; no task above 50 ms                                                   | Aside                                 |
| BT-109 | AC-57 | Hard  | Bot thinking                                       | Leave the match, surrender, start a rematch                    | Thinking stops; no late shot                                                                 | Aside                                 |
| BT-110 | AC-58 | Happy | Seeded states for every decision type              | Ask the bot                                                    | Always legal                                                                                 | Auto                                  |
| BT-111 | AC-59 | Happy | Easy, 1,000 seeded shots                           | Compare the intended and played shot                           | Angle and power vary; it never selects an illegal first target when a legal one is reachable | Auto                                  |

### Interface, sound, responsive, performance

| Case   | AC    | Group    | Setup                                          | Steps                                                             | Expected                                                                             | Method                                 |
| ------ | ----- | -------- | ---------------------------------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ | -------------------------------------- |
| BT-112 | AC-60 | Happy    | All phases                                     | Read the screen without the rules page                            | Turn, group, balls left, clock, foul and target are clear                            | Aside                                  |
| BT-113 | AC-61 | Happy    | en, vi, ja                                     | Trigger each foul code and each result reason                     | Text in the active language only; no missing key                                     | Auto + Aside                           |
| BT-114 | AC-62 | Happy    | Sound on                                       | Soft and hard contacts; full break                                | Right sound per contact, volume follows speed, limited voices                        | Auto for the plan; listening is manual |
| BT-115 | AC-63 | Happy    | Sound off                                      | Play, reload                                                      | Silent; choice kept                                                                  | Aside                                  |
| BT-116 | AC-64 | Happy    | Reduced motion                                 | Play a shot                                                       | Balls move; decoration does not                                                      | Aside                                  |
| BT-117 | AC-65 | Boundary | 360x640, both themes                           | View in greyscale; measure contrast                               | Solids and stripes distinct; text at least 4.5:1                                     | Aside                                  |
| BT-118 | AC-66 | Happy    | 7 sizes, both table orientations where offered | Run the responsive script during a match                          | No horizontal overflow; table, turn, clock, spin and power visible without scrolling | Aside                                  |
| BT-119 | AC-67 | Happy    | Phone upright, landscape, manual choice        | Open and rotate                                                   | Vertical and horizontal defaults; hint can be dismissed; manual choice wins          | Aside                                  |
| BT-120 | AC-68 | Boundary | Touch sizes                                    | Measure all controls; drag on the table                           | At least 44x44; no page scroll, zoom or selection                                    | Aside                                  |
| BT-121 | AC-69 | Hard     | Phone height changes by 60-100 px              | Resize while aiming                                               | No control hidden; same aim                                                          | Aside, then a real phone               |
| BT-122 | AC-70 | Happy    | 390x844, 4x CPU slowdown, full break           | Record frame times for the whole shot, 5 runs                     | Average at least 55 FPS; 95th percentile at most 20 ms                               | Aside                                  |
| BT-123 | AC-71 | Happy    | Real mid-range phone                           | Play a rack                                                       | Same limits                                                                          | Manual; no phone available yet         |
| BT-124 | AC-72 | Hard     | Aiming, clock running                          | Count table renders and canvas draws for 5 s with a still pointer | No per-frame re-render; no redraw of an unchanged table                              | Aside                                  |
| BT-125 | AC-73 | Hard     | Ten matches in a row                           | Compare listeners, timers and heap after each                     | Stable after the second match                                                        | Aside                                  |

### Online (starts when BIDA-08 delivers the API)

| Case   | AC    | Group      | Setup                             | Steps                                                                                       | Expected                                                                                             | Method                |
| ------ | ----- | ---------- | --------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | --------------------- |
| BT-126 | AC-74 | Happy      | Two seats                         | Send a shot                                                                                 | Server result returned to both                                                                       | API                   |
| BT-127 | AC-74 | Validation | Seat token                        | Add balls, foul, winner or groups to the body; NaN, text or out-of-range angle, power, spin | Extra data never used; bad values get `INVALID_INPUT`                                                | API                   |
| BT-128 | AC-75 | Permission | Two seats and a stranger          | Wrong turn, no token, other seat's token, old version                                       | `NOT_YOUR_TURN`, `INVALID_TOKEN`, `INVALID_TOKEN` or turn error, `VERSION_CONFLICT`; state unchanged | API                   |
| BT-129 | AC-76 | Hard       | One action ID                     | Send it 10 times in parallel; then with another body                                        | Applied once, same responses; `ACTION_ID_REUSED`                                                     | API                   |
| BT-130 | AC-77 | Hard       | Client result altered in the test | Receive the server state                                                                    | Settles on it without an error                                                                       | Two clients           |
| BT-131 | AC-78 | System     | Every phase                       | Reload and reconnect                                                                        | Seat, phase, ball in hand, groups, clock, result restored                                            | API + two clients     |
| BT-132 | AC-79 | Permission | Full match                        | Third person joins, then acts                                                               | `MATCH_FULL`, can watch, actions rejected                                                            | API + Aside           |
| BT-133 | AC-80 | System     | Active client closed              | Let the clock expire; request twice at the deadline                                         | Exactly one foul                                                                                     | API                   |
| BT-134 | AC-81 | Boundary   | Opponent absent                   | Claim at 59 s, 60 s, and after a return at 58 s                                             | Refused; accepted; refused                                                                           | API with a fake clock |
| BT-135 | AC-82 | System     | Realtime blocked                  | Play three turns                                                                            | Polling keeps up; limited-connection notice shown                                                    | Two clients           |

### Added for the corrected spec, 2026-12-24

| Case   | AC    | Group      | Setup                                             | Steps                                                                                                      | Expected                                                                                                            | Method             |
| ------ | ----- | ---------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------ |
| BT-136 | AC-03 | Boundary   | Break                                             | Hit the rack so that no ball reaches a cushion                                                             | Not a foul; opponent gets the AC-03 choice                                                                          | Auto               |
| BT-137 | AC-14 | Boundary   | Cue ball restricted to behind the head string     | Let the clock expire                                                                                       | Opponent has ball in hand anywhere                                                                                  | Auto               |
| BT-138 | AC-15 | Permission | Local, same device and online                     | Send a shot from an illegal position in each mode                                                          | Rejected alike; the clock keeps running from the same value                                                         | Auto + API         |
| BT-139 | AC-16 | Hard       | Restricted, wrong group ball behind the line      | Hit it first                                                                                               | One foul, shown as wrong ball                                                                                       | Auto               |
| BT-140 | AC-20 | Hard       | Own balls remain                                  | Pocket the 8-ball early and the cue ball on the same shot; then, group cleared, wrong pocket plus foul     | First shows early 8-ball; second shows the foul                                                                     | Auto               |
| BT-141 | AC-21 | Validation | Call not needed                                   | Send a pocket with the shot                                                                                | Ignored, shot accepted                                                                                              | Auto               |
| BT-142 | AC-22 | Hard       | 19 dry turns                                      | 20th: a weak break; a foul that pockets an object ball; a visit ended by the clock; a visit of three shots | Replay without the AC-03 choice; counter resets; counts as dry; counts as one                                       | Auto               |
| BT-143 | AC-23 | Hard       | Re-rack or passed break before the match ends     | Rematch; then both players ask at once                                                                     | The player who did not actually break last breaks; two requests start one rematch                                   | Auto + two clients |
| BT-144 | AC-39 | Boundary   | Mouse, 360 and 1920 px wide tables                | Pull sideways only; pull back 60 table units; push forward; release at zero                                | No power; same power at both sizes; power falls; cancelled                                                          | Auto + Aside       |
| BT-145 | AC-49 | Boundary   | Solo setup, no stored choice                      | Read the default; start with each of off, 30, 45, 60, 90 s                                                 | Default 45 s; the clock runs with the chosen time or not at all                                                     | Aside              |
| BT-146 | AC-52 | Hard       | Charging by mouse, touch and Space                | Rotate or resize, then release the input                                                                   | No shot; power zero; next charge starts from zero                                                                   | Auto + Aside       |
| BT-147 | AC-61 | Validation | en, vi, ja                                        | Refused cue-ball position; missing pocket call; every match end reason; another refusal                    | First three show translated text; the last shows nothing and returns to the valid state                             | Auto + Aside       |
| BT-148 | AC-85 | Happy      | `CHOOSING_GROUP`, one ball of each group pocketed | Let the clock expire, for both pocketing orders                                                            | Shooter gets the group of the ball pocketed first and continues; no foul; clock restarts                            | Auto               |
| BT-149 | AC-85 | Happy      | `BREAK_DECISION`                                  | Let the clock expire                                                                                       | Table played as it is by the opponent; no foul; clock restarts                                                      | Auto               |
| BT-150 | AC-85 | Hard       | Both phases                                       | Choice and clock expiry arrive together, in both orders; bot seat                                          | One result only; the later action is rejected                                                                       | Auto               |
| BT-151 | AC-86 | System     | Simulation forced to fail once, then twice        | Play a shot                                                                                                | Once: settled by the second run. Twice: state before the shot returns, player is told, input logged, shooting works | Auto               |
| BT-152 | AC-87 | Happy      | Local match, player and bot turns                 | Hide the tab; open menu, rules, names, surrender; open spin and pocket choice                              | First group pauses clock and bot and continues; spin and pocket choice do not pause                                 | Aside              |
| BT-153 | AC-87 | Regression | Online match                                      | Same                                                                                                       | Never pauses                                                                                                        | Two clients        |
| BT-154 | AC-88 | Happy      | Unfinished local match                            | Start another; open the other mode; finish a match and return; leave                                       | Asks before discarding; asks which to play; not offered again; no confirmation on leaving                           | Aside              |
| BT-155 | AC-88 | Validation | Damaged saved match                               | Open billiards                                                                                             | Discarded with a notice                                                                                             | Auto + Aside       |
| BT-156 | AC-89 | Hard       | Same local match in two tabs                      | Play in one, take over in the other during a shot                                                          | Only one can play; no shot lost                                                                                     | Aside              |
| BT-157 | AC-90 | Happy      | Local match over                                  | One press on rematch, solo and same device                                                                 | Other player breaks; same-device result names the winner                                                            | Aside              |
| BT-158 | AC-91 | System     | Bot search throws; bot never answers              | Wait                                                                                                       | A legal action within 5 s; match continues                                                                          | Auto + Aside       |
| BT-159 | AC-92 | Happy      | Bot turn                                          | Watch; click the table; open the menu                                                                      | Aim and pull-back shown first; table ignores input; menu works                                                      | Aside              |

## 4. Coverage

Numbers are case codes without the `BT-` prefix. Letters give the reason a group has no separate case:

- a: a pure rule or simulation function takes no user input, seat or network. Bad input is covered where it enters (BT cases for AC-12, AC-15, AC-49, AC-74).
- b: no separate limit or combination beyond the listed cases.
- c: covered by the full regression run in section 6.
- d: local mode or display only, so there are no permissions or service to fail.
- e: covered by the shared online permission and failure cases (AC-74 to AC-82).

| AC    | Happy              | Validation | Boundary | Permission | System | Hard          | Regression |
| ----- | ------------------ | ---------- | -------- | ---------- | ------ | ------------- | ---------- |
| AC-01 | 001                | a          | 002      | a          | a      | b             | c          |
| AC-02 | 003                | a          | 004      | a          | a      | b             | c          |
| AC-03 | 005                | a          | 136      | 006        | a      | b             | c          |
| AC-04 | 007                | a          | b        | a          | a      | b             | c          |
| AC-05 | 008                | a          | b        | a          | a      | 009           | c          |
| AC-06 | 010                | a          | b        | a          | a      | b             | c          |
| AC-07 | 011                | a          | b        | a          | a      | 012           | c          |
| AC-08 | 013                | a          | b        | 014        | a      | b             | c          |
| AC-09 | 015                | a          | b        | a          | a      | b             | c          |
| AC-10 | 016                | a          | b        | a          | a      | b             | c          |
| AC-11 | 017                | a          | 018      | a          | a      | 019           | 020        |
| AC-12 | 021, 022, 023, 024 | 026        | 025      | a          | 027    | b             | c          |
| AC-13 | 028                | a          | 029      | a          | a      | 030           | c          |
| AC-14 | 031                | a          | 032, 137 | a          | a      | b             | c          |
| AC-15 | 037                | 038        | 039      | 138        | a      | 040           | c          |
| AC-16 | 033                | a          | 034      | a          | a      | 035, 139      | c          |
| AC-17 | 041                | a          | 042      | a          | a      | 043           | c          |
| AC-18 | 036                | a          | b        | a          | a      | b             | c          |
| AC-19 | 044                | a          | b        | a          | a      | 045           | c          |
| AC-20 | 046, 047           | a          | 050      | a          | a      | 048, 049, 140 | c          |
| AC-21 | 051                | 141        | 052      | a          | a      | b             | c          |
| AC-22 | b                  | a          | 053      | a          | a      | 142           | c          |
| AC-23 | 054, 056           | a          | b        | a          | a      | 055, 057, 143 | c          |
| AC-24 | 058                | a          | b        | a          | a      | 059           | 060        |
| AC-25 | 061                | a          | 062      | a          | a      | b             | c          |
| AC-26 | 063                | a          | b        | a          | a      | 064           | c          |
| AC-27 | 065                | a          | b        | a          | a      | 066           | c          |
| AC-28 | 067                | a          | b        | a          | a      | b             | c          |
| AC-29 | 068                | a          | b        | a          | a      | b             | c          |
| AC-30 | 069                | a          | b        | a          | a      | b             | c          |
| AC-31 | 070                | a          | b        | a          | a      | b             | c          |
| AC-32 | 071                | a          | b        | a          | a      | b             | c          |
| AC-33 | 072                | a          | b        | a          | a      | b             | c          |
| AC-34 | 073                | a          | 074      | a          | a      | b             | c          |
| AC-35 | 075                | a          | b        | a          | a      | 076           | c          |
| AC-36 | 077                | d          | b        | d          | d      | 078           | c          |
| AC-37 | 079                | d          | b        | d          | d      | b             | c          |
| AC-38 | 080                | d          | 081      | d          | d      | b             | c          |
| AC-39 | 082                | d          | 144      | d          | d      | b             | c          |
| AC-40 | 083                | d          | b        | d          | d      | b             | 084        |
| AC-41 | 085                | d          | b        | d          | d      | b             | c          |
| AC-42 | b                  | d          | 086      | d          | d      | b             | c          |
| AC-43 | 087                | d          | b        | d          | d      | b             | c          |
| AC-44 | 088                | d          | b        | d          | d      | b             | c          |
| AC-45 | b                  | d          | b        | d          | d      | 089           | c          |
| AC-46 | b                  | d          | b        | d          | d      | 091           | c          |
| AC-47 | b                  | d          | b        | d          | d      | 092           | c          |
| AC-48 | 093                | d          | b        | d          | d      | b             | c          |
| AC-49 | 094                | 095        | 145      | d          | d      | b             | c          |
| AC-50 | 096                | d          | 097      | d          | d      | b             | c          |
| AC-51 | 098                | d          | b        | d          | 099    | b             | c          |
| AC-52 | b                  | d          | b        | d          | d      | 100, 146      | c          |
| AC-53 | 103                | d          | b        | d          | d      | b             | c          |
| AC-54 | 104                | d          | b        | d          | d      | b             | c          |
| AC-55 | 105                | d          | b        | d          | d      | b             | c          |
| AC-56 | 106                | d          | b        | d          | d      | 107           | c          |
| AC-57 | 108                | d          | b        | d          | d      | 109           | c          |
| AC-58 | 110                | d          | b        | d          | d      | b             | c          |
| AC-59 | 111                | d          | b        | d          | d      | b             | c          |
| AC-60 | 112                | d          | b        | d          | d      | b             | c          |
| AC-61 | 113                | 147        | b        | d          | d      | b             | c          |
| AC-62 | 114                | d          | b        | d          | d      | b             | c          |
| AC-63 | 115                | d          | b        | d          | d      | b             | c          |
| AC-64 | 116                | d          | b        | d          | d      | b             | c          |
| AC-65 | b                  | d          | 117      | d          | d      | b             | c          |
| AC-66 | 118                | d          | b        | d          | d      | b             | c          |
| AC-67 | 119                | d          | b        | d          | d      | b             | c          |
| AC-68 | b                  | d          | 120      | d          | d      | b             | c          |
| AC-69 | b                  | d          | b        | d          | d      | 121           | c          |
| AC-70 | 122                | d          | b        | d          | d      | b             | c          |
| AC-71 | 123                | d          | b        | d          | d      | b             | c          |
| AC-72 | b                  | d          | b        | d          | d      | 124           | c          |
| AC-73 | b                  | d          | b        | d          | d      | 125           | c          |
| AC-74 | 126                | 127        | b        | e          | e      | b             | c          |
| AC-75 | b                  | e          | b        | 128        | e      | b             | c          |
| AC-76 | b                  | e          | b        | e          | e      | 129           | c          |
| AC-77 | b                  | e          | b        | e          | e      | 130           | c          |
| AC-78 | b                  | e          | b        | e          | 131    | b             | c          |
| AC-79 | b                  | e          | b        | 132        | e      | b             | c          |
| AC-80 | b                  | e          | b        | e          | 133    | b             | c          |
| AC-81 | b                  | e          | 134      | e          | e      | b             | c          |
| AC-82 | b                  | e          | b        | e          | 135    | b             | c          |
| AC-83 | 090                | d          | b        | d          | d      | b             | c          |
| AC-84 | 101                | d          | b        | d          | d      | b             | 102        |
| AC-85 | 148, 149           | a          | b        | a          | a      | 150           | c          |
| AC-86 | b                  | a          | b        | a          | 151    | b             | c          |
| AC-87 | 152                | d          | b        | d          | d      | b             | 153        |
| AC-88 | 154                | 155        | b        | d          | d      | b             | c          |
| AC-89 | b                  | d          | b        | d          | d      | 156           | c          |
| AC-90 | 157                | d          | b        | d          | d      | b             | c          |
| AC-91 | b                  | d          | b        | d          | 158    | b             | c          |
| AC-92 | 159                | d          | b        | d          | d      | b             | c          |

An AC with "b" under Happy is covered by its listed boundary, hard or permission cases, because the criterion itself describes a limit or an interruption.

## 5. Whole-match runs

1. One full match by mouse on a desktop size and one by touch on an upright phone size, each ending with the 8-ball.
2. One same-device match with a rotation on every fifth turn.
3. One match per bot level, once a bot exists.
4. One two-client match with a reload by each side, on the local transport.
5. Thirty minutes of free play trying to break the game. The report lists what was tried.

## 6. Regression after each billiards change

- Full `bun test`, lint, type check including test files, and build, compared with `qa-baseline.md`.
- The other eight games open, because the lobby, `GameStage`, `useGameRoom` and the timer are shared.
- A fixed defect keeps a test that failed before the fix.

## 7. Entry conditions

| Cases                  | Can start when                                                |
| ---------------------- | ------------------------------------------------------------- |
| Rules and simulation   | BIDA-01 and BIDA-02 are handed over                           |
| Input and refresh rate | BIDA-03 and BIDA-04 are handed over                           |
| Modes                  | BIDA-05 is handed over                                        |
| Bot and self-play      | BIDA-06 is handed over                                        |
| Online                 | BIDA-08 is handed over; real Supabase still needs credentials |
| Real phone             | A device is available                                         |

## 8. Changes

Case codes are stable. New cases take the next number.

| Date       | Change                                                                                                                                                                       |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-12-24 | First version, BT-001 to BT-135                                                                                                                                              |
| 2026-12-24 | The BA answered all five questions. Changed: BT-026, 033, 036, 038, 039, 053, 082, 094, 095, 097, 100. Added: BT-136 to BT-159 for the corrected criteria and AC-85 to AC-92 |
