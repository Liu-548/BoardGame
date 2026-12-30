// reduceDuel — phần "trận đấu 2 người" dùng chung 3 game cờ (02 chung mục 3, 4). Thuần, không sửa state vào.
import type { DuelAction, DuelClock, DuelResult, DuelRules, DuelState } from "./types";

type Result<P, M, C> = { state: DuelState<P, M, C>; error?: string };

const GENERIC = "Bạn không thể làm việc này lúc này"; // K-35

export function otherColor(rules: { colors: readonly [string, string] }, color: string): string {
  return rules.colors[0] === color ? rules.colors[1] : rules.colors[0];
}

// K-40: giờ còn lại thật của `color` lúc `now`.
export function remainingMs(clock: DuelClock, turn: string | null, color: string, now: number): number {
  const running = turn === color && clock.runningSince !== null ? now - clock.runningSince : 0;
  return clock.remainingMs[color] - running;
}

// K-41: hạn giờ cho alarm của BaseRoom.
export function duelDeadline<P, M, X, C>(rules: DuelRules<P, M, X, C>, s: DuelState<P, M, C>): number | null {
  if (s.result || !s.clock || s.clock.runningSince === null) return null;
  const turn = rules.turn(s.pos);
  return turn === null ? null : s.clock.runningSince + s.clock.remainingMs[turn];
}

// Trừ thời gian đã chạy của người đang tới lượt, đặt lại mốc = now. Trả null nếu người đó đã hết giờ.
function settle(clock: DuelClock, turn: string | null, now: number): DuelClock | null {
  if (turn === null || clock.runningSince === null) return { ...clock, runningSince: now };
  const left = clock.remainingMs[turn] - (now - clock.runningSince);
  if (left <= 0) return null;
  return { ...clock, remainingMs: { ...clock.remainingMs, [turn]: left }, runningSince: now };
}

// Sau mỗi thay đổi: đồng hồ chạy cho người tới lượt, dừng nếu không ai đi / hết ván.
function rest(clock: DuelClock | null, running: boolean): DuelClock | null {
  return clock && !running ? { ...clock, runningSince: null } : clock;
}

// K-42: hết giờ → thua, trừ khi luật cờ bảo hoà (cờ vua: đối thủ không đủ quân chiếu hết).
function timeout<P, M, X, C>(rules: DuelRules<P, M, X, C>, s: DuelState<P, M, C>): DuelState<P, M, C> {
  const flagged = rules.turn(s.pos)!;
  const draw = rules.timeoutResult?.(s.pos, flagged) === "draw";
  const result: DuelResult = draw ? { winner: null, reason: "timeout-draw" } : { winner: otherColor(rules, flagged), reason: "timeout" };
  const clock = s.clock ? { ...s.clock, remainingMs: { ...s.clock.remainingMs, [flagged]: 0 }, runningSince: null } : null;
  return { ...s, clock, result, drawOfferBy: null, takebackBy: null };
}

// Kết thúc ván ngay (xin thua, đồng ý hoà): chốt giờ người đang đi rồi dừng đồng hồ.
function finish<P, M, X, C>(rules: DuelRules<P, M, X, C>, s: DuelState<P, M, C>, now: number, result: DuelResult): Result<P, M, C> {
  const clock = s.clock ? settle(s.clock, rules.turn(s.pos), now) : null;
  if (s.clock && !clock) return { state: timeout(rules, s) };
  return { state: { ...s, clock: rest(clock, false), result, drawOfferBy: null, takebackBy: null } };
}

// K-12/K-33: dựng lại thế cờ = chơi lại các nước còn giữ từ thế đầu.
export function replay<P, M, X, C>(rules: DuelRules<P, M, X, C>, config: C, moves: { color: string; move: M }[]): P {
  let pos = rules.start(config);
  for (const m of moves) {
    const r = rules.play(pos, m.move, m.color);
    if ("error" in r) throw new Error(`replay: nước đã lưu không còn hợp lệ (${r.error})`);
    pos = r.pos;
  }
  return pos;
}

export function reduceDuel<P, M, X, C>(rules: DuelRules<P, M, X, C>, s: DuelState<P, M, C>, a: DuelAction<M, X>): Result<P, M, C> {
  const fail = (error: string): Result<P, M, C> => ({ state: s, error });

  if (a.type === "TIME_UP") {
    const deadline = duelDeadline(rules, s);
    if (deadline === null || a.now < deadline) return { state: s }; // alarm sớm hoặc thừa → bỏ qua
    return { state: timeout(rules, s) };
  }
  if (s.result) return fail("Ván đã kết thúc"); // K-30
  const me = s.players.find((p) => p.id === a.playerId);
  if (!me) return fail(GENERIC);
  const color = me.color;
  const other = otherColor(rules, color);
  const turn = rules.turn(s.pos);

  switch (a.type) {
    case "MOVE": {
      if (turn !== color) return fail("Chưa tới lượt bạn");
      if (typeof a.move !== "object" || a.move === null) return fail("Nước đi không hợp lệ");
      let clock = s.clock ? settle(s.clock, turn, a.now) : null;
      if (s.clock && !clock) return { state: timeout(rules, s) }; // đi khi đã hết giờ (alarm chưa kịp chạy)
      const r = rules.play(s.pos, a.move, color);
      if ("error" in r) return fail(r.error);
      if (clock) clock = { ...clock, remainingMs: { ...clock.remainingMs, [color]: clock.remainingMs[color] + clock.incMs } };
      const result = rules.outcome(r.pos);
      const running = !result && rules.turn(r.pos) !== null;
      // K-31 (5): đi 1 nước = từ chối mọi lời mời đang treo.
      return {
        state: { ...s, pos: r.pos, moves: [...s.moves, { color, move: a.move }], clock: rest(clock, running), drawOfferBy: null, takebackBy: null, result },
      };
    }
    case "COMMAND": {
      if (!rules.command) return fail(GENERIC);
      if (typeof a.cmd !== "object" || a.cmd === null) return fail(GENERIC);
      const r = rules.command(s.pos, a.cmd, color);
      if ("error" in r) return fail(r.error);
      // K-32: lệnh không đụng giờ của ai; chỉ bật/tắt đồng hồ khi lượt đổi giữa "có người đi" và "không ai đi".
      const clock = s.clock ? settle(s.clock, turn, a.now) : null;
      if (s.clock && !clock) return { state: timeout(rules, s) };
      const result = rules.outcome(r.pos);
      const running = !result && rules.turn(r.pos) !== null;
      return { state: { ...s, pos: r.pos, clock: rest(clock, running), result } };
    }
    case "RESIGN": // K-34: bất cứ lúc nào
      return finish(rules, s, a.now, { winner: other, reason: "resign" });
    case "OFFER_DRAW": {
      if (!rules.allowsDraw) return fail("Trò này không có hoà");
      if (s.drawOfferBy === other) return finish(rules, s, a.now, { winner: null, reason: "agreement" }); // K-33: đối thủ đang mời = đồng ý
      if (s.drawOfferBy === color) return fail("Bạn đã mời hoà rồi");
      return { state: { ...s, drawOfferBy: color } };
    }
    case "ANSWER_DRAW": {
      if (s.drawOfferBy !== other) return fail(GENERIC);
      if (a.accept === true) return finish(rules, s, a.now, { winner: null, reason: "agreement" });
      return { state: { ...s, drawOfferBy: null } };
    }
    case "REQUEST_TAKEBACK": {
      if (rules.canTakeback?.(s.pos) === false) return fail("Lúc này không xin đi lại được");
      if (!s.moves.some((m) => m.color === color)) return fail("Bạn chưa đi nước nào");
      if (s.takebackBy !== null) return fail(s.takebackBy === color ? "Đang chờ đối thủ trả lời" : "Hãy trả lời yêu cầu của đối thủ trước");
      return { state: { ...s, takebackBy: color } };
    }
    case "ANSWER_TAKEBACK": {
      if (s.takebackBy !== other) return fail(GENERIC);
      if (a.accept !== true) return { state: { ...s, takebackBy: null } };
      // Bỏ từ nước cuối của người xin trở về sau (1 hoặc 2 nước). Giờ còn lại giữ nguyên.
      let cut = s.moves.length - 1;
      while (cut >= 0 && s.moves[cut].color !== other) cut--;
      const moves = s.moves.slice(0, cut);
      const pos = replay(rules, s.config.game, moves);
      let clock = s.clock ? settle(s.clock, turn, a.now) : null;
      if (s.clock && !clock) return { state: timeout(rules, s) };
      clock = rest(clock, rules.turn(pos) !== null);
      return { state: { ...s, pos, moves, clock, takebackBy: null, drawOfferBy: null } };
    }
  }
  return fail(GENERIC);
}
