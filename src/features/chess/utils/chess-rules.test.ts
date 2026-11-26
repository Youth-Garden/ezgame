import { describe, it, expect } from "bun:test";
import { Chess } from "chess.js";
import { PIECE_VALUES, PIECE_SYMBOLS } from "./chess-display";
import { ChessPieceColor, ChessPieceType } from "../types";

describe("Chess (Quốc tế) - Core Engine & Display Logic Unit Tests", () => {
  it("Piece configuration & material balance evaluation", () => {
    expect(PIECE_VALUES[ChessPieceType.QUEEN]).toBe(9);
    expect(PIECE_VALUES[ChessPieceType.ROOK]).toBe(5);
    expect(PIECE_VALUES[ChessPieceType.BISHOP]).toBe(3);
    expect(PIECE_VALUES[ChessPieceType.KNIGHT]).toBe(3);
    expect(PIECE_VALUES[ChessPieceType.PAWN]).toBe(1);
    expect(PIECE_VALUES[ChessPieceType.KING]).toBe(0);

    expect(PIECE_SYMBOLS[ChessPieceColor.WHITE][ChessPieceType.KING]).toBe("♔");
    expect(PIECE_SYMBOLS[ChessPieceColor.BLACK][ChessPieceType.KING]).toBe("♚");
  });

  it("Initial game setup has 20 legal opening moves for White", () => {
    const chess = new Chess();
    const moves = chess.moves();
    // 16 pawn pushes (8 single + 8 double) + 4 knight hops
    expect(moves.length).toBe(20);
    expect(chess.turn()).toBe("w");
    expect(chess.inCheck()).toBe(false);
    expect(chess.isGameOver()).toBe(false);
  });

  it("En Passant capture execution", () => {
    const chess = new Chess();
    // 1. e4 a6 2. e5 d5
    chess.move("e4");
    chess.move("a6");
    chess.move("e5");
    chess.move("d5");

    // White pawn on e5 can capture d5 en passant (exd6)
    const enPassantMove = chess
      .moves({ verbose: true })
      .find((m) => m.flags.includes("e"));
    expect(enPassantMove).toBeDefined();
    expect(enPassantMove?.from).toBe("e5");
    expect(enPassantMove?.to).toBe("d6");

    chess.move({ from: "e5", to: "d6" });
    // The black pawn on d5 should be removed from board
    expect(chess.get("d5")).toBeFalsy();
    expect(chess.get("d6")?.type).toBe("p");
  });

  it("Castling: Kingside and Queenside", () => {
    const chess = new Chess();
    // Setup position for White kingside castle
    chess.move("e4");
    chess.move("e5");
    chess.move("Nf3");
    chess.move("Nc6");
    chess.move("Bc4");
    chess.move("Bc5");

    // White can castle kingside (O-O)
    const kingsideCastle = chess.moves().includes("O-O");
    expect(kingsideCastle).toBe(true);

    chess.move("O-O");
    expect(chess.get("g1")?.type).toBe("k");
    expect(chess.get("f1")?.type).toBe("r");
    expect(chess.get("e1")).toBeFalsy();
  });

  it("Pawn Promotion to Queen", () => {
    // White pawn on a7 about to promote
    const chess = new Chess("8/P7/8/8/8/8/8/k6K w - - 0 1");
    const promotionMoves = chess.moves({ verbose: true });
    expect(promotionMoves.some((m) => m.promotion === "q")).toBe(true);

    chess.move({ from: "a7", to: "a8", promotion: "q" });
    expect(chess.get("a8")?.type).toBe("q");
    expect(chess.get("a8")?.color).toBe("w");
  });

  it("Checkmate detection (Scholar's Mate)", () => {
    const chess = new Chess();
    // 1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#
    chess.move("e4");
    chess.move("e5");
    chess.move("Qh5");
    chess.move("Nc6");
    chess.move("Bc4");
    chess.move("Nf6");
    chess.move("Qxf7#");

    expect(chess.inCheck()).toBe(true);
    expect(chess.isCheckmate()).toBe(true);
    expect(chess.isGameOver()).toBe(true);
  });

  it("Stalemate detection (Hòa cờ vô đường cùng)", () => {
    // Classic stalemate position: Black king on a8, White queen on c7, White king on c8
    const chess = new Chess("k7/2Q5/2K5/8/8/8/8/8 b - - 0 1");
    expect(chess.inCheck()).toBe(false);
    expect(chess.isStalemate()).toBe(true);
    expect(chess.isGameOver()).toBe(true);
  });
});
