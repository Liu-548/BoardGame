// Chữ SAN cho biên bản (docs/co-vua/02-THIET-KE.md mục 4).
import { fileOf, rankOf, squareName } from "./board";
import { inCheck, legalMoves, makeMove } from "./moves";
import type { ChessMove, ChessPos } from "./types";

// V-40. `legal` = legalMoves(pos), truyền vào để khỏi tính lại.
export function san(pos: ChessPos, m: ChessMove, legal: ChessMove[] = legalMoves(pos)): string {
  const piece = pos.board[m.from]!;
  const after = makeMove(pos, m);
  const suffix = inCheck(after, after.turn) ? (legalMoves(after).length === 0 ? "#" : "+") : "";
  if (piece.type === "K" && Math.abs(m.to - m.from) === 2) return (m.to > m.from ? "O-O" : "O-O-O") + suffix;
  const capture = pos.board[m.to] !== null || (piece.type === "P" && fileOf(m.from) !== fileOf(m.to));
  let text: string;
  if (piece.type === "P") {
    text = (capture ? "abcdefgh"[fileOf(m.from)] + "x" : "") + squareName(m.to) + (m.promotion ? "=" + m.promotion : "");
  } else {
    // Phân biệt khi 2 quân cùng loại cùng tới 1 ô: thêm cột, không được thì hàng, không được nữa thì cả hai.
    const rivals = legal.filter((o) => o.to === m.to && o.from !== m.from && pos.board[o.from]?.type === piece.type);
    let from = "";
    if (rivals.length) {
      const name = squareName(m.from);
      if (!rivals.some((o) => fileOf(o.from) === fileOf(m.from))) from = name[0];
      else if (!rivals.some((o) => rankOf(o.from) === rankOf(m.from))) from = name[1];
      else from = name;
    }
    text = piece.type + from + (capture ? "x" : "") + squareName(m.to);
  }
  return text + suffix;
}
