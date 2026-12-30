// Toạ độ ô + đọc FEN (V-10). FEN chỉ dùng để khởi tạo và viết test.
import type { Castling, ChessPos, Color, Piece, PieceType, Square } from "./types";

export const START_FEN = "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export const fileOf = (sq: Square) => sq % 8;
export const rankOf = (sq: Square) => Math.floor(sq / 8);
// Ô tại (cột, hàng); ra ngoài bàn → null. Đi theo (df, dr) rồi kiểm biên, không cộng thẳng số ô (V-10).
export const at = (file: number, rank: number): Square | null => (file >= 0 && file < 8 && rank >= 0 && rank < 8 ? rank * 8 + file : null);
export const squareName = (sq: Square) => "abcdefgh"[fileOf(sq)] + (rankOf(sq) + 1);
export const opposite = (c: Color): Color => (c === "w" ? "b" : "w");

export function parseFen(fen: string): ChessPos {
  const [placement, turn, castling, ep, halfmove] = fen.split(" ");
  const board: (Piece | null)[] = Array(64).fill(null);
  placement.split("/").forEach((row, i) => {
    let file = 0;
    for (const ch of row) {
      if (/\d/.test(ch)) file += Number(ch);
      else {
        board[(7 - i) * 8 + file] = { color: ch === ch.toUpperCase() ? "w" : "b", type: ch.toUpperCase() as PieceType };
        file++;
      }
    }
  });
  const rights: Castling = { wK: castling.includes("K"), wQ: castling.includes("Q"), bK: castling.includes("k"), bQ: castling.includes("q") };
  const epSq = ep && ep !== "-" ? (Number(ep[1]) - 1) * 8 + "abcdefgh".indexOf(ep[0]) : null;
  return { board, turn: turn as Color, castling: rights, ep: epSq, halfmove: Number(halfmove ?? 0), keys: [], san: [], lastMove: null };
}

// Phần xếp quân của FEN.
export function placement(board: (Piece | null)[]): string {
  const rows: string[] = [];
  for (let rank = 7; rank >= 0; rank--) {
    let row = "";
    let empty = 0;
    for (let file = 0; file < 8; file++) {
      const p = board[rank * 8 + file];
      if (!p) empty++;
      else {
        if (empty) row += empty;
        empty = 0;
        row += p.color === "w" ? p.type : p.type.toLowerCase();
      }
    }
    rows.push(empty ? row + empty : row);
  }
  return rows.join("/");
}
