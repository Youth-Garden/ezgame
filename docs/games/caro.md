# Caro (Gomoku) Technical Specification & Game Rules

## Overview

Caro (also known as Gomoku or Five in a Row) is a classic two-player strategy board game. In EzGame, it is played on a standard 15x15 or 19x19 wooden grid where players alternate placing pieces with the objective of creating an unbroken line of five pieces.

## Players & Roles

- **Player X (First Player / Host)**: Moves first. Uses Blue X marks.
- **Player O (Second Player / Guest)**: Moves second. Uses Rose Pink O marks.
- **Spectators**: Can observe the game in real time without interaction capabilities.

## Game Rules & Win Conditions

1. **Move Execution**: Players take turns placing one mark on any empty intersection or grid cell of the board.
2. **Win Condition**: The first player to form an unbroken horizontal, vertical, or diagonal chain of five consecutive stones immediately wins the match.
3. **Blocked Ends Rule**: A consecutive 5-in-a-row line wins even if both outer ends are blocked by opponent pieces.
4. **Draw Condition**: If all cells (e.g. 225 cells on a 15x15 board) are filled and neither player has achieved 5-in-a-row, the game concludes in a Draw.
5. **Turn Timer**: Configurable between 15, 30, 45, or 60 seconds. When timer runs out without a move, the turn automatically passes to the opponent.

## Realtime Architecture

- **Event Types**:
  - `GAME_MOVE`: Sends `{ row, col, player, timestamp }`.
  - `GAME_TIMEOUT_PASS_TURN`: Passes turn to opponent upon timeout.
  - `PLAYER_SURRENDER`: Concedes the match and awards victory to the active opponent.
  - `REQUEST_ROOM_SYNC` & `RESPONSE_CARO_SYNC`: Full board synchronization upon reconnection or refresh.
- **Board Engine Validation**: Pure deterministic evaluation located at `src/features/caro/utils/check-win.ts`.
