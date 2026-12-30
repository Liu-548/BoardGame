// Tạo trận mới và chia ván mới.
import { nextRandom, shuffle } from "../../bang/core/rng";
import { fullDeck } from "../../cau-ca/core/setup";
import { continueHand } from "./reduce";
import type { GameState, LastAction } from "./types";
import { HANDS_PER_LEVEL, SMALL_BLINDS, START_CHIPS } from "./types";

export function setupGame(players: { id: string; name: string }[], seed: number, now: number): GameState {
  const pick = nextRandom(seed);
  const state: GameState = {
    rng: pick.nextState,
    players: players.map((p) => ({
      id: p.id,
      name: p.name,
      chips: START_CHIPS,
      hole: [],
      bet: 0,
      committed: 0,
      inHand: false,
      acted: false,
      lastAction: null,
      place: null,
      away: false,
    })),
    handNo: 0,
    button: Math.floor(pick.value * players.length),
    smallBlind: SMALL_BLINDS[0],
    deck: [],
    board: [],
    currentBet: 0,
    minRaise: 0,
    touched: false,
    pending: [],
    result: null,
    over: false,
  };
  dealHand(state, now);
  return state;
}

/** Ghế kế tiếp (thuận kim đồng hồ) còn trong trận. */
function nextAlive(s: GameState, seat: number): number {
  do seat = (seat + 1) % s.players.length;
  while (s.players[seat].place !== null);
  return seat;
}

/** Chia 1 ván mới vào `s` (sửa trực tiếp, người gọi đã sao chép state). */
export function dealHand(s: GameState, now: number): void {
  const shuffled = shuffle(fullDeck(), s.rng);
  s.rng = shuffled.nextState;
  s.deck = shuffled.result;
  s.board = [];
  s.result = null;
  s.touched = false;
  s.smallBlind = SMALL_BLINDS[Math.min(Math.floor(s.handNo / HANDS_PER_LEVEL), SMALL_BLINDS.length - 1)];
  s.handNo++;
  for (const p of s.players) {
    const playing = p.place === null;
    p.hole = playing ? s.deck.splice(0, 2) : [];
    p.bet = 0;
    p.committed = 0;
    p.inHand = playing;
    p.acted = false;
    p.lastAction = null;
  }

  s.button = nextAlive(s, s.button);
  const headsUp = s.players.filter((p) => p.inHand).length === 2;
  const small = headsUp ? s.button : nextAlive(s, s.button); // còn 2 người: nút chia bài đặt mù nhỏ
  const big = nextAlive(s, small);
  const postBlind = (seat: number, amount: number, kind: LastAction) => {
    const p = s.players[seat];
    p.bet = p.committed = Math.min(p.chips, amount);
    p.chips -= p.bet;
    p.lastAction = kind;
  };
  postBlind(small, s.smallBlind, "small_blind");
  postBlind(big, s.smallBlind * 2, "big_blind");
  s.currentBet = s.smallBlind * 2;
  s.minRaise = s.smallBlind * 2;
  continueHand(s, big, now);
}
