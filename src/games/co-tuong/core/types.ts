// Kiểu dữ liệu cờ tướng (docs/co-tuong/02-THIET-KE.md mục 1). Luật: docs/co-tuong/01-LUAT.md.

export type Side = "red" | "black";
export type PieceType = "K" | "A" | "B" | "R" | "C" | "N" | "P"; // chữ FEN: Tướng Sĩ Tượng Xe Pháo Mã Tốt
export interface Piece {
  side: Side;
  type: PieceType;
}
// 0..89 = row * 9 + col; row 0 = phía Đen (trên), col 0 = trái theo góc nhìn Đỏ (T-10).
export type Point = number;

export interface XiangqiMove {
  from: Point;
  to: Point;
}

export interface HistoryEntry {
  key: string; // khoá thế cờ SAU nước đi (T-30)
  gaveCheck: boolean; // nước đó có chiếu không (T-31)
  by: Side | null; // ai đi nước đó; null = thế đầu
}

export interface XiangqiPos {
  board: (Piece | null)[]; // 90 điểm
  turn: Side;
  noCapture: number; // nửa nước liền không ăn quân — hoà ở 120 (01-LUAT §2.3)
  history: HistoryEntry[]; // chỉ server cần (T-12)
  notation: string[]; // biên bản kiểu Việt, song song DuelState.moves
  lastMove: XiangqiMove | null;
}
