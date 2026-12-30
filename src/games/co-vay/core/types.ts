// Kiểu dữ liệu cờ vây (docs/co-vay/02-THIET-KE.md mục 1). Luật: docs/co-vay/01-LUAT.md.

export type Stone = "b" | "w";
export type Size = 9 | 13 | 19;
export const SIZES: Size[] = [9, 13, 19];
export const HANDICAPS = [0, 2, 3, 4, 5, 6, 7, 8, 9] as const;
export type Handicap = (typeof HANDICAPS)[number];

export interface GoConfig {
  size: Size;
  handicap: Handicap;
}

export type GoMove = { point: number } | { pass: true }; // point = y * size + x, y = 0 ở trên
export type GoCommand = { type: "TOGGLE_DEAD"; point: number } | { type: "ACCEPT_SCORE" } | { type: "RESUME" };

export interface GoPos {
  size: Size;
  board: (Stone | null)[];
  turn: Stone;
  phase: "play" | "scoring" | "done";
  passes: number; // số lần bỏ lượt liên tiếp
  lastPasser: Stone | null;
  positions: string[]; // chuỗi bàn mọi thế cờ đã qua (siêu cướp, G-10) — không gửi client
  captures: { b: number; w: number }; // chỉ để hiển thị
  komi: number; // 7.5, ván chấp 0.5
  dead: number[]; // điểm có quân bị đánh dấu chết (giai đoạn tính điểm)
  accepted: { b: boolean; w: boolean };
  score: null | { b: number; w: number }; // có khi cả 2 đồng ý
  lastMove: GoMove | null;
}
