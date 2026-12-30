# System Architecture Specification

## 1. Architectural Overview

EzGame is a real-time, zero-authentication multiplayer casual gaming web platform. The platform operates on a decentralized room paradigm where users create match rooms, share invite links, and engage in turn-based or physics-based matches instantly in their browsers.

### Technology Stack

- Runtime and Package Manager: Bun
- Framework: Next.js (App Router, React 19)
- Language: TypeScript (Strict mode enabled, no raw strings for defined domains)
- State Management: Zustand (with local persistence for player identity)
- Styling: Tailwind CSS, CSS Custom Properties
- Real-Time Messaging: Supabase Broadcast and Presence channels (WebSocket)
- Physics Engine: Matter.js (Billiards simulation)
- Rule Engines: chess.js (Chess), custom deterministic rule evaluators (Caro, Xiangqi, Animal Chess)
- Internationalization: next-intl (English, Vietnamese, Japanese)

---

## 2. Layered Architecture & Module Separation

EzGame enforces Feature-Sliced Design (FSD) to isolate game domains and maintain low coupling:

```mermaid
flowchart TD
    AppLayer["src/app/ (Route Endpoints - Ultra Minimal)"]
    FeaturesLayer["src/features/ (Domain Specific Modules)"]
    SharedLayer["src/shared/ (Design System, Realtime, Stores, Audio)"]
    BackendLayer["Realtime Layer (Supabase WebSocket / REST)"]

    AppLayer --> FeaturesLayer
    FeaturesLayer --> SharedLayer
    SharedLayer --> BackendLayer
```

### Module Boundary Rules

1. `src/features/[game]/` owns all UI components, game-specific hooks, domain types, and pure rule checkers for that specific game.
2. Cross-module imports between different game modules are strictly forbidden (e.g. `src/features/chess` must not import from `src/features/caro`).
3. Shared utilities, global layout wrappers, and design system components reside exclusively in `src/shared/`.
4. Page files in `src/app/` must be single-line re-exports of Page components from `src/features/[game]/pages/`.

---

## 3. Realtime Synchronization Architecture

Match synchronization runs over a unified `RoomChannel` transport abstraction (`src/shared/lib/realtime/`):

- **Transport Selection (`selectTransport`)**: Decided once per page load.
  - `SUPABASE`: Used whenever `isSupabaseConfigured()` is true. A Supabase failure never falls back to `LOCAL`; it stays on `SUPABASE`, shows a "Reconnecting" state, and retries.
  - `LOCAL`: Used when Supabase is not configured and `BroadcastChannel` is available. Connects tabs within one browser profile on the same origin, using `HELLO`, `PRESENCE`, `PING`/`PONG`, `ID_TAKEN`, `BYE`, and `EVENT` messages on channel `room-<CODE>`.
  - `NONE`: Used when neither Supabase nor `BroadcastChannel` is available; `send` resolves to `false` and the UI displays an unavailable notice with a lobby button.
- **Deterministic Room Seats (`computeRoomSeats`)**: Every client in a two-player game derives seats from the same peer list. Explicit `?role=SPECTATOR` visitors never take a seat; seated players in an active match hold their opponent's seat across reloads; third visitors become spectators without disturbing the match.
- **Duplicated Tab Recovery**: When a duplicated tab copies `sessionStorage`, the existing tab detects the duplicate `client_id` via distinct in-memory `connectionId` values and sends `ID_TAKEN`. The newcomer renews its `client_id`, clears the copied `role_<CODE>`, and rejoins.

```mermaid
sequenceDiagram
    participant Player1 as Player X (Host)
    participant Channel as RoomChannel (Supabase or Local BroadcastChannel)
    participant Player2 as Player O (Peer)

    Note over Player1,Player2: Room Presence & Deterministic Seat Handshake
    Player1->>Channel: Join (ClientId, Requested Role, Profile)
    Player2->>Channel: Join (ClientId, Requested Role, Profile)
    Channel-->>Player1: Peers Sync (computeRoomSeats -> Opponent Online)
    Channel-->>Player2: Peers Sync (computeRoomSeats -> Opponent Online)

    Note over Player1,Player2: Authoritative State Handshake
    Player2->>Channel: REQUEST_ROOM_SYNC
    Channel-->>Player1: Forward REQUEST_ROOM_SYNC
    Player1->>Channel: RESPONSE_[GAME]_SYNC (Authoritative Board Snapshot)
    Channel-->>Player2: Forward Snapshot (Hydrate State)

    Note over Player1,Player2: Turn Execution
    Player1->>Channel: GAME_MOVE (Action payload + Timestamp)
    Channel-->>Player2: Apply Move & Restart Turn Timer
```

### Protocol Resilience Strategy

1. Debounced Presence Disconnect: A 4-second grace period prevents layout flickering during minor network jitter or page reloads (F5), followed by a 15-second disconnect grace before declaring a forfeit win.
2. Hidden-Tab Liveness: In `LOCAL` mode, only visible tabs prune silent peers (after 3 missed 2-second pings), while hidden tabs still answer `PING` with `PONG` from the message handler so neither side appears offline.
3. Authoritative Re-sync: Reconnecting peers broadcast `REQUEST_ROOM_SYNC`. The active peer replies with an immutable snapshot, ensuring game continuity.
4. Turn Timer Fallback: If a client experiences a timeout, the active client broadcasts `GAME_TIMEOUT_PASS_TURN` to maintain synchronized progression.
