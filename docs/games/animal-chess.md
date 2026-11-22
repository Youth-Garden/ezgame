# Animal Chess (Jungle / Dou Shou Qi) Technical Specification & Rules

## Overview
Animal Chess is a traditional strategy board game played on a 7x9 grid. The board features special terrain including two 2x3 River areas, 3 Trap squares around each player's Den, and 1 central Den per side.

## Piece Hierarchy & Ranks
Animals are ranked from strongest (Rank 8) to weakest (Rank 1):
1. **Elephant (Tượng - Rank 8)**: Captures Ranks 2-8. Cannot capture Rat.
2. **Lion (Sư tử - Rank 7)**: Captures Ranks 1-7. Can leap across the river vertically or horizontally.
3. **Tiger (Hổ - Rank 6)**: Captures Ranks 1-6. Can leap across the river vertically or horizontally.
4. **Leopard (Báo - Rank 5)**: Captures Ranks 1-5.
5. **Dog (Chó - Rank 4)**: Captures Ranks 1-4.
6. **Wolf (Sói - Rank 3)**: Captures Ranks 1-3.
7. **Cat (Mèo - Rank 2)**: Captures Ranks 1-2.
8. **Rat (Chuột - Rank 1)**: Captures Elephant on land, captures opposing Rat. Can swim inside river squares.

## Special Terrains
- **River**: Only the Rat can enter the river. A Rat inside the river cannot capture an Elephant on land. Lions and Tigers can leap across the river as long as no Rat is blocking the path in the water.
- **Trap (Bẫy)**: When an animal enters an opponent's trap square, its rank is temporarily reduced to 0. Any opponent piece can capture it while trapped.
- **Den (Hang)**: The primary objective. Entering the opponent's Den wins the game immediately. Pieces cannot enter their own Den.
