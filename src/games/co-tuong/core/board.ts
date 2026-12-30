// Toạ độ, giới hạn cung/sông theo bên (T-11), FEN.
import type { Piece, PieceType, Point, Side } from "./types";

export const START_FEN = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1";

export const colOf = (p: Point) => p % 9;
export const rowOf = (p: Point) => Math.floor(p / 9);
export const at = (col: number, row: number): Point | null => (col >= 0 && col < 9 && row >= 0 && row < 10 ? row * 9 + col : null);
export const opposite = (s: Side): Side => (s === "red" ? "black" : "red");
export const forward = (s: Side) => (s === "red" ? -1 : 1); // Đỏ ở dưới, tiến = hàng giảm

// Bảng giới hạn trong 01-LUAT §3.
export const inPalace = (s: Side, col: number, row: number) => col >= 3 && col <= 5 && (s === "red" ? row >= 7 : row <= 2);
export const ownHalf = (s: Side, row: number) => (s === "red" ? row >= 5 : row <= 4);
export const crossedRiver = (s: Side, row: number) => !ownHalf(s, row);

export function parseFen(fen: string): { board: (Piece | null)[]; turn: Side } {
  const [placement, turn] = fen.split(" ");
  const board: (Piece | null)[] = Array(90).fill(null);
  placement.split("/").forEach((line, row) => {
    let col = 0;
    for (const ch of line) {
      if (/\d/.test(ch)) col += Number(ch);
      else board[row * 9 + col++] = { side: ch === ch.toUpperCase() ? "red" : "black", type: ch.toUpperCase() as PieceType };
    }
  });
  return { board, turn: turn === "b" ? "black" : "red" };
}

// T-30: khoá thế cờ = phần xếp quân + bên đi.
export function positionKey(board: (Piece | null)[], turn: Side): string {
  let out = "";
  for (let row = 0; row < 10; row++) {
    let empty = 0;
    for (let col = 0; col < 9; col++) {
      const p = board[row * 9 + col];
      if (!p) empty++;
      else {
        if (empty) out += empty;
        empty = 0;
        out += p.side === "red" ? p.type : p.type.toLowerCase();
      }
    }
    out += (empty || "") + (row < 9 ? "/" : "");
  }
  return `${out} ${turn === "red" ? "w" : "b"}`;
}
