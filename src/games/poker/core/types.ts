// Kiểu dữ liệu Poker (Texas Hold'em không giới hạn cược). Luật: docs/poker/01-LUAT.md.
import type { Card } from "../../cau-ca/core/types";
export type { Card };

export const MIN_PLAYERS = 2;
export const MAX_PLAYERS = 8;
export const START_CHIPS = 1000;

// Mù nhỏ theo cấp, mù lớn = gấp đôi. Cứ HANDS_PER_LEVEL ván lên 1 cấp, hết bảng thì giữ cấp cuối.
export const SMALL_BLINDS = [10, 15, 25, 50, 75, 100, 150, 200, 300, 500];
export const HANDS_PER_LEVEL = 5;

export const TURN_MS = 30_000;
export const AWAY_TURN_MS = 8_000; // người vừa để hết giờ: lượt sau chờ ngắn hơn, bấm gì đó là hết "vắng"
export const NEXT_HAND_MS = 10_000;

export type LastAction = "fold" | "check" | "call" | "raise" | "all_in" | "small_blind" | "big_blind";

export interface PokerPlayer {
  id: string;
  name: string;
  chips: number; // chip còn lại, không tính phần đã cược
  hole: Card[]; // 2 lá riêng
  bet: number; // đã cược trong vòng này
  committed: number; // đã cược trong cả ván (để chia hũ phụ)
  inHand: boolean; // có bài và chưa bỏ
  acted: boolean; // đã hành động từ lần tố đủ mức gần nhất
  lastAction: LastAction | null;
  place: number | null; // hạng khi bị loại / hết trận, null = còn chơi
  away: boolean; // vừa để hết giờ
}

// Việc đang chờ (stack, xử lý phần tử cuối).
export type Pending =
  | { kind: "NEED_BET"; playerId: string; endsAt: number }
  | { kind: "NEXT_HAND"; endsAt: number | null }; // null = cả ván không ai bấm gì, dừng chờ người quay lại

export interface PotResult {
  amount: number;
  winners: { playerId: string; amount: number }[];
}

export interface HandResult {
  pots: PotResult[];
  returned: { playerId: string; amount: number } | null; // phần cược thừa không ai theo
  shown: { playerId: string; cards: Card[]; handName: string }[]; // rỗng nếu mọi người khác đã bỏ bài
}

export interface GameState {
  rng: number;
  players: PokerPlayer[]; // thứ tự ngồi thuận kim đồng hồ
  handNo: number;
  button: number; // ghế giữ nút chia bài
  smallBlind: number;
  deck: Card[];
  board: Card[]; // 0, 3, 4 hoặc 5 lá chung
  currentBet: number; // mức cược cao nhất vòng này
  minRaise: number; // lần tố sau phải thêm ít nhất chừng này
  touched: boolean; // ván này có người thật sự bấm
  pending: Pending[];
  result: HandResult | null;
  over: boolean;
}

// `now` do server ghi đè (giờ server), client gửi gì cũng không tin.
export type Action =
  | { type: "FOLD" | "CHECK" | "CALL" | "NEXT_HAND"; playerId: string; now: number }
  | { type: "RAISE"; playerId: string; to: number; now: number } // `to` = tổng cược vòng này sau khi tố
  | { type: "TIME_UP"; now: number }; // chỉ server gửi (alarm)
