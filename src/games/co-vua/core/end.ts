// Kết thúc ván cờ vua (docs/co-vua/02-THIET-KE.md mục 3).
import { fileOf, opposite, rankOf } from "./board";
import { inCheck, legalMoves } from "./moves";
import type { ChessPos, Color, Piece } from "./types";
import type { DuelResult } from "../../../shared/duel/types";

const minors = (board: (Piece | null)[], color?: Color) =>
  board.flatMap((p, sq) => (p && p.type !== "K" && (!color || p.color === color) ? [{ p, sq }] : []));

// V-32: chỉ 4 thế cờ chết chắc chắn: K–K, K+B–K, K+N–K, K+B–K+B (2 Tượng cùng màu ô).
export function insufficientMaterial(board: (Piece | null)[]): boolean {
  const rest = minors(board);
  if (rest.length === 0) return true;
  if (rest.length === 1) return rest[0].p.type === "B" || rest[0].p.type === "N";
  if (rest.length === 2 && rest.every((x) => x.p.type === "B") && rest[0].p.color !== rest[1].p.color) {
    const shade = (sq: number) => (fileOf(sq) + rankOf(sq)) % 2;
    return shade(rest[0].sq) === shade(rest[1].sq);
  }
  return false;
}

// V-31: kiểm theo đúng thứ tự — chiếu hết đứng trước mọi luật hoà.
export function outcome(pos: ChessPos): DuelResult | null {
  if (legalMoves(pos).length === 0) {
    return inCheck(pos, pos.turn) ? { winner: opposite(pos.turn), reason: "checkmate" } : { winner: null, reason: "stalemate" };
  }
  if (insufficientMaterial(pos.board)) return { winner: null, reason: "insufficient" };
  const last = pos.keys[pos.keys.length - 1];
  if (pos.keys.filter((k) => k === last).length >= 3) return { winner: null, reason: "repetition" }; // mục 10 dòng 7: tự động hoà
  if (pos.halfmove >= 100) return { winner: null, reason: "fifty" };
  return null;
}

// V-33: hết giờ mà bên KIA chỉ còn Vua (hoặc Vua + 1 Tượng/Mã) → hoà.
export function timeoutResult(pos: ChessPos, flagged: string): "loss" | "draw" {
  const rest = minors(pos.board, opposite(flagged as Color));
  return rest.length === 0 || (rest.length === 1 && (rest[0].p.type === "B" || rest[0].p.type === "N")) ? "draw" : "loss";
}
