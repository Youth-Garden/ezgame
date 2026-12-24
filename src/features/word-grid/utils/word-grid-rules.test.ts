import { describe, it, expect } from "bun:test";
import {
  generateRandomWordGrid,
  isAdjacentCell,
  evaluateGridWord,
} from "./word-grid-rules";
import { PlayerRole } from "@/shared/types/room";

describe("Word Grid Clash (Boggle/Scrabble Grid) Rules Tests", () => {
  it("should generate a 5x5 grid with valid capital letters", () => {
    const grid = generateRandomWordGrid(5);
    expect(grid.length).toBe(5);
    expect(grid[0].length).toBe(5);
    expect(/^[A-Z]$/.test(grid[0][0].letter)).toBe(true);
    expect(grid[0][0].owner).toBeNull();
  });

  it("should correctly check cell adjacency in 8 directions", () => {
    expect(isAdjacentCell(1, 1, 1, 2)).toBe(true); // Right
    expect(isAdjacentCell(1, 1, 2, 2)).toBe(true); // Diagonal
    expect(isAdjacentCell(1, 1, 1, 1)).toBe(false); // Same cell
    expect(isAdjacentCell(1, 1, 3, 3)).toBe(false); // Too far
  });

  it("should validate and claim words when contiguous and dictionary-valid", () => {
    const grid = generateRandomWordGrid(5);
    // Force specific word on top row: C - A - T
    grid[0][0].letter = "C";
    grid[0][1].letter = "A";
    grid[0][2].letter = "T";

    const path = [
      { row: 0, col: 0 },
      { row: 0, col: 1 },
      { row: 0, col: 2 },
    ];

    const result = evaluateGridWord(grid, path, PlayerRole.HOST, new Set(), 3);
    expect(result.isValid).toBe(true);
    expect(result.word).toBe("cat");
    expect(result.points).toBe(30);

    // Tiles claimed by Player X
    expect(grid[0][0].owner).toBe(PlayerRole.HOST);
    expect(grid[0][1].owner).toBe(PlayerRole.HOST);
    expect(grid[0][2].owner).toBe(PlayerRole.HOST);
  });
});
