# Xiangqi (Chinese Chess) Technical Specification & Game Rules

## Overview

Xiangqi is a two-player strategy board game representing a battle between two armies across the Chu-Han River (楚河 / 漢界). The game is played on a 9x10 grid with intersecting lines.

## Players & Pieces

- **Red (先手 - Moves First)**: General (帥), Advisors (仕), Elephants (相), Horses (傌), Chariots (俥), Cannons (炮), Soldiers (兵).
- **Black (後手 - Moves Second)**: General (將), Advisors (士), Elephants (象), Horses (馬), Chariots (車), Cannons (砲), Soldiers (卒).

## Piece Movement Rules

1. **General (帥 / 將)**: Moves 1 step orthogonally within the 3x3 Palace. Cannot leave the Palace.
2. **Advisor (仕 / 士)**: Moves 1 step diagonally within the 3x3 Palace.
3. **Elephant (相 / 象)**: Moves exactly 2 steps diagonally. Cannot cross the central river. Blocked if another piece occupies the intervening diagonal intersection (elephant eye block).
4. **Horse (傌 / 馬)**: Moves in an L-shape (1 orthogonal step followed by 1 diagonal step). Blocked if an adjacent orthogonal intersection is occupied (horse leg block).
5. **Chariot (俥 / 車)**: Moves any number of unoccupied intersections orthogonally.
6. **Cannon (炮 / 砲)**: Moves like a Chariot when non-capturing. Must leap over exactly one intervening piece (the screen/platform) to capture an enemy piece.
7. **Soldier (兵 / 卒)**: Moves 1 step forward before crossing the river. After crossing the river, can move 1 step forward or horizontally. Never moves backward.

## Special Rules & Win Conditions

- **Flying General (Lộ mặt tướng)**: The two Generals may never face each other along an open vertical file without any piece in between. Any move creating this situation is strictly illegal.
- **Checkmate (Chiếu bí)**: The opposing General is under check and has no legal escape moves.
- **Stalemate (Vây bí / Hết nước đi)**: A player who has no legal moves on their turn is declared the loser under orthodox Xiangqi rules.
- **Perpetual Check Prohibition**: Repeatedly checking the enemy General without altering move patterns is forbidden.
