// reduce(state, action) => state mới. Thuần: không sửa state truyền vào.
import { sameCard } from "../../cau-ca/core/rules";
import { beats, classify, hasFourPairs, heoPoints, sortCards } from "./combo";
import { dealHand } from "./setup";
import type { Action, Card, GameState, TienLenPlayer } from "./types";
import { AWAY_TURN_MS, NEXT_HAND_MS, TURN_MS } from "./types";

type Result = { state: GameState; error?: string };

const LAST_POINTS = -2;
const playing = (p: TienLenPlayer) => p.place === 0 && !p.cong;

export function waitPlay(s: GameState, seat: number, now: number): void {
  const p = s.players[seat];
  s.pending = [{ kind: "NEED_PLAY", playerId: p.id, endsAt: now + (p.away ? AWAY_TURN_MS : TURN_MS) }];
}

/** Cộng điểm ván, tìm người đi trước ván sau. Sửa trực tiếp `s`. */
export function endHand(s: GameState, now: number): void {
  for (const p of s.players) p.score += p.delta;
  s.winner = s.players.findIndex((p) => p.place === 1);
  s.over = s.handNo === s.config.totalHands;
  // Ván tới trắng không ai kịp bấm gì nên không tính là "bỏ hoang".
  s.pending = s.over ? [] : [{ kind: "NEXT_HAND", endsAt: s.touched || s.instantWin ? now + NEXT_HAND_MS : null }];
}

/** `seat` vừa hết bài: xếp hạng, xét cóng, và kết thúc ván nếu chỉ còn 1 người. */
function finishPlayer(s: GameState, seat: number): boolean {
  const place = 1 + s.players.filter((p) => p.place > 0).length;
  s.players[seat].place = place;
  s.players[seat].delta += [2, 1, -1][place - 1];
  if (place === 1) {
    for (const p of s.players) {
      if (p.played) continue;
      p.cong = true;
      p.delta += LAST_POINTS * 2 - heoPoints(p.hand);
    }
  }
  const left = s.players.filter(playing);
  if (left.length > 1) return false;
  for (const p of left) {
    // Đã có người cóng chịu bét thay thì người còn lại chỉ nhận hạng kế tiếp.
    p.place = place + 1;
    p.delta += s.players.some((o) => o.cong) ? [2, 1, -1][place] : LAST_POINTS - heoPoints(p.hand);
  }
  return true;
}

/** Người kế tiếp được hỏi: còn trong vòng, hoặc đã bỏ lượt nhưng có 4 đôi thông chặt được. */
function nextTurn(s: GameState, from: number, now: number): void {
  const n = s.players.length;
  const top = s.top!;
  const combo = classify(top.cards)!;
  for (let seat = (from + 1) % n; seat !== top.seat; seat = (seat + 1) % n) {
    const p = s.players[seat];
    if (playing(p) && (!p.passed || (!p.declined && hasFourPairs(p.hand, combo)))) return waitPlay(s, seat, now);
  }
  // Hết vòng. Người thắng vòng đã hết bài thì người ngồi sau được đi.
  let leader = top.seat;
  while (!playing(s.players[leader])) leader = (leader + 1) % n;
  s.top = null;
  for (const p of s.players) p.passed = p.declined = false;
  waitPlay(s, leader, now);
}

function play(s: GameState, seat: number, cards: Card[], now: number): string | null {
  const me = s.players[seat];
  const combo = classify(cards);
  if (!combo) return "Các lá này không thành bộ";
  if (s.mustPlay && !cards.some((c) => sameCard(c, s.mustPlay!))) return "Nước đầu tiên phải có lá nhỏ nhất";
  let chop: GameState["chop"] = null;
  if (s.top) {
    const top = classify(s.top.cards)!;
    if (!beats(combo, top)) return "Bộ này không đè được bài trên bàn";
    if (me.passed && !(combo.kind === "pairs" && combo.length >= 8)) return "Bạn đã bỏ lượt, chỉ được chặt bằng 4 đôi thông";
    const points = combo.kind === top.kind ? 0 : heoPoints(s.top.cards);
    if (points) {
      me.delta += points;
      s.players[s.top.seat].delta -= points;
      chop = { by: seat, victim: s.top.seat, points };
    }
  }
  me.hand = me.hand.filter((c) => !cards.some((o) => sameCard(c, o)));
  me.played = true;
  s.mustPlay = null;
  s.chop = chop;
  s.top = { seat, cards: sortCards(cards) };
  for (const p of s.players) p.declined = false;
  if (me.hand.length === 0 && finishPlayer(s, seat)) endHand(s, now);
  else nextTurn(s, seat, now);
  return null;
}

function pass(s: GameState, seat: number, now: number): void {
  s.players[seat].passed = s.players[seat].declined = true;
  nextTurn(s, seat, now);
}

export function reduce(state: GameState, action: Action): Result {
  const fail = (error: string): Result => ({ state, error });
  if (state.over) return fail("Trận đã kết thúc");
  const s: GameState = structuredClone(state);
  const pending = s.pending[s.pending.length - 1];
  const { now } = action;

  if (action.type === "TIME_UP") {
    if (pending.endsAt === null || now < pending.endsAt) return { state }; // alarm cũ/sớm: bỏ qua
    if (pending.kind === "NEXT_HAND") {
      dealHand(s, now);
      return { state: s };
    }
    // Hết giờ: bỏ lượt, hoặc đánh lá nhỏ nhất nếu đang phải mở vòng.
    const seat = s.players.findIndex((p) => p.id === pending.playerId);
    s.players[seat].away = true;
    if (s.top) pass(s, seat, now);
    else play(s, seat, [s.players[seat].hand[0]], now);
    return { state: s };
  }

  const seat = s.players.findIndex((p) => p.id === action.playerId);
  if (seat < 0) return fail("Bạn không có trong trận này");
  const me = s.players[seat];
  me.away = false;
  s.touched = true;

  if (action.type === "NEXT_HAND") {
    if (pending.kind !== "NEXT_HAND" || pending.endsAt !== null) return fail("Chưa thể mở ván mới");
    dealHand(s, now);
    return { state: s };
  }

  if (pending.kind !== "NEED_PLAY" || pending.playerId !== action.playerId) return fail("Chưa tới lượt bạn");
  if (action.type === "PASS") {
    if (!s.top) return fail("Bạn đang mở vòng mới, phải đánh");
    pass(s, seat, now);
    return { state: s };
  }
  if (action.type !== "PLAY" || !Array.isArray(action.cards)) return fail("Hành động không hợp lệ");
  // Lấy lá từ tay theo danh sách client gửi: lá lạ hoặc gửi trùng thì số lá không khớp.
  const cards = me.hand.filter((c) => action.cards.some((o) => o && sameCard(c, o)));
  if (cards.length !== action.cards.length) return fail("Bạn không có những lá này");
  const error = play(s, seat, cards, now);
  return error ? fail(error) : { state: s };
}
