import { PlayerRole, GameWinner } from "@/shared/types/room";

export interface WordGridCell {
  row: number;
  col: number;
  letter: string;
  owner: PlayerRole.X | PlayerRole.O | null;
}

export interface WordGridGameState {
  grid: WordGridCell[][];
  selectedPath: Array<{ row: number; col: number }>;
  claimedWords: Array<{ word: string; player: PlayerRole.X | PlayerRole.O }>;
  scores: Record<PlayerRole.X | PlayerRole.O, number>;
  winner: GameWinner | null;
}

export interface WordGridConfig {
  title: string;
  defaultRoomCode: string;
  gridSize: number;
  turnDuration: number;
  minWordLength: number;
}
