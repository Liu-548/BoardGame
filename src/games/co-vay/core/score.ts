// Đánh dấu quân chết + tính điểm diện tích (docs/co-vay/02-THIET-KE.md mục 3, 01-LUAT §1.6).
import { region } from "./board";
import type { GoPos, Stone } from "./types";

// G-32: bỏ quân chết → mỗi vùng trống chỉ giáp 1 màu là đất màu đó. Client dùng lại để vẽ đất (G-11).
export function territory(pos: Pick<GoPos, "board" | "size" | "dead" | "komi">): { owner: (Stone | null)[]; score: { b: number; w: number } } {
  const board = pos.board.map((s, i) => (pos.dead.includes(i) ? null : s));
  const owner: (Stone | null)[] = board.slice();
  const seen = new Set<number>();
  for (let p = 0; p < board.length; p++) {
    if (board[p] !== null || seen.has(p)) continue;
    const { points, border } = region(board, pos.size, p);
    const colors = new Set(border.map((n) => board[n]));
    const who = colors.size === 1 ? [...colors][0] : null;
    for (const q of points) {
      seen.add(q);
      owner[q] = who;
    }
  }
  const count = (c: Stone) => owner.filter((o) => o === c).length;
  return { owner, score: { b: count("b"), w: count("w") + pos.komi } };
}

// G-30: chạm 1 quân → đánh dấu / bỏ đánh dấu cả nhóm. Mọi lần đổi → cả 2 mất dấu đồng ý.
export function toggleDead(pos: GoPos, point: number): { pos: GoPos } | { error: string } {
  if (!Number.isInteger(point) || point < 0 || point >= pos.board.length || pos.board[point] === null) return { error: "Hãy chạm vào 1 quân" };
  const group = region(pos.board, pos.size, point).points;
  const allDead = group.every((p) => pos.dead.includes(p));
  const dead = allDead ? pos.dead.filter((p) => !group.includes(p)) : [...new Set([...pos.dead, ...group])];
  return { pos: { ...pos, dead, accepted: { b: false, w: false } } };
}

// G-31: cả 2 đồng ý → chốt điểm, hết ván.
export function acceptScore(pos: GoPos, color: Stone): GoPos {
  const accepted = { ...pos.accepted, [color]: true };
  if (!(accepted.b && accepted.w)) return { ...pos, accepted };
  return { ...pos, accepted, phase: "done", score: territory(pos).score };
}

// G-33: "Đánh tiếp" — lượt về người KHÁC người bỏ lượt cuối, phải bỏ lượt 2 lần mới tính điểm lại.
export function resume(pos: GoPos): GoPos {
  return { ...pos, phase: "play", dead: [], accepted: { b: false, w: false }, passes: 0, turn: pos.lastPasser === "b" ? "w" : "b" };
}
