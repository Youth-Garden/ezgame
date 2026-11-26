# Chess (Quốc Tế) Technical Specification & Rules

## Overview

Chess is a strategic two-player board game played on an 8x8 checkered grid containing 64 squares alternating in light and dark colors.

## Pieces & Setup

Each side begins with 16 pieces:

- 1 King (Vua)
- 1 Queen (Hậu)
- 2 Rooks (Xe)
- 2 Bishops (Tượng)
- 2 Knights (Mã)
- 8 Pawns (Tốt)

## Movement & Special Rules

1. **King**: Moves 1 square in any direction.
2. **Queen**: Moves any number of squares along ranks, files, or diagonals.
3. **Rook**: Moves any number of squares along ranks or files.
4. **Bishop**: Moves any number of squares diagonally.
5. **Knight**: Moves in an L-shape (2 squares in one direction, then 1 square perpendicular). The only piece that can jump over others.
6. **Pawn**: Moves forward 1 square (or 2 squares on initial move). Captures 1 square diagonally forward.
   - **En Passant**: A special pawn capture immediately after an enemy pawn moves 2 squares forward past an adjacent pawn.
   - **Promotion**: When a pawn reaches the eighth rank, it must immediately be promoted to a Queen, Rook, Bishop, or Knight.
   - **Castling (Nhập thành)**: A special joint move of King and Rook under strict conditions (unmoved pieces, open path, no squares under check).

## Win & Draw Conditions

- **Checkmate (Chiếu bí)**: The King is in check and has no legal escape moves -> Win for attacking player.
- **Stalemate (Hòa vô đường cùng)**: Active player has no legal moves and their King is not in check -> Draw.
- **Draw by Agreement or 50-move Rule**: Automatically detectable by engine.
