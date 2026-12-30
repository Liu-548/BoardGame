// T-DUEL + T-ADAPT (docs/co-chung/03-XAY-DUNG.md) — kiểm phần trận đấu chung bằng 1 game giả.
import { describe, expect, it } from "vitest";
import { makeDuelAdapter } from "../../src/shared/duel/adapter";
import type { DuelAction, DuelRules, DuelState } from "../../src/shared/duel/types";

// Game giả: đếm số, mỗi nước +1, ai đi nước thứ 5 thắng. Có lệnh "PAUSE"/"GO" để thử đồng hồ dừng.
interface Pos { n: number; turn: "x" | "o"; paused: boolean }
type Move = { step: number };
type Cmd = { type: "PAUSE" | "GO" };
const fake: DuelRules<Pos, Move, Cmd, Record<string, never>> = {
  colors: ["x", "o"],
  defaultGameConfig: () => ({}),
  sanitizeGameConfig: (raw) => (raw === undefined || (typeof raw === "object" && raw !== null) ? {} : null),
  start: () => ({ n: 0, turn: "x", paused: false }),
  turn: (p) => (p.paused ? null : p.turn),
  play(p, m, color) {
    if (color !== p.turn || p.paused) return { error: "Chưa tới lượt bạn" };
    if (m.step !== 1) return { error: "Nước đi không hợp lệ" };
    return { pos: { ...p, n: p.n + 1, turn: p.turn === "x" ? "o" : "x" } };
  },
  command: (p, c) => ({ pos: { ...p, paused: c.type === "PAUSE" } }),
  outcome: (p) => (p.n >= 5 ? { winner: p.turn === "x" ? "o" : "x", reason: "five" } : null),
  timeoutResult: (p) => (p.n === 3 ? "draw" : "loss"),
  allowsDraw: true,
  canTakeback: (p) => !p.paused,
  publicPos: (p) => ({ n: p.n }),
};
const adapter = makeDuelAdapter(fake);
const players = [{ id: "A", name: "An" }, { id: "B", name: "Bình" }];
type S = DuelState<Pos, Move, Record<string, never>>;
const T0 = 1_000_000;

// seed chẵn → người vào trước (A) cầm màu đi trước "x".
function start(time: "none" | "5+3" = "5+3"): S {
  return adapter.setup(players, 2, { time, game: {} }, T0);
}
function act(s: S, a: DuelAction<Move, Cmd>) {
  return adapter.reduce(s, a);
}
const mv = (playerId: string, now: number) => ({ type: "MOVE" as const, playerId, move: { step: 1 }, now });

describe("T-ADAPT", () => {
  it("chia màu theo seed chẵn/lẻ", () => {
    expect(adapter.setup(players, 2, adapter.defaultConfig(2), T0).players.map((p) => p.color)).toEqual(["x", "o"]);
    expect(adapter.setup(players, 3, adapter.defaultConfig(2), T0).players.map((p) => p.color)).toEqual(["o", "x"]);
  });
  it("sanitizeConfig từ chối đồng hồ lạ, nhận đồng hồ đúng", () => {
    expect(adapter.sanitizeConfig({ time: "1+0", game: {} })).toBeNull();
    expect(adapter.sanitizeConfig({ time: "toString", game: {} })).toBeNull();
    expect(adapter.sanitizeConfig(null)).toBeNull();
    expect(adapter.sanitizeConfig({ time: "15+10", game: {} })).toEqual({ time: "15+10", game: {} });
  });
  it("validateConfig: đúng 2 người", () => {
    expect(adapter.validateConfig(adapter.defaultConfig(1), 1)).not.toBeNull();
    expect(adapter.validateConfig(adapter.defaultConfig(2), 2)).toBeNull();
  });
  it("deadline null khi không giới hạn / đang dừng / hết ván", () => {
    expect(adapter.deadline(start("none"))).toBeNull();
    let s = start();
    expect(adapter.deadline(s)).toBe(T0 + 5 * 60_000);
    s = act(s, { type: "COMMAND", playerId: "A", cmd: { type: "PAUSE" }, now: T0 + 10 }).state;
    expect(adapter.deadline(s)).toBeNull();
    s = act(s, { type: "RESIGN", playerId: "B", now: T0 + 20 }).state;
    expect(adapter.deadline(s)).toBeNull();
  });
  it("viewFor: thế cờ qua publicPos, me đúng màu", () => {
    const v = adapter.viewFor(start(), "B");
    expect(v.me).toBe("o");
    expect(v.pos).toEqual({ n: 0 });
    expect(adapter.viewFor(start(), "lạ").me).toBeNull();
  });
});

describe("T-DUEL", () => {
  it("đúng/sai lượt, người lạ bị từ chối", () => {
    const s = start();
    expect(act(s, mv("B", T0)).error).toBe("Chưa tới lượt bạn");
    expect(act(s, mv("Z", T0)).error).toBeDefined();
    expect(act(s, { type: "MOVE", playerId: "A", move: null as unknown as Move, now: T0 }).error).toBeDefined();
    expect(act(s, mv("A", T0)).state.pos.n).toBe(1);
  });
  it("trừ giờ đúng + cộng giờ mỗi nước, không sửa state đầu vào", () => {
    const s = start();
    const snapshot = JSON.stringify(s);
    const after = act(s, mv("A", T0 + 7_000)).state;
    expect(JSON.stringify(s)).toBe(snapshot);
    expect(after.clock!.remainingMs.x).toBe(5 * 60_000 - 7_000 + 3_000);
    expect(after.clock!.remainingMs.o).toBe(5 * 60_000);
    expect(after.clock!.runningSince).toBe(T0 + 7_000);
  });
  it("TIME_UP sớm bị bỏ qua, đúng hạn thì thua; timeoutResult draw → hoà", () => {
    const s = start();
    expect(act(s, { type: "TIME_UP", now: T0 + 1000 }).state).toBe(s);
    const lost = act(s, { type: "TIME_UP", now: T0 + 5 * 60_000 }).state;
    expect(lost.result).toEqual({ winner: "o", reason: "timeout" });
    expect(lost.clock!.remainingMs.x).toBe(0);
    let t = s;
    for (const [id, i] of [["A", 1], ["B", 2], ["A", 3]] as const) t = act(t, mv(id, T0 + i)).state;
    expect(act(t, { type: "TIME_UP", now: T0 + 10 * 60_000 }).state.result).toEqual({ winner: null, reason: "timeout-draw" });
  });
  it("đi khi đã quá giờ (alarm chưa kịp chạy) → thua", () => {
    expect(act(start(), mv("A", T0 + 6 * 60_000)).state.result?.reason).toBe("timeout");
  });
  it("hết ván theo luật cờ → dừng đồng hồ, mọi action sau lỗi", () => {
    let s = start();
    for (let i = 0; i < 5; i++) s = act(s, mv(i % 2 ? "B" : "A", T0 + i)).state;
    expect(s.result).toEqual({ winner: "x", reason: "five" });
    expect(s.clock!.runningSince).toBeNull();
    expect(act(s, { type: "RESIGN", playerId: "A", now: T0 + 9 }).error).toBe("Ván đã kết thúc");
  });
  it("mời hoà: chỉ người kia trả lời, đi 1 nước xoá lời mời, cùng mời = đồng ý", () => {
    let s = act(start(), { type: "OFFER_DRAW", playerId: "B", now: T0 }).state;
    expect(s.drawOfferBy).toBe("o");
    expect(act(s, { type: "ANSWER_DRAW", playerId: "B", accept: true, now: T0 }).error).toBeDefined();
    expect(act(s, mv("A", T0 + 1)).state.drawOfferBy).toBeNull();
    expect(act(s, { type: "ANSWER_DRAW", playerId: "A", accept: false, now: T0 }).state.drawOfferBy).toBeNull();
    expect(act(s, { type: "ANSWER_DRAW", playerId: "A", accept: true, now: T0 }).state.result).toEqual({ winner: null, reason: "agreement" });
    s = act(s, { type: "OFFER_DRAW", playerId: "A", now: T0 + 2 }).state;
    expect(s.result).toEqual({ winner: null, reason: "agreement" });
    expect(s.clock!.runningSince).toBeNull();
  });
  it("xin thua ngoài lượt", () => {
    expect(act(start(), { type: "RESIGN", playerId: "B", now: T0 }).state.result).toEqual({ winner: "x", reason: "resign" });
  });
  it("đi lại 1 nước (đối thủ chưa đi) và 2 nước (đối thủ đã đi)", () => {
    let s = act(start(), mv("A", T0 + 1)).state; // x đi
    expect(act(s, { type: "REQUEST_TAKEBACK", playerId: "B", now: T0 }).error).toBe("Bạn chưa đi nước nào");
    s = act(s, { type: "REQUEST_TAKEBACK", playerId: "A", now: T0 + 2 }).state;
    expect(act(s, { type: "ANSWER_TAKEBACK", playerId: "A", accept: true, now: T0 }).error).toBeDefined();
    const one = act(s, { type: "ANSWER_TAKEBACK", playerId: "B", accept: true, now: T0 + 3 }).state;
    expect(one.pos).toEqual({ n: 0, turn: "x", paused: false });
    expect(one.moves).toEqual([]);
    expect(one.takebackBy).toBeNull();

    s = act(act(start(), mv("A", T0 + 1)).state, mv("B", T0 + 2)).state; // x rồi o
    s = act(s, { type: "REQUEST_TAKEBACK", playerId: "A", now: T0 + 3 }).state;
    const two = act(s, { type: "ANSWER_TAKEBACK", playerId: "B", accept: true, now: T0 + 4 }).state;
    expect(two.moves).toHaveLength(0);
    expect(two.pos.turn).toBe("x");
    expect(act(s, { type: "ANSWER_TAKEBACK", playerId: "B", accept: false, now: T0 + 4 }).state.moves).toHaveLength(2);
  });
  it("canTakeback false → từ chối; lệnh dừng/chạy đồng hồ", () => {
    let s = act(start(), mv("A", T0 + 1_000)).state;
    s = act(s, { type: "COMMAND", playerId: "B", cmd: { type: "PAUSE" }, now: T0 + 4_000 }).state;
    expect(s.clock!.runningSince).toBeNull();
    expect(s.clock!.remainingMs.o).toBe(5 * 60_000 - 3_000); // giờ của người đang đi bị trừ tới lúc dừng
    expect(act(s, { type: "REQUEST_TAKEBACK", playerId: "A", now: T0 }).error).toBeDefined();
    s = act(s, { type: "COMMAND", playerId: "A", cmd: { type: "GO" }, now: T0 + 60_000 }).state;
    expect(s.clock!.runningSince).toBe(T0 + 60_000);
    expect(s.clock!.remainingMs.o).toBe(5 * 60_000 - 3_000); // lúc dừng không tính giờ
  });
});
