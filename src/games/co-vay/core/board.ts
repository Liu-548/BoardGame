// Nhóm + khí (BFS, không đệ quy — 01-LUAT §3), chuỗi bàn, toạ độ hiển thị.
import type { Stone } from "./types";

type Board = (Stone | null)[];

export function neighbors(p: number, size: number): number[] {
  const x = p % size;
  const y = Math.floor(p / size);
  const out: number[] = [];
  if (x > 0) out.push(p - 1);
  if (x < size - 1) out.push(p + 1);
  if (y > 0) out.push(p - size);
  if (y < size - 1) out.push(p + size);
  return out;
}

// Vùng liền nhau cùng giá trị với điểm `p` (quân cùng màu, hoặc vùng trống) + các điểm kề vùng đó.
export function region(board: Board, size: number, p: number): { points: number[]; border: number[] } {
  const value = board[p];
  const seen = new Set<number>([p]);
  const border = new Set<number>();
  const queue = [p];
  for (let i = 0; i < queue.length; i++) {
    for (const n of neighbors(queue[i], size)) {
      if (board[n] === value) {
        if (!seen.has(n)) {
          seen.add(n);
          queue.push(n);
        }
      } else border.add(n);
    }
  }
  return { points: queue, border: [...border] };
}

export function liberties(board: Board, size: number, p: number): number {
  return region(board, size, p).border.filter((n) => board[n] === null).length;
}

export const boardString = (board: Board) => board.map((s) => s ?? ".").join("");
export const opposite = (s: Stone): Stone => (s === "b" ? "w" : "b");

// Toạ độ kiểu cờ vây: cột A–T bỏ chữ I, hàng 1–19 tính từ dưới lên.
const COLS = "ABCDEFGHJKLMNOPQRST";
export const pointName = (p: number, size: number) => `${COLS[p % size]}${size - Math.floor(p / size)}`;
