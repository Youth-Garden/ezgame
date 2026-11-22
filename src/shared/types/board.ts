/**
 * Standard 2D grid coordinates for board games.
 */
export interface BoardPosition {
  row: number;
  col: number;
}

/**
 * Generic piece contract representing a game piece on a board.
 */
export interface BasePiece<TColor = string, TType = string> {
  id?: string;
  color: TColor;
  type: TType;
}

/**
 * Standard move action contract across board games.
 */
export interface BaseBoardMove<
  TPos = BoardPosition,
  TPiece = BasePiece
> {
  from: TPos;
  to: TPos;
  piece: TPiece;
  captured?: TPiece | null;
}

/**
 * Base props interface for board UI components.
 */
export interface BaseGameBoardProps<
  TBoard,
  TPos = BoardPosition,
  TMove = BaseBoardMove<TPos>
> {
  board: TBoard;
  lastMove?: TMove | null;
  disabled?: boolean;
}
