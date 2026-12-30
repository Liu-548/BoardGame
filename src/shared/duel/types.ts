// Kiểu chung cho 3 game cờ 2 người (docs/co-chung/02-THIET-KE.md mục 1–3, 6).
// TS THUẦN: không DOM, không mạng, không Cloudflare — core/ của từng game import được (02 mục 9 dòng 4).

// K-01..K-03: mỗi game chỉ viết luật cờ qua hợp đồng này, phần trận đấu (đồng hồ, hoà, đi lại) ở reduce.ts.
// P = thế cờ, M = nước đi, X = lệnh không phải nước đi (chỉ cờ vây), C = tuỳ chọn riêng game.
export interface DuelRules<P, M, X = never, C = Record<string, never>> {
  colors: readonly [string, string]; // [bên đi trước theo luật thường, bên kia]
  defaultGameConfig(): C;
  sanitizeGameConfig(raw: unknown): C | null; // dữ liệu thô từ client → C hợp lệ; null = từ chối
  start(config: C): P;
  turn(pos: P): string | null; // null = không ai chạy đồng hồ (cờ vây đang tính điểm)
  // K-10: tự kiểm đúng lượt + nước hợp lệ. `move` là dữ liệu thô từ client — phải kiểm hình dạng.
  play(pos: P, move: M, color: string): { pos: P } | { error: string };
  command?(pos: P, cmd: X, color: string): { pos: P } | { error: string };
  outcome(pos: P): DuelResult | null; // K-11: hết ván theo luật cờ
  timeoutResult?(pos: P, flagged: string): "loss" | "draw";
  allowsDraw: boolean;
  canTakeback?(pos: P): boolean;
  publicPos(pos: P): unknown; // phần thế cờ gửi client — bỏ lịch sử nặng
}

export interface DuelResult {
  winner: string | null; // null = hoà
  reason: string; // mã lý do, client tự dịch ra chữ
  margin?: number; // cờ vây: cách biệt điểm
}

// Mục 10 dòng 1: cùng 1 danh sách đồng hồ cho 3 game. "phút+giây cộng mỗi nước".
export const TIME_CONTROLS = {
  none: null,
  "5+3": { baseMs: 5 * 60_000, incMs: 3_000 },
  "10+5": { baseMs: 10 * 60_000, incMs: 5_000 },
  "15+10": { baseMs: 15 * 60_000, incMs: 10_000 },
  "30+20": { baseMs: 30 * 60_000, incMs: 20_000 },
} as const;
export type TimeControlId = keyof typeof TIME_CONTROLS;
export const DEFAULT_TIME: TimeControlId = "10+5";

export interface DuelConfig<C> {
  time: TimeControlId;
  game: C;
}

export interface DuelPlayer {
  id: string;
  name: string;
  color: string;
}

export interface DuelClock {
  remainingMs: Record<string, number>; // giờ còn lại mỗi màu TÍNH ĐẾN runningSince
  incMs: number;
  runningSince: number | null; // mốc bắt đầu tính giờ lượt hiện tại; null = đang dừng
}

export interface DuelState<P, M, C> {
  config: DuelConfig<C>;
  players: DuelPlayer[]; // đúng 2 người
  pos: P;
  moves: { color: string; move: M }[]; // biên bản — dùng cho đi lại (K-33)
  clock: DuelClock | null; // null = không giới hạn thời gian
  drawOfferBy: string | null;
  takebackBy: string | null;
  result: DuelResult | null;
}

// `now` do server ghi đè; TIME_UP chỉ server gửi (khung phòng chặn từ client).
export type DuelAction<M, X = never> =
  | { type: "MOVE"; playerId: string; move: M; now: number }
  | { type: "COMMAND"; playerId: string; cmd: X; now: number }
  | { type: "RESIGN"; playerId: string; now: number }
  | { type: "OFFER_DRAW"; playerId: string; now: number }
  | { type: "ANSWER_DRAW"; playerId: string; accept: boolean; now: number }
  | { type: "REQUEST_TAKEBACK"; playerId: string; now: number }
  | { type: "ANSWER_TAKEBACK"; playerId: string; accept: boolean; now: number }
  | { type: "TIME_UP"; now: number };

// Mục 6: cờ là trò thông tin công khai — 2 người thấy y hệt, chỉ khác `me`.
export interface DuelView<P = unknown, M = unknown> {
  me: string | null;
  players: DuelPlayer[];
  pos: P;
  moves: { color: string; move: M }[];
  turn: string | null;
  clock: DuelClock | null;
  drawOfferBy: string | null;
  takebackBy: string | null;
  result: DuelResult | null;
  config: DuelConfig<unknown>;
  allowsDraw: boolean;
  canTakeback: boolean;
}
