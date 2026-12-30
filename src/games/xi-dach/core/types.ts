// Kiểu dữ liệu Xì dách. Luật: docs/xi-dach/01-LUAT.md. "Cái" = nhà cái, "con" = nhà con.
import type { Card } from "../../cau-ca/core/types";
export type { Card };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const START_CHIPS = 1000;
export const BETS = [10, 20, 50, 100];
export const MAX_CARDS = 5;
export const PLAYER_MIN = 16; // con phải đủ 16 mới được dừng
export const DEALER_MIN = 15; // cái phải đủ 15 mới được xét

export const BET_MS = 20_000;
export const TURN_MS = 30_000;
export const AWAY_TURN_MS = 8_000; // người vừa để hết giờ: lượt sau chờ ngắn hơn, bấm gì đó là hết "vắng"
export const NEXT_HAND_MS = 10_000;

export interface Config {
  dealerMode: "rotate" | "fixed"; // xoay vòng, hoặc chủ phòng làm cái suốt trận
  handsPerDealer: number; // chế độ xoay vòng: làm cái mấy ván thì chuyển
  totalHands: number; // số ván của trận
}
export const HANDS_PER_DEALER = [1, 2, 3, 5];
export const TOTAL_HANDS = [10, 20, 30, 50];

/** Kết quả của 1 con so với cái: +2 = con thắng gấp đôi cược, -1 = con thua 1 lần cược, 0 = hoà. */
export interface Settlement {
  multiplier: number;
  chips: number; // chip con được (+) hoặc mất (-)
}

export interface XiDachPlayer {
  id: string;
  name: string;
  chips: number; // được phép âm (ghi nợ)
  bet: number; // cược ván này, 0 = chưa đặt
  lastBet: number; // dùng khi hết giờ đặt cược
  cards: Card[];
  settled: Settlement | null; // đã so bài với cái (cái luôn null)
  away: boolean; // vừa để hết giờ
}

// Việc đang chờ (stack, xử lý phần tử cuối).
export type Pending =
  | { kind: "NEED_BETS"; endsAt: number } // mọi con đặt cược cùng lúc
  | { kind: "NEED_DRAW"; playerId: string; endsAt: number } // 1 người (con hoặc cái) rút / dừng / xét
  | { kind: "NEXT_HAND"; endsAt: number | null }; // null = cả ván không ai bấm gì, dừng chờ người quay lại

export interface GameState {
  rng: number;
  config: Config;
  players: XiDachPlayer[]; // thứ tự ngồi thuận kim đồng hồ
  handNo: number;
  dealer: number; // ghế nhà cái
  deck: Card[];
  dealerShown: boolean; // cái đã lật bài (từ lần xét đầu tiên)
  touched: boolean; // ván này có người thật sự bấm
  pending: Pending[];
  over: boolean;
}

// `now` do server ghi đè (giờ server), client gửi gì cũng không tin.
export type Action =
  | { type: "BET"; playerId: string; amount: number; now: number }
  | { type: "DRAW" | "STAND" | "CHECK_ALL" | "NEXT_HAND"; playerId: string; now: number }
  | { type: "CHECK_ONE"; playerId: string; targetId: string; now: number }
  | { type: "TIME_UP"; now: number }; // chỉ server gửi (alarm)
