// Kiểu dữ liệu cờ vua (docs/co-vua/02-THIET-KE.md mục 1). Luật: docs/co-vua/01-LUAT.md.

export type Color = "w" | "b";
export type PieceType = "K" | "Q" | "R" | "B" | "N" | "P";
export type Promotion = "Q" | "R" | "B" | "N";
export interface Piece {
  color: Color;
  type: PieceType;
}
export type Square = number; // 0..63: a1 = 0, b1 = 1, …, h1 = 7, a2 = 8, …, h8 = 63

export interface ChessMove {
  from: Square;
  to: Square;
  promotion?: Promotion;
}

export interface Castling {
  wK: boolean;
  wQ: boolean;
  bK: boolean;
  bQ: boolean;
}

export interface ChessPos {
  board: (Piece | null)[]; // 64 ô
  turn: Color;
  castling: Castling;
  ep: Square | null; // ô Tốt vừa đi qua (sống đúng 1 nước)
  halfmove: number; // nửa nước liền không đi Tốt, không ăn quân — hoà ở 100 (V-31)
  keys: string[]; // khoá thế cờ sau mỗi nước, kể cả thế đầu (V-30) — chỉ server cần
  san: string[]; // biên bản SAN, song song DuelState.moves (V-41)
  lastMove: ChessMove | null;
}
