// Tạo trận mới, kiểm cấu hình, chia ván mới.
import { shuffle } from "../../bang/core/rng";
import { fullDeck } from "../../cau-ca/core/setup";
import { instantWinName, sortCards } from "./combo";
import { endHand, waitPlay } from "./reduce";
import type { Config, GameState } from "./types";
import { HAND_SIZE, MIN_PLAYERS, TOTAL_HANDS } from "./types";

export const defaultConfig = (): Config => ({ totalHands: 10 });

export const validateConfig = (_config: Config, playerCount: number) =>
  playerCount < MIN_PLAYERS ? `Cần ít nhất ${MIN_PLAYERS} người` : null;

/** Dữ liệu thô từ client → cấu hình hợp lệ, hoặc null nếu sai. */
export function sanitizeConfig(raw: unknown): Config | null {
  if (typeof raw !== "object" || raw === null) return null;
  const { totalHands } = raw as Config;
  return TOTAL_HANDS.includes(totalHands) ? { totalHands } : null;
}

export function setupGame(players: { id: string; name: string }[], seed: number, config: Config, now: number): GameState {
  const state: GameState = {
    rng: seed,
    config,
    players: players.map((p) => ({
      id: p.id,
      name: p.name,
      score: 0,
      delta: 0,
      hand: [],
      played: false,
      passed: false,
      declined: false,
      place: 0,
      cong: false,
      away: false,
    })),
    handNo: 0,
    winner: null,
    mustPlay: null,
    top: null,
    chop: null,
    instantWin: null,
    touched: false,
    pending: [],
    over: false,
  };
  dealHand(state, now);
  return state;
}

/** Chia ván kế. Sửa trực tiếp `s`. */
export function dealHand(s: GameState, now: number): void {
  const { result: deck, nextState } = shuffle(fullDeck(), s.rng);
  s.rng = nextState;
  s.handNo++;
  s.top = s.chop = s.mustPlay = s.instantWin = null;
  s.touched = false;
  for (const p of s.players) {
    p.hand = sortCards(deck.splice(0, HAND_SIZE));
    p.delta = p.place = 0;
    p.played = p.passed = p.declined = p.cong = false;
  }

  let leader = s.winner;
  if (leader === null) {
    s.mustPlay = sortCards(s.players.map((p) => p.hand[0]))[0];
    leader = s.players.findIndex((p) => p.hand[0] === s.mustPlay);
  }

  // Tới trắng: nhiều người cùng có thì tính người gần lượt đi trước nhất.
  const n = s.players.length;
  for (let i = 0; i < n; i++) {
    const seat = (leader + i) % n;
    const name = instantWinName(s.players[seat].hand);
    if (!name) continue;
    s.instantWin = name;
    s.players.forEach((p, other) => {
      p.place = other === seat ? 1 : n;
      p.delta = other === seat ? 2 * (n - 1) : -2;
    });
    return endHand(s, now);
  }
  waitPlay(s, leader, now);
}
