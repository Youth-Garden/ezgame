# API: Online Billiards

Status: draft for FE, BE and QA comment before BIDA-08 starts. Nothing here exists yet.

## Principles

- The server owns state and time. It runs the same pure rules and engine as the client.
- Clients send intentions and display the returned state.
- A realtime message only says that a new version exists. It never carries authority. Clients also poll `GET` every 2 s when realtime is unavailable, and every 10 s otherwise.
- Storage sits behind a `MatchStore` interface with an atomic compare-and-set on `version`. The first adapter is in memory and supports **one server process only**; matches are lost on restart.

## Common

Base path `/api/bida/matches`. JSON in and out. Seats are `HOST` and `GUEST`.

Seat authentication: `Authorization: Bearer <playerToken>`. The token is random (at least 128 bits), returned once on create or join, kept in sessionStorage, stored hashed on the server, and never placed in a URL, a log or a realtime message.

Success: `{ "success": true, ... }`. Failure: `{ "success": false, "error": { "code": "...", "message": "..." } }`. The client translates `code`.

Every action has `actionId` (UUID) and `expectedVersion` (integer >= 0). Repeating an accepted `actionId` with the same body returns the original response. The same ID with a different body returns `ACTION_ID_REUSED`.

| HTTP | Code | When | Client shows |
|---|---|---|---|
| 400 | `INVALID_INPUT` | Missing, wrong type, not finite, out of range | Generic error, resync |
| 401 | `INVALID_TOKEN` | Missing or unknown token on an action | Rejoin or watch |
| 403 | `NOT_YOUR_TURN` | Valid seat, wrong turn | Resync quietly |
| 404 | `MATCH_NOT_FOUND` | Unknown or expired | Create a new match |
| 409 | `VERSION_CONFLICT` | `expectedVersion` is old; includes the current `match` | Replace local state |
| 409 | `ACTION_ID_REUSED` | Same ID, different body | Generic error, resync |
| 409 | `MATCH_FULL` | Both seats taken | Offer to watch |
| 422 | `ILLEGAL_ACTION` | Not allowed in this phase, or illegal placement; includes `reason`. State, `version` and clock are unchanged, and it is never a foul | Specific message |
| 429 | `RATE_LIMITED` | More than 10 actions in 10 s per seat | Wait and retry |
| 500 | `INTERNAL` | Unexpected | Retry |

### Match object

| Field | Type | Notes |
|---|---|---|
| `code` | string | 6 characters, same alphabet as rooms |
| `version` | integer | Increases by 1 per accepted action or timeout |
| `status` | `WAITING`, `PLAYING`, `FINISHED` | |
| `phase` | phase enum from the spec | |
| `ballInHand` | `NONE`, `BEHIND_HEAD_STRING`, `ANYWHERE` | |
| `turn`, `breaker` | seat | |
| `groups` | `{ HOST, GUEST }`, each `SOLIDS`, `STRIPES` or null | |
| `balls` | array of 16 `{ id, x, y, pocketed }` | Table units |
| `calledPocket` | pocket ID or null | `TL`, `TC`, `TR`, `BL`, `BC`, `BR` |
| `lastShot` | `{ shotId, input, startBalls, report, foulCode }` or null | Lets clients replay the shot |
| `result` | `{ winner, reason }` or null | `winner` is null for a draw |
| `players` | `{ HOST, GUEST }` with `name`, `avatarSeed`, `avatarStyle`, `connected` | Never tokens |
| `options` | `{ shotClockSeconds, callEightPocket }` | |
| `deadlineAt`, `serverTime` | ISO time | `deadlineAt` is null when no clock runs |
| `rematch` | `{ requestedBy }` or null | |

## POST /api/bida/matches

- Permission: anyone. Limit: 10 per minute per address.
- Request: `player` (required: `name` 1-24 characters after trimming, `avatarSeed` up to 64, `avatarStyle` from the known list); `options.shotClockSeconds` one of 30, 45, 60, 90, default 45 (no "off" online, so a present but idle player cannot stall a match); `options.callEightPocket` boolean, default true.
- Response 201: `{ success, match, seat: "HOST", playerToken }`.
- Errors: `INVALID_INPUT`, `RATE_LIMITED`.

## POST /api/bida/matches/{code}/join

- Permission: anyone. A valid token returns the existing seat instead of taking a new one.
- Request: `player` as above.
- Response 200: `{ success, match, seat: "GUEST", playerToken }`. The match starts when the guest joins. `playerToken` is omitted for a returning player.
- Errors: `INVALID_INPUT`, `MATCH_NOT_FOUND`, `MATCH_FULL`.

## GET /api/bida/matches/{code}

- Permission: anyone with the code. A token marks that seat as connected.
- Query: `sinceVersion` integer, optional.
- Response 200: `{ success, match }`, or 204 when `sinceVersion` is current. Expired clocks are applied before responding.
- Errors: `INVALID_INPUT`, `MATCH_NOT_FOUND`.

## POST /api/bida/matches/{code}/actions

- Permission: a seat token. Turn is required except for `SURRENDER`, `CLAIM_ABANDONED`, `REMATCH_REQUEST` and `REMATCH_ACCEPT`.
- Request: `actionId`, `expectedVersion`, `type`, and the fields below.
- Response 200: `{ success, match }`.
- Errors: all in the common table except `MATCH_FULL`.

| Type | Fields | Allowed when |
|---|---|---|
| `SHOOT` | `angle` finite radians, normalised by the server; `power` above 0 to 100; `spinX`, `spinY` with length at most 1; `cueBall` `{ x, y }` only with ball in hand; `calledPocket` when required, ignored when not; an unknown pocket ID is `INVALID_INPUT` | `BREAK`, `AIMING`, `BALL_IN_HAND` |
| `CHOOSE_GROUP` | `group` | `CHOOSING_GROUP` |
| `BREAK_DECISION` | `choice`: `PLAY_ON` or `RERACK` | `BREAK_DECISION`, by the player offered the choice |
| `SURRENDER` | - | `PLAYING` |
| `CLAIM_ABANDONED` | - | Opponent absent for 60 s |
| `REMATCH_REQUEST` | - | `FINISHED` |
| `REMATCH_ACCEPT` | - | `FINISHED`, after a request by the other seat |

Cue-ball placement travels with the shot, so moving the ball during aiming is a local preview only.

## Realtime notice

Existing channel `room-<CODE>`, event `{ type: "BIDA_VERSION", payload: { version } }`, sent by the client whose action was accepted. Receivers call `GET`. False notices can only cause an extra read.

## Limits and expiry

- Request body at most 4 KB.
- Waiting matches expire after 30 minutes; other matches 2 hours after the last action.
- One shot simulates at most 20 s of table time. Reaching the limit is logged with its input and returns `INTERNAL` without changing state.

## Open for technical comment

- BE: confirm that the in-memory store survives development reloads.
- BE and GAME: check whether the server runtime and the target browsers give identical shots. The design tolerates a difference (AC-77), but large ones would be visible.
- A production host with several instances needs a persistent adapter. No database exists, so choosing one needs the owner.

## Changes

| Date | Change | Tell |
|---|---|---|
| 2026-12-24 | First draft | FE, BE, QA, GAME |
| 2026-12-24 | Shot clock off removed online; illegal placement is a rejection, not a foul | FE, BE, QA, GAME |
| 2026-12-24 | A pocket sent without need is ignored | BE, GAME |
