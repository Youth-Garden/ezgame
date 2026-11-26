# Animal Chess (Jungle / Dou Shou Qi) Technical Specification & Rules

## Overview

Animal Chess is a traditional strategy board game played on a 7x9 grid. The board features special terrain including two 2x3 River areas, 3 Trap squares around each player's Den, and 1 central Den per side.

## Piece Hierarchy & Ranks

Animals are ranked from strongest (Rank 8) to weakest (Rank 1):

1. **Elephant (Rank 8)**: Captures Ranks 2-8. Cannot capture Rat.
2. **Lion (Rank 7)**: Captures Ranks 1-7. Can leap across the river vertically or horizontally.
3. **Tiger (Rank 6)**: Captures Ranks 1-6. Can leap across the river vertically or horizontally.
4. **Leopard (Rank 5)**: Captures Ranks 1-5.
5. **Dog (Rank 4)**: Captures Ranks 1-4.
6. **Wolf (Rank 3)**: Captures Ranks 1-3.
7. **Cat (Rank 2)**: Captures Ranks 1-2.
8. **Rat (Rank 1)**: Captures Elephant on land, captures opposing Rat. Can swim inside river squares.

## Special Terrains

- **River**: Only the Rat can enter the river. A Rat inside the river cannot capture an Elephant on land. Lions and Tigers can leap across the river as long as no Rat is blocking the path in the water.
- **Trap**: When an animal enters an opponent's trap square, its rank is temporarily reduced to 0. Any opponent piece can capture it while trapped.
- **Den**: The primary objective. Entering the opponent's Den wins the game immediately. Pieces cannot enter their own Den.

## Board & Piece Presentation Standards

- **Outer Foliage Frame Isolation**: Decorative jungle border strips and corner leaf clusters are confined strictly to the outer frame layer beneath the inner 7x9 playing field (`z-10`), keeping 100% of edge cells (columns 0 and 6, rows 0 and 8) unobstructed and clickable.
- **Top-Down 2.5D Trap & Den Tiles**: Trap (`terrain-trap.png`) and Den (`terrain-shrine.png` foundation with `terrain-den-blue.png` and `terrain-den-red.png` team markers) assets use a direct overhead top-down frontal 2.5D perspective centered symmetrically within their 7x9 grid cells (`p-1 w-full h-full object-contain`).
- **Localized Piece Tokens**: Each piece renders with a distinct Blue or Red circular base pedestal, a compact circular rank badge (`1` to `8`), and a confined single-language localized animal label sourced from `useTranslations("game")`.
