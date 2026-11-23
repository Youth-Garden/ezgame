# Feature Specification: Werewolf (Ma Sói) Multiplayer Party Board Game

## 1. Overview and Business Objectives
- Purpose: Expand EzGame from 1v1 turn-based duels into a scalable, real-time multiplayer party board game platform (4 to 12 players per room). The initial party game to spearhead this expansion is Werewolf (Ma Sói) - a social deduction game consisting of Night action phases, Day discussion phases, and Voting execution phases.
- Target Audience: Group gaming, office teams, party lobbies, and casual online friends (4 to 12 concurrent players).
- Estimated Scope: Large (State machine architecture transition from 2-player duel rooms to multi-player role assignments, phased turn timers, secretive night channels, and quorum voting mechanisms).

## 2. Resource and Prerequisite Checklist
- External Libraries: Standard Supabase Realtime Channels (presence + broadcast), Web Audio API for phase transition soundscapes.
- Static Assets:
  - Role Avatar Tokens (SVG / PNG): Werewolf, Villager, Seer, Bodyguard, Witch, Hunter.
  - Atmosphere Audio: Night fall ambient loop, Morning rooster call, Execution bell toll, Night death notification.
  - Phase Background Themes: Night village canopy, Daytime town square wooden gallows.
- Translation Keys:
  - `messages/en.json`, `messages/vi.json`, `messages/ja.json` under `werewolf.*`, `games.werewolf.*`, and `rules.werewolf.*`.
- Data Models & Enums:
  - `GameType.WEREWOLF = "werewolf"`
  - `enum WerewolfRole { VILLAGER = "VILLAGER", WEREWOLF = "WEREWOLF", SEER = "SEER", BODYGUARD = "BODYGUARD", WITCH = "WITCH", HUNTER = "HUNTER" }`
  - `enum WerewolfPhase { LOBBY = "LOBBY", NIGHT = "NIGHT", DAY_DISCUSSION = "DAY_DISCUSSION", VOTING = "VOTING", GAME_OVER = "GAME_OVER" }`
  - `enum WerewolfNightStep { WEREWOLVES = "WEREWOLVES", SEER = "SEER", BODYGUARD = "BODYGUARD", WITCH = "WITCH" }`
  - `enum PlayerLivingStatus { ALIVE = "ALIVE", ELIMINATED = "ELIMINATED" }`
- Realtime Event Types:
  - `WEREWOLF_ROLE_ASSIGNED` (Targeted peer dispatch)
  - `WEREWOLF_PHASE_CHANGED`
  - `WEREWOLF_NIGHT_ACTION` (Encrypted / Secret channel payload)
  - `WEREWOLF_DAY_VOTE`
  - `WEREWOLF_PLAYER_ELIMINATED`
  - `WEREWOLF_CHAT_MESSAGE` (Night wolf chat vs. Day public chat)
- Routes:
  - `RouteEnum.PLAY_WEREWOLF = "/play/werewolf/:code"`

## 3. Game Rules and State Machine

```mermaid
stateDiagram-v2
    [*] --> LobbyWaiting: 4 to 12 players join
    LobbyWaiting --> NightPhase: Host clicks Start Game
    state NightPhase {
        [*] --> BodyguardAction: Bodyguard protects a target
        BodyguardAction --> WerewolfAction: Wolves vote kill target
        WerewolfAction --> SeerAction: Seer discovers target role
        SeerAction --> WitchAction: Witch uses save/poison potion
        WitchAction --> DawnResolution: Tally night casualties
    }
    NightPhase --> DayDiscussion: Announce casualties (or safe night)
    DayDiscussion --> VotingPhase: Discussion timer expires
    VotingPhase --> ExecutionResolution: Tally votes
    ExecutionResolution --> CheckVictoryCondition
    state CheckVictoryCondition <<choice>>
    CheckVictoryCondition --> GameOver: All Wolves dead OR Wolves >= Villagers
    CheckVictoryCondition --> NightPhase: Game continues
    GameOver --> [*]
```

### 3.1 Role Setup and Balance
- Minimum 4 Players: 1 Werewolf, 1 Seer, 2 Villagers.
- 6 Players: 2 Werewolves, 1 Seer, 1 Bodyguard, 2 Villagers.
- 8 Players: 2 Werewolves, 1 Seer, 1 Bodyguard, 1 Witch, 3 Villagers.
- 10-12 Players: 3 Werewolves, 1 Seer, 1 Bodyguard, 1 Witch, 1 Hunter, 3-5 Villagers.

### 3.2 Night Phase Rules
- Private Screen Masking: Non-acting players see an ominous sleeping moon animation with soundscape masking.
- Werewolf Pact: Werewolves see each other and share a secret night chat to reach quorum on their target.
- Seer Divination: Seer selects one player to inspect; server returns Good or Werewolf indication.
- Witch Potions: Has 1 healing potion (revive night victim) and 1 poison potion (eliminate extra player) per whole game.

### 3.3 Day Discussion & Voting
- Discussion Phase: Global chat and microphone/text indicators unlocked for all surviving players. Ghost players (eliminated) can observe but cannot chat or vote.
- Voting Execution: Each living player casts one vote. Player with majority votes is executed on the town gallows. If tie, no execution occurs for that day.

### 3.4 Victory Conditions
- Village Victory: All Werewolves are eliminated.
- Werewolf Victory: Werewolves equal or outnumber living Villagers.

## 4. Architectural Breakdown

### 4.1 Feature Directory (`src/features/werewolf/`)
- `components/`:
  - `werewolf-table.tsx`: Circular/oval party seating arrangement displaying 4 to 12 player cards with avatar, status (alive/dead), and vote badges.
  - `werewolf-phase-banner.tsx`: Phase banner (Day / Night step / Voting countdown).
  - `werewolf-action-panel.tsx`: Contextual action panel tailored to the user's secret role (Kill / Inspect / Protect / Potion / Vote).
  - `werewolf-chat-drawer.tsx`: Dual-channel chat (Public Day Chat & Secret Werewolf Night Chat).
  - `werewolf-role-modal.tsx`: Role introduction card presented at start of game.
- `pages/`:
  - `werewolf-play-page.tsx`: Full responsive game room supporting mobile portrait circular layout and desktop wide table.
- `hooks/`:
  - `use-werewolf-game.ts`: Orchestrates role assignment, local action submission, phase transitions, and victory checks.
  - `use-werewolf-realtime.ts`: Handles Supabase Presence list for 4-12 players, secret role broadcasts, and synchronized timers.
- `utils/`:
  - `werewolf-engine.ts`: Pure rule checker, vote tallying, night casualty resolution, and victory validator.
  - `werewolf-engine.test.ts`: Complete unit tests verifying night resolution, ties, and win conditions.
- `types/`:
  - `werewolf.types.ts`: TypeScript enums and interfaces for roles, phases, actions, and player states.

### 4.2 Room Architecture Adaptations
- Multi-Player Presence: Adapt `useGameRoom` to support `maxPlayers: 12` (unlike 2-player duel rooms, `players: Map<string, PlayerProfile>` manages dynamic roster).
- Host Migration: If Host leaves during a game, host privileges automatically transfer to the next connected player in chronological order.

## 5. Step-by-Step Implementation Checklist

- [ ] Phase 1: Specifications & Configuration
  - Register `GameType.WEREWOLF` in `src/shared/types/room.ts`.
  - Add Werewolf configuration in `src/shared/constants/game-config.ts` (`minPlayers: 4`, `maxPlayers: 12`, `timeOptions: [30, 45, 60]`).
  - Add game catalog entry in `src/features/lobby/constants/lobby-config.ts`.
  - Add translation keys for roles, phases, and actions in `messages/{en,vi,ja}.json`.

- [ ] Phase 2: Pure Engine & Unit Tests
  - Implement `src/features/werewolf/utils/werewolf-engine.ts`.
  - Write test suite `src/features/werewolf/utils/werewolf-engine.test.ts` testing role distribution, wolf kill resolution, witch potions, voting tie breakers, and victory checks.

- [ ] Phase 3: UI Components & Responsive Seating Layout
  - Implement `werewolf-table.tsx` with responsive radial/grid seating for 4 to 12 players.
  - Implement night and day atmospheric UI wrappers.
  - Implement contextual action controls (kill selector, vote button, seer result card).

- [ ] Phase 4: Multiplayer Realtime Broadcast & Secret Channels
  - Wire multi-player state synchronization over Supabase Channels.
  - Ensure secret roles are only dispatched to their respective owners to prevent client inspection cheats.

- [ ] Phase 5: Verification & End-to-End Testing
  - Run `bun test` to ensure 100% test pass rate.
  - Verify layout responsiveness across desktop and mobile screens.
