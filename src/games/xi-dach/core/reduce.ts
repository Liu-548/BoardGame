// reduce(state, action) => state mới. Thuần: không sửa state truyền vào.
import { shuffle } from "../../bang/core/rng";
import { fullDeck } from "../../cau-ca/core/setup";
import { canDraw, compareHands, handValue, isSpecial } from "./hand";
import { openHand } from "./setup";
import type { Action, GameState, XiDachPlayer } from "./types";
import { AWAY_TURN_MS, BETS, DEALER_MIN, MAX_CARDS, NEXT_HAND_MS, PLAYER_MIN, TURN_MS } from "./types";

type Result = { state: GameState; error?: string };

/** Người `seat` được làm gì khi tới lượt. Client dùng chung để vẽ nút. */
export function legalMoves(s: GameState, seat: number) {
  const { cards } = s.players[seat];
  // Đủ 5 lá thì dừng được dù ít điểm (ngũ linh).
  const enough = (min: number) => handValue(cards).points >= min || cards.length === MAX_CARDS;
  const isDealer = seat === s.dealer;
  return {
    draw: canDraw(cards),
    stand: !isDealer && enough(PLAYER_MIN),
    check: isDealer && enough(DEALER_MIN),
  };
}

const waitDraw = (s: GameState, p: XiDachPlayer, now: number) => {
  s.pending = [{ kind: "NEED_DRAW", playerId: p.id, endsAt: now + (p.away ? AWAY_TURN_MS : TURN_MS) }];
};

/** So 1 con với cái và trả chip ngay. */
function settle(s: GameState, p: XiDachPlayer): void {
  const dealer = s.players[s.dealer];
  const multiplier = compareHands(p.cards, dealer.cards);
  const chips = multiplier * p.bet;
  p.settled = { multiplier, chips };
  p.chips += chips;
  dealer.chips -= chips;
}

const unsettled = (s: GameState) => s.players.filter((p, i) => i !== s.dealer && !p.settled);

/** Cái so với mọi con còn lại, hết ván. */
function finishHand(s: GameState, now: number): void {
  for (const p of unsettled(s)) settle(s, p);
  s.dealerShown = true;
  if (s.handNo === s.config.totalHands) {
    s.over = true;
    s.pending = [];
  } else {
    s.pending = [{ kind: "NEXT_HAND", endsAt: s.touched ? now + NEXT_HAND_MS : null }];
  }
}

/** Con kế tiếp sau ghế `from` (vòng về cái là hết con). */
function nextTurn(s: GameState, from: number, now: number): void {
  const n = s.players.length;
  for (let seat = (from + 1) % n; seat !== s.dealer; seat = (seat + 1) % n) {
    if (!s.players[seat].settled) return waitDraw(s, s.players[seat], now);
  }
  if (unsettled(s).length === 0) return finishHand(s, now); // mọi con đều đã thắng ngay từ đầu
  waitDraw(s, s.players[s.dealer], now);
}

function deal(s: GameState, now: number): void {
  const shuffled = shuffle(fullDeck(), s.rng);
  s.rng = shuffled.nextState;
  s.deck = shuffled.result;
  for (const p of s.players) p.cards = s.deck.splice(0, 2);
  // Cái có xì bàng/xì dách → so ngay cả bàn. Không thì con nào có được ăn ngay.
  if (isSpecial(s.players[s.dealer].cards)) return finishHand(s, now);
  for (const p of unsettled(s)) if (isSpecial(p.cards)) settle(s, p);
  nextTurn(s, s.dealer, now);
}

/** Đủ người đặt thì chia bài. Người "vắng" không bắt cả bàn chờ: máy đặt giúp mức cũ. */
function tryDeal(s: GameState, now: number, force: boolean): void {
  const waiting = unsettled(s).filter((p) => p.bet === 0);
  if (!force && waiting.some((p) => !p.away)) return;
  for (const p of waiting) {
    p.bet = p.lastBet;
    p.away = true;
  }
  deal(s, now);
}

/** Hết giờ rút: máy rút giúp tới khi đủ tuổi rồi dừng (con) hoặc xét hết (cái). */
function autoPlay(s: GameState, seat: number, now: number): void {
  const p = s.players[seat];
  p.away = true;
  const done = () => (seat === s.dealer ? legalMoves(s, seat).check : legalMoves(s, seat).stand);
  while (!done()) p.cards.push(s.deck.shift()!);
  if (seat === s.dealer) finishHand(s, now);
  else nextTurn(s, seat, now);
}

export function reduce(state: GameState, action: Action): Result {
  const fail = (error: string): Result => ({ state, error });
  if (state.over) return fail("Trận đã kết thúc");
  const s: GameState = structuredClone(state);
  const top = s.pending[s.pending.length - 1];
  const { now } = action;

  if (action.type === "TIME_UP") {
    if (top.endsAt === null || now < top.endsAt) return { state }; // alarm cũ/sớm: bỏ qua
    if (top.kind === "NEED_BETS") tryDeal(s, now, true);
    else if (top.kind === "NEXT_HAND") openHand(s, now);
    else autoPlay(s, s.players.findIndex((p) => p.id === top.playerId), now);
    return { state: s };
  }

  const seat = s.players.findIndex((p) => p.id === action.playerId);
  if (seat < 0) return fail("Bạn không có trong trận này");
  const me = s.players[seat];
  me.away = false;
  s.touched = true;

  if (action.type === "NEXT_HAND") {
    if (top.kind !== "NEXT_HAND" || top.endsAt !== null) return fail("Chưa thể mở ván mới");
    openHand(s, now);
    return { state: s };
  }

  if (action.type === "BET") {
    if (top.kind !== "NEED_BETS") return fail("Đã hết lúc đặt cược");
    if (seat === s.dealer) return fail("Nhà cái không đặt cược");
    if (me.bet > 0) return fail("Bạn đã đặt cược rồi");
    if (!BETS.includes(action.amount)) return fail("Mức cược không hợp lệ");
    me.bet = me.lastBet = action.amount;
    tryDeal(s, now, false);
    return { state: s };
  }

  if (top.kind !== "NEED_DRAW" || top.playerId !== action.playerId) return fail("Chưa tới lượt bạn");
  const moves = legalMoves(s, seat);
  switch (action.type) {
    case "DRAW":
      if (!moves.draw) return fail("Bạn không rút thêm được nữa");
      me.cards.push(s.deck.shift()!);
      // Con quắc thì KHÔNG tự chuyển lượt: phải tự bấm Dừng để cả bàn không biết.
      // Cái quắc hoặc đủ 5 lá thì không còn gì để chọn, so luôn cả bàn.
      if (seat === s.dealer && !canDraw(me.cards)) finishHand(s, now);
      else waitDraw(s, me, now);
      return { state: s };
    case "STAND":
      if (!moves.stand) return fail(`Phải đủ ${PLAYER_MIN} điểm mới được dừng`);
      nextTurn(s, seat, now);
      return { state: s };
    case "CHECK_ONE": {
      if (!moves.check) return fail(`Nhà cái phải đủ ${DEALER_MIN} điểm mới được xét`);
      const target = unsettled(s).find((p) => p.id === action.targetId);
      if (!target) return fail("Không xét được người này");
      settle(s, target);
      s.dealerShown = true;
      if (unsettled(s).length === 0) finishHand(s, now);
      else waitDraw(s, me, now);
      return { state: s };
    }
    case "CHECK_ALL":
      if (!moves.check) return fail(`Nhà cái phải đủ ${DEALER_MIN} điểm mới được xét`);
      finishHand(s, now);
      return { state: s };
    default:
      return fail("Hành động không hợp lệ");
  }
}
