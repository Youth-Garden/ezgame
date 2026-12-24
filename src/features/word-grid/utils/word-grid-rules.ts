import { WordGridCell } from "../types";
import { PlayerRole } from "@/shared/types/room";
import { getEnglishWordTrie } from "@/shared/lib/word-trie";

// Letter distribution frequency tailored for English word formation
const LETTER_POOL =
  "EEEEEEEEAAAAAIIIIIINNNNNOOOOORRRRSTTTTDDLLGGMBBCDFHJKMPQUVWXYZ";

export function generateRandomWordGrid(size: number = 5): WordGridCell[][] {
  const grid: WordGridCell[][] = [];
  for (let r = 0; r < size; r++) {
    const row: WordGridCell[] = [];
    for (let c = 0; c < size; c++) {
      const randomIndex = Math.floor(Math.random() * LETTER_POOL.length);
      row.push({
        row: r,
        col: c,
        letter: LETTER_POOL[randomIndex],
        owner: null,
      });
    }
    grid.push(row);
  }
  return grid;
}

/**
 * Checks whether coordinate B is an adjacent neighbor (including diagonal) to coordinate A
 */
export function isAdjacentCell(
  r1: number,
  c1: number,
  r2: number,
  c2: number,
): boolean {
  const dr = Math.abs(r1 - r2);
  const dc = Math.abs(c1 - c2);
  return dr <= 1 && dc <= 1 && !(dr === 0 && dc === 0);
}

/**
 * Validates path of letters and claims cells for the active player if legal
 */
export function evaluateGridWord(
  grid: WordGridCell[][],
  path: Array<{ row: number; col: number }>,
  player: PlayerRole.HOST | PlayerRole.GUEST,
  claimedWords: Set<string>,
  minWordLength: number = 3,
): { isValid: boolean; word: string; points: number } {
  if (path.length < minWordLength) {
    return { isValid: false, word: "", points: 0 };
  }

  // Verify path adjacency & unique tiles
  const visited = new Set<string>();
  let word = "";

  for (let i = 0; i < path.length; i++) {
    const { row, col } = path[i];
    const key = `${row}-${col}`;
    if (visited.has(key)) {
      return { isValid: false, word: "", points: 0 };
    }
    visited.add(key);

    if (i > 0) {
      const prev = path[i - 1];
      if (!isAdjacentCell(prev.row, prev.col, row, col)) {
        return { isValid: false, word: "", points: 0 };
      }
    }

    word += grid[row][col].letter;
  }

  const cleanWord = word.toLowerCase();
  if (claimedWords.has(cleanWord)) {
    return { isValid: false, word: cleanWord, points: 0 };
  }

  const trie = getEnglishWordTrie();
  if (!trie.hasWord(cleanWord)) {
    return { isValid: false, word: cleanWord, points: 0 };
  }

  // Claim tiles on the grid
  path.forEach(({ row, col }) => {
    grid[row][col].owner = player;
  });

  const points = word.length * 10;
  return { isValid: true, word: cleanWord, points };
}
