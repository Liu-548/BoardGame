// Kiểu dữ liệu Tiến lên miền Nam. Luật: docs/tien-len/01-LUAT.md. "Heo" = lá 2.
import type { Card } from "../../cau-ca/core/types";
export type { Card };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 4;
export const HAND_SIZE = 13; // luôn 13 lá, thiếu người thì phần bài còn lại bỏ úp

export const TURN_MS = 30_000;
export const AWAY_TURN_MS = 8_000; // người vừa để hết giờ: lượt sau chờ ngắn hơn, bấm gì đó là hết "vắng"
export const NEXT_HAND_MS = 15_000;

export interface Config {
  totalHands: number; // số ván của trận
}
export const TOTAL_HANDS = [5, 10, 20, 30];

export interface TienLenPlayer {
  id: string;
  name: string;
  score: number; // cộng dồn cả trận, được phép âm
  delta: number; // điểm ván này (gồm cả chặt heo)
  hand: Card[]; // xếp từ nhỏ tới lớn
  played: boolean; // ván này đã đánh được lá nào chưa (chưa = nguy cơ cóng)
  passed: boolean; // đã bỏ lượt trong vòng này
  declined: boolean; // đã bỏ lượt trước đúng bộ đang nằm trên bàn (để không hỏi lại 4 đôi thông)
  place: number; // 0 = còn đang chơi, 1 = nhất, 2 = nhì…
  cong: boolean;
  away: boolean; // vừa để hết giờ
}

/** Bộ bài đang nằm trên bàn. */
export interface Top {
  seat: number;
  cards: Card[];
}

/** Nước vừa đánh có chặt heo: báo cho cả bàn tới khi có nước đánh kế tiếp. */
export interface Chop {
  by: number;
  victim: number;
  points: number;
}

// Việc đang chờ (stack, xử lý phần tử cuối).
export type Pending =
  | { kind: "NEED_PLAY"; playerId: string; endsAt: number }
  | { kind: "NEXT_HAND"; endsAt: number | null }; // null = cả ván không ai bấm gì, dừng chờ người quay lại

export interface GameState {
  rng: number;
  config: Config;
  players: TienLenPlayer[]; // thứ tự ngồi thuận kim đồng hồ
  handNo: number;
  winner: number | null; // ghế về nhất ván vừa rồi, được đi trước ván sau
  mustPlay: Card | null; // ván đầu: nước mở màn phải có lá này
  top: Top | null; // null = đang mở vòng mới, đánh gì cũng được
  chop: Chop | null;
  instantWin: string | null; // tên bộ tới trắng, null = ván thường
  touched: boolean; // ván này có người thật sự bấm
  pending: Pending[];
  over: boolean;
}

// `now` do server ghi đè (giờ server), client gửi gì cũng không tin.
export type Action =
  | { type: "PLAY"; playerId: string; cards: Card[]; now: number }
  | { type: "PASS" | "NEXT_HAND"; playerId: string; now: number }
  | { type: "TIME_UP"; now: number }; // chỉ server gửi (alarm)
