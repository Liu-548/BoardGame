// Biên bản kiểu Việt: "Pháo 2 bình 5" (docs/co-tuong/02-THIET-KE.md mục 4, 01-LUAT §3).
import { colOf, forward, rowOf } from "./board";
import type { Piece, PieceType, Side, XiangqiMove } from "./types";

export const PIECE_NAME: Record<PieceType, string> = { K: "Tướng", A: "Sĩ", B: "Tượng", R: "Xe", C: "Pháo", N: "Mã", P: "Tốt" };

// Cột 1–9 đếm từ PHẢI của người đi.
const colNumber = (side: Side, col: number) => (side === "red" ? 9 - col : col + 1);

export function notate(board: (Piece | null)[], m: XiangqiMove): string {
  const p = board[m.from]!;
  const side = p.side;
  const [fc, fr, tc, tr] = [colOf(m.from), rowOf(m.from), colOf(m.to), rowOf(m.to)];
  // 2–3 quân cùng loại cùng cột → "trước/(giữa)/sau" thay số cột. Xếp theo độ tiến về phía đối phương.
  const same = board
    .map((q, i) => (q && q.side === side && q.type === p.type && colOf(i) === fc ? rowOf(i) : null))
    .filter((r): r is number => r !== null)
    .sort((a, b) => (b - a) * forward(side)); // quân tiến xa nhất đứng đầu
  // shortcut: 4–5 Tốt cùng cột (gần như không gặp) vẫn ghi số cột, upgrade nếu ai đó cần biên bản chuẩn.
  const label = same.length === 2 ? ["trước", "sau"] : same.length === 3 ? ["trước", "giữa", "sau"] : null;
  const where = label ? label[same.indexOf(fr)] : String(colNumber(side, fc));
  if (fr === tr) return `${PIECE_NAME[p.type]} ${where} bình ${colNumber(side, tc)}`;
  const verb = (tr - fr) * forward(side) > 0 ? "tiến" : "thoái";
  const diagonal = p.type === "N" || p.type === "B" || p.type === "A";
  return `${PIECE_NAME[p.type]} ${where} ${verb} ${diagonal ? colNumber(side, tc) : Math.abs(tr - fr)}`;
}
