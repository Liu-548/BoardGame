// Tạo trận mới, kiểm cấu hình, mở ván mới.
import type { Config, GameState } from "./types";
import { BET_MS, BETS, HANDS_PER_DEALER, MIN_PLAYERS, START_CHIPS, TOTAL_HANDS } from "./types";

export const defaultConfig = (): Config => ({ dealerMode: "rotate", handsPerDealer: 1, totalHands: 20 });

export const validateConfig = (_config: Config, playerCount: number) =>
  playerCount < MIN_PLAYERS ? `Cần ít nhất ${MIN_PLAYERS} người` : null;

/** Dữ liệu thô từ client → cấu hình hợp lệ, hoặc null nếu sai. */
export function sanitizeConfig(raw: unknown): Config | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { dealerMode, handsPerDealer, totalHands } = raw as Config;
  if (dealerMode !== "rotate" && dealerMode !== "fixed") return null;
  if (!HANDS_PER_DEALER.includes(handsPerDealer) || !TOTAL_HANDS.includes(totalHands)) return null;
  return { dealerMode, handsPerDealer, totalHands };
}

/** `players[0]` là chủ phòng (người vào sớm nhất) → cũng là cái đầu tiên. */
export function setupGame(players: { id: string; name: string }[], seed: number, config: Config, now: number): GameState {
  const state: GameState = {
    rng: seed,
    config,
    players: players.map((p) => ({
      id: p.id,
      name: p.name,
      chips: START_CHIPS,
      bet: 0,
      lastBet: BETS[0],
      cards: [],
      settled: null,
      away: false,
    })),
    handNo: 0,
    dealer: 0,
    deck: [],
    dealerShown: false,
    touched: false,
    pending: [],
    over: false,
  };
  openHand(state, now);
  return state;
}

/** Mở ván kế: chuyển cái nếu tới lượt, rồi chờ mọi con đặt cược. Sửa trực tiếp `s`. */
export function openHand(s: GameState, now: number): void {
  const { dealerMode, handsPerDealer } = s.config;
  if (dealerMode === "rotate") s.dealer = Math.floor(s.handNo / handsPerDealer) % s.players.length;
  s.handNo++;
  s.dealerShown = false;
  s.touched = false;
  for (const p of s.players) {
    p.bet = 0;
    p.cards = [];
    p.settled = null;
  }
  s.pending = [{ kind: "NEED_BETS", endsAt: now + BET_MS }];
}
