// reduce(state, action) => state mới. Thuần: không sửa state truyền vào.
import { bestScore, compareScores, handName } from "./hand";
import { dealHand } from "./setup";
import type { Action, GameState, HandResult, PokerPlayer, PotResult } from "./types";
import { AWAY_TURN_MS, NEXT_HAND_MS, TURN_MS } from "./types";

type Result = { state: GameState; error?: string };

/** Còn quyền hành động: chưa bỏ bài và chưa tất tay. */
const canAct = (p: PokerPlayer) => p.inHand && p.chips > 0;

/** Những gì ghế `seat` được làm khi tới lượt. Client dùng chung để vẽ nút. */
export function legalMoves(s: GameState, seat: number) {
  const p = s.players[seat];
  const toCall = Math.min(s.currentBet - p.bet, p.chips);
  const maxRaiseTo = p.bet + p.chips;
  // Đã hành động rồi mà lại tới lượt = có người tất tay thiếu mức tố: chỉ được theo hoặc bỏ.
  // Đối thủ tất tay hết thì tố thêm cũng vô nghĩa.
  const canRaise = !p.acted && maxRaiseTo > s.currentBet && s.players.some((o) => o !== p && canAct(o));
  return { toCall, canRaise, minRaiseTo: Math.min(s.currentBet + s.minRaise, maxRaiseTo), maxRaiseTo };
}

function putChips(p: PokerPlayer, amount: number): void {
  p.chips -= amount;
  p.bet += amount;
  p.committed += amount;
}

/** Sau hành động của ghế `from`: tìm người kế, hoặc mở lá chung, hoặc kết thúc ván. */
export function continueHand(s: GameState, from: number, now: number): void {
  const n = s.players.length;
  const contenders = s.players.filter((p) => p.inHand);
  if (contenders.length === 1) return finishHand(s, now);

  // Chỉ còn 1 người chưa tất tay và đã cược đủ so với những người kia → không còn gì để cược.
  const actors = contenders.filter(canAct);
  const highestAllIn = Math.max(0, ...contenders.filter((p) => !canAct(p)).map((p) => p.bet));
  const bettingClosed = actors.length === 0 || (actors.length === 1 && actors[0].bet >= highestAllIn);
  if (!bettingClosed) {
    for (let i = 1; i <= n; i++) {
      const p = s.players[(from + i) % n];
      if (canAct(p) && (!p.acted || p.bet < s.currentBet)) {
        s.pending = [{ kind: "NEED_BET", playerId: p.id, endsAt: now + (p.away ? AWAY_TURN_MS : TURN_MS) }];
        return;
      }
    }
  }

  if (s.board.length === 5) return finishHand(s, now);
  s.board.push(...s.deck.splice(0, s.board.length === 0 ? 3 : 1));
  for (const p of s.players) {
    p.bet = 0;
    p.acted = false;
    if (canAct(p)) p.lastAction = null;
  }
  s.currentBet = 0;
  s.minRaise = s.smallBlind * 2;
  continueHand(s, s.button, now);
}

/** Chia hũ: mỗi mức cược của người còn bài tạo 1 hũ, ai cược tới mức đó thì được tranh. */
function splitPots(s: GameState): Pick<HandResult, "pots" | "returned"> {
  const n = s.players.length;
  // Chip lẻ không chia đều được về người ngồi gần bên trái nút nhất.
  const order = Array.from({ length: n }, (_, i) => s.players[(s.button + 1 + i) % n]).filter((p) => p.inHand);
  const levels = [...new Set(order.map((p) => p.committed))].sort((a, b) => a - b);
  const pots: PotResult[] = [];
  let returned: HandResult["returned"] = null;
  let previous = 0;
  for (const level of levels) {
    const amount = s.players.reduce((sum, p) => sum + Math.max(0, Math.min(p.committed, level) - previous), 0);
    previous = level;
    const eligible = order.filter((p) => p.committed >= level);
    if (eligible.length === 1 && order.length > 1) {
      returned = { playerId: eligible[0].id, amount };
      continue;
    }
    const scores = eligible.map((p) => (order.length > 1 ? bestScore([...p.hole, ...s.board]) : []));
    const best = scores.reduce((a, b) => (compareScores(b, a) > 0 ? b : a));
    const winners = eligible.filter((_, i) => compareScores(scores[i], best) === 0);
    const share = Math.floor(amount / winners.length);
    const odd = amount % winners.length;
    pots.push({ amount, winners: winners.map((p, i) => ({ playerId: p.id, amount: share + (i < odd ? 1 : 0) })) });
  }
  return { pots, returned };
}

function finishHand(s: GameState, now: number): void {
  const contenders = s.players.filter((p) => p.inHand);
  const { pots, returned } = splitPots(s);
  const byId = (id: string) => s.players.find((p) => p.id === id)!;
  for (const win of pots.flatMap((pot) => pot.winners)) byId(win.playerId).chips += win.amount;
  if (returned) byId(returned.playerId).chips += returned.amount;
  s.result = {
    pots,
    returned,
    shown:
      contenders.length === 1
        ? []
        : contenders.map((p) => ({ playerId: p.id, cards: p.hole, handName: handName(bestScore([...p.hole, ...s.board])) })),
  };

  // Hết chip = bị loại. Cùng bị loại trong 1 ván: ai vào ván nhiều chip hơn thì hạng cao hơn.
  const busted = s.players.filter((p) => p.place === null && p.chips === 0).sort((a, b) => a.committed - b.committed);
  let place = s.players.filter((p) => p.place === null).length;
  for (const p of busted) p.place = place--;
  const alive = s.players.filter((p) => p.place === null);
  if (alive.length === 1) {
    alive[0].place = 1;
    s.over = true;
    s.pending = [];
    return;
  }
  s.pending = [{ kind: "NEXT_HAND", endsAt: s.touched ? now + NEXT_HAND_MS : null }];
}

export function reduce(state: GameState, action: Action): Result {
  const fail = (error: string): Result => ({ state, error });
  if (state.over) return fail("Trận đã kết thúc");
  const s: GameState = structuredClone(state);
  const top = s.pending[s.pending.length - 1];

  if (action.type === "TIME_UP") {
    if (top.endsAt === null || action.now < top.endsAt) return { state }; // alarm cũ/sớm: bỏ qua
    if (top.kind === "NEXT_HAND") {
      dealHand(s, action.now);
      return { state: s };
    }
    const seat = s.players.findIndex((p) => p.id === top.playerId);
    s.players[seat].away = true;
    return bet(s, seat, { ...action, type: legalMoves(s, seat).toCall === 0 ? "CHECK" : "FOLD", playerId: top.playerId });
  }

  const seat = s.players.findIndex((p) => p.id === action.playerId);
  if (seat < 0) return fail("Bạn không có trong trận này");
  if (action.type === "NEXT_HAND") {
    if (top.kind !== "NEXT_HAND" || top.endsAt !== null) return fail("Chưa thể chia ván mới");
    dealHand(s, action.now);
    return { state: s };
  }
  if (top.kind !== "NEED_BET" || top.playerId !== action.playerId) return fail("Chưa tới lượt bạn");
  s.players[seat].away = false;
  s.touched = true;
  const result = bet(s, seat, action);
  return result.error ? fail(result.error) : result;
}

/** Áp 1 hành động cược vào `s` (bản sao). */
function bet(s: GameState, seat: number, action: Exclude<Action, { type: "TIME_UP" | "NEXT_HAND" }>): Result {
  const fail = (error: string): Result => ({ state: s, error });
  const p = s.players[seat];
  const { toCall, canRaise, minRaiseTo, maxRaiseTo } = legalMoves(s, seat);
  switch (action.type) {
    case "FOLD":
      if (toCall === 0) return fail("Không ai cược thêm, bạn cứ xem bài miễn phí");
      p.inHand = false;
      p.lastAction = "fold";
      break;
    case "CHECK":
      if (toCall > 0) return fail("Đang có người cược, bạn phải theo hoặc bỏ");
      p.lastAction = "check";
      break;
    case "CALL":
      if (toCall === 0) return fail("Không có gì để theo");
      putChips(p, toCall);
      p.lastAction = p.chips === 0 ? "all_in" : "call";
      break;
    case "RAISE": {
      if (!canRaise) return fail("Bạn không được tố lúc này");
      if (!Number.isInteger(action.to) || action.to < minRaiseTo || action.to > maxRaiseTo) return fail("Mức tố không hợp lệ");
      const raisedBy = action.to - s.currentBet;
      // Tất tay thiếu mức tố thì KHÔNG mở lại quyền tố cho người đã hành động.
      // shortcut: nhiều lần tất tay thiếu cộng dồn đủ 1 mức tố vẫn không mở lại, sửa nếu nhóm bạn chơi theo luật giải đấu.
      if (raisedBy >= s.minRaise) {
        s.minRaise = raisedBy;
        for (const other of s.players) other.acted = false;
      }
      s.currentBet = action.to;
      putChips(p, action.to - p.bet);
      p.lastAction = p.chips === 0 ? "all_in" : "raise";
      break;
    }
    default:
      return fail("Hành động không hợp lệ");
  }
  p.acted = true;
  continueHand(s, seat, action.now);
  return { state: s };
}
