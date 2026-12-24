import { CaroPlayer, type BoardState } from "@/features/caro/types";
import { checkWin, createEmptyBoard } from "@/features/caro/utils/check-win";
import { GameWinner } from "@/shared/types";
import type { SelfPlayGame } from "./self-play";

export interface CaroSimState {
  board: BoardState;
  turn: CaroPlayer;
  moveCount: number;
  winner: GameWinner | null;
}

export type CaroSimAction = [row: number, col: number];

const WINNING_LENGTH = 5;
const LINE_STEPS = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/**
 * Second opinion on the result: scans the whole board from every cell instead
 * of only the last move, and shares no code with checkWin.
 */
export function findFiveInARow(board: BoardState): CaroPlayer | null {
  for (let row = 0; row < board.length; row++) {
    for (let col = 0; col < board.length; col++) {
      const owner = board[row][col];
      if (!owner) continue;
      const hasLine = LINE_STEPS.some(([rowStep, colStep]) => {
        let length = 1;
        while (
          length < WINNING_LENGTH &&
          board[row + rowStep * length]?.[col + colStep * length] === owner
        ) {
          length++;
        }
        return length === WINNING_LENGTH;
      });
      if (hasLine) return owner;
    }
  }
  return null;
}

function expectedWinner(state: CaroSimState): GameWinner | null {
  const owner = findFiveInARow(state.board);
  if (owner === CaroPlayer.X) return GameWinner.HOST;
  if (owner === CaroPlayer.O) return GameWinner.GUEST;
  return state.board.every((cells) => cells.every(Boolean))
    ? GameWinner.DRAW
    : null;
}

function touchesPiece(board: BoardState, [row, col]: CaroSimAction): boolean {
  for (let nearRow = row - 1; nearRow <= row + 1; nearRow++) {
    for (let nearCol = col - 1; nearCol <= col + 1; nearCol++) {
      if (board[nearRow]?.[nearCol]) return true;
    }
  }
  return false;
}

/**
 * Only checkWin is product code here. Turn order and move legality live inside
 * the useCaroGame hook, so `apply` restates them and does not test the hook.
 */
export function createCaroSelfPlay(
  boardSize: number,
): SelfPlayGame<CaroSimState, CaroSimAction> {
  return {
    name: `caro-${boardSize}`,
    maxTurns: boardSize * boardSize,

    createState: () => ({
      board: createEmptyBoard(boardSize),
      turn: CaroPlayer.X,
      moveCount: 0,
      winner: null,
    }),

    legalActions: (state) =>
      state.board.flatMap((cells, row) =>
        cells.flatMap((cell, col): CaroSimAction[] =>
          cell === null ? [[row, col]] : [],
        ),
      ),

    chooseAction: (state, actions, rng) => {
      const nearby = actions.filter((action) =>
        touchesPiece(state.board, action),
      );
      const shouldStayClose = nearby.length > 0 && rng.next() < 0.8;
      return rng.pick(shouldStayClose ? nearby : actions);
    },

    apply: (state, [row, col]) => {
      const board = state.board.map((cells) => [...cells]);
      board[row][col] = state.turn;
      const moveCount = state.moveCount + 1;
      return {
        board,
        moveCount,
        winner: checkWin(board, row, col, state.turn, moveCount).winner,
        turn: state.turn === CaroPlayer.X ? CaroPlayer.O : CaroPlayer.X,
      };
    },

    result: (state) => state.winner,

    check: (_before, [row, col], after) => {
      const expected = expectedWinner(after);
      if (after.winner !== expected) {
        throw new Error(
          `checkWin returned ${after.winner} at ${row},${col}; full scan found ${expected}`,
        );
      }
    },
  };
}
