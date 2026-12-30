import { describe, expect, it } from "vitest";
import { nextRandom } from "../../src/games/bang/core/rng";
import { compareHands, handValue } from "../../src/games/xi-dach/core/hand";
import { legalMoves, reduce } from "../../src/games/xi-dach/core/reduce";
import { defaultConfig, sanitizeConfig, setupGame, validateConfig } from "../../src/games/xi-dach/core/setup";
import type { Action, Card, Config, GameState } from "../../src/games/xi-dach/core/types";
import { BET_MS, BETS, NEXT_HAND_MS, START_CHIPS, TURN_MS } from "../../src/games/xi-dach/core/types";
import { viewFor } from "../../src/games/xi-dach/core/view";

/** "A K 9" → lá bài (chất không quan trọng trong xì dách). */
const cards = (text: string): Card[] => text.split(" ").map((r) => ({ rank: "A23456789TJQK".indexOf(r) + 1, suit: "s" }));
const mkPlayers = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const top = (s: GameState) => s.pending[s.pending.length - 1];
type Move = { type: "DRAW" | "STAND" | "CHECK_ALL" | "NEXT_HAND" } | { type: "BET"; amount: number } | { type: "CHECK_ONE"; targetId: string };
const act = (s: GameState, seat: number, move: Move) => reduce(s, { ...move, playerId: `p${seat}`, now: 0 } as Action);
function ok(s: GameState, seat: number, move: Move): GameState {
  const r = act(s, seat, move);
  expect(r.error).toBeUndefined();
  return r.state;
}
/** Ván dựng tay: p0 làm cái, mọi con cược 10, bài cho sẵn, đang tới lượt `turn`. */
function table(hands: string[], turn: number, deck = "2 2 2 2 2 2"): GameState {
  const s = setupGame(mkPlayers(hands.length), 1, defaultConfig(), 0);
  s.players.forEach((p, i) => {
    p.cards = cards(hands[i]);
    p.bet = i === 0 ? 0 : 10;
  });
  s.deck = cards(deck);
  s.pending = [{ kind: "NEED_DRAW", playerId: `p${turn}`, endsAt: TURN_MS }];
  return s;
}

describe("Xì dách: tính điểm", () => {
  it.each([
    ["A A", "xi_bang", 21],
    ["A K", "xi_dach", 21],
    ["A T", "xi_dach", 21],
    ["A 9", "normal", 20],
    ["A 5", "normal", 16],
    ["A 5 K", "normal", 16],
    ["A 4 6", "normal", 21],
    ["A A 9", "normal", 21],
    ["A 2 3 T", "normal", 16], // 4 lá: A chỉ tính 1
    ["A 2 3 4 5", "five", 15],
    ["K Q 2", "bust", 22],
    ["K 2 3 4 5", "bust", 24],
    ["K J", "normal", 20],
  ])("%s → %s %i", (text, kind, points) => {
    expect(handValue(cards(text))).toEqual({ kind, points });
  });
});

describe("Xì dách: con so với cái", () => {
  it.each([
    ["A A", "K 9", 3], // xì bàng ăn 3
    ["A K", "K 9", 2],
    ["A 2 3 4 5", "K J", 2], // ngũ linh ăn 2
    ["K 9", "K 8", 1],
    ["K 8", "K 8", 0],
    ["K 7", "K 8", -1],
    ["K 7", "K 6 8", 1], // cái quắc
    ["K 6 8", "K 7", -1], // con quắc
    ["K 6 8", "K 7 9", 0], // cùng quắc → hoà
    ["K 9", "A K", -2],
    ["A K", "A A", -3],
    ["A K", "A Q", 0],
    ["K 6 8", "A 2 3 4 5", -2],
    ["A 2 3 4 5", "2 2 3 4 5", 0], // cùng ngũ linh → hoà
  ])("con %s, cái %s → %i", (player, dealer, multiplier) => {
    expect(compareHands(cards(player), cards(dealer))).toBe(multiplier);
  });
});

describe("Xì dách: nhà cái", () => {
  const dealers = (config: Config, n: number) => {
    let s = setupGame(mkPlayers(n), 5, config, 0);
    const seen: number[] = [];
    while (!s.over) {
      if (top(s).kind === "NEED_BETS") seen.push(s.dealer);
      s = top(s).endsAt === null ? ok(s, 0, { type: "NEXT_HAND" }) : reduce(s, { type: "TIME_UP", now: top(s).endsAt! }).state;
    }
    return seen;
  };
  it("xoay vòng: đổi cái sau đúng số ván đã chọn", () => {
    expect(dealers({ dealerMode: "rotate", handsPerDealer: 2, totalHands: 10 }, 3)).toEqual([0, 0, 1, 1, 2, 2, 0, 0, 1, 1]);
  });
  it("cố định: chủ phòng làm cái suốt trận", () => {
    expect(dealers({ dealerMode: "fixed", handsPerDealer: 1, totalHands: 10 }, 3)).toEqual(Array(10).fill(0));
  });
  it("cấu hình lạ bị từ chối, 1 người chưa chơi được", () => {
    expect(sanitizeConfig({ dealerMode: "fixed", handsPerDealer: 3, totalHands: 10, x: 1 })).toEqual({ dealerMode: "fixed", handsPerDealer: 3, totalHands: 10 });
    for (const bad of [null, 5, {}, { dealerMode: "x", handsPerDealer: 1, totalHands: 10 }, { dealerMode: "fixed", handsPerDealer: 0, totalHands: 10 }, { dealerMode: "fixed", handsPerDealer: 1, totalHands: 1e9 }]) {
      expect(sanitizeConfig(bad)).toBeNull();
    }
    expect(validateConfig(defaultConfig(), 1)).toBeTruthy();
    expect(validateConfig(defaultConfig(), 2)).toBeNull();
  });
});

describe("Xì dách: đặt cược", () => {
  const start = () => setupGame(mkPlayers(3), 9, defaultConfig(), 0);
  it("mọi con đặt xong mới chia bài", () => {
    let s = ok(start(), 1, { type: "BET", amount: 50 });
    expect(s.players[1].cards).toEqual([]);
    s = ok(s, 2, { type: "BET", amount: 10 });
    expect(s.players.map((p) => p.cards.length)).toEqual([2, 2, 2]);
  });
  it("cái không đặt, không đặt 2 lần, không đặt mức lạ", () => {
    const s = ok(start(), 1, { type: "BET", amount: 50 });
    expect(act(s, 0, { type: "BET", amount: 10 }).error).toBeTruthy();
    expect(act(s, 1, { type: "BET", amount: 10 }).error).toBeTruthy();
    for (const amount of [15, -10, 0, NaN]) expect(act(s, 2, { type: "BET", amount }).error).toBeTruthy();
  });
  it("hết giờ: đặt mức cũ; ván sau người vắng không bắt cả bàn chờ", () => {
    let s = reduce(start(), { type: "TIME_UP", now: BET_MS }).state;
    expect(s.players.map((p) => p.bet)).toEqual([0, BETS[0], BETS[0]]);
    s = { ...start(), players: start().players.map((p, i) => ({ ...p, away: i === 2 })) };
    s = ok(s, 1, { type: "BET", amount: 20 });
    expect(s.players[2]).toMatchObject({ bet: BETS[0], away: true });
    expect(s.players[2].cards).toHaveLength(2);
  });
});

describe("Xì dách: rút, dừng, xét", () => {
  it("con dưới 16 không được dừng, đủ 16 thì được", () => {
    let s = table(["K 9", "K 5", "K 8"], 1, "A 2 2");
    expect(act(s, 1, { type: "STAND" }).error).toBeTruthy();
    s = ok(s, 1, { type: "DRAW" }); // K 5 A = 16
    expect(act(s, 2, { type: "DRAW" }).error).toBe("Chưa tới lượt bạn");
    s = ok(s, 1, { type: "STAND" });
    expect(top(s)).toMatchObject({ kind: "NEED_DRAW", playerId: "p2" });
  });
  it("con quắc: vẫn tới lượt mình, không rút thêm được, người khác không biết", () => {
    const s = ok(table(["K 9", "K 5", "K 8"], 1, "K"), 1, { type: "DRAW" });
    expect(top(s)).toMatchObject({ playerId: "p1" });
    expect(act(s, 1, { type: "DRAW" }).error).toBeTruthy();
    expect(viewFor(s, "p1").players[1].value!.kind).toBe("bust");
    expect(viewFor(s, "p2").players[1]).toMatchObject({ cards: null, value: null, settled: null, cardCount: 3 });
  });
  it("cái dưới 15 không được xét; đủ 15 xét 1 người, rút thêm rồi xét người còn lại", () => {
    let s = table(["K 4", "K 6", "K 9"], 0, "A 5");
    expect(act(s, 0, { type: "CHECK_ONE", targetId: "p1" }).error).toBeTruthy();
    expect(act(s, 0, { type: "CHECK_ALL" }).error).toBeTruthy();
    s = ok(s, 0, { type: "DRAW" }); // K 4 A = 15
    s = ok(s, 0, { type: "CHECK_ONE", targetId: "p1" }); // 16 > 15: con thắng
    expect(s.players.map((p) => p.chips)).toEqual([990, 1010, 1000]);
    expect(act(s, 0, { type: "CHECK_ONE", targetId: "p1" }).error).toBeTruthy(); // không xét 2 lần
    expect(viewFor(s, "p1").players[2].cards).toBeNull(); // người chưa xét vẫn úp
    s = ok(s, 0, { type: "DRAW" }); // 4 lá: 10+4+1+5 = 20
    s = ok(s, 0, { type: "CHECK_ALL" });
    expect(s.players.map((p) => p.chips)).toEqual([1000, 1010, 990]);
    expect(top(s).kind).toBe("NEXT_HAND");
  });
  it("cái quắc: đền mọi con chưa xét, trừ con cũng quắc", () => {
    const s = ok(table(["K 6", "K 7", "K 5 9"], 0, "K"), 0, { type: "DRAW" });
    expect(s.players.map((p) => p.chips)).toEqual([990, 1010, 1000]);
  });
  it("không xét chính mình, người lạ; con không được xét", () => {
    const s = table(["K 7", "K 7", "K 8"], 0);
    expect(act(s, 0, { type: "CHECK_ONE", targetId: "p0" }).error).toBeTruthy();
    expect(act(s, 0, { type: "CHECK_ONE", targetId: "ai-do" }).error).toBeTruthy();
    expect(act(s, 0, { type: "STAND" }).error).toBeTruthy();
    expect(act(table(["K 7", "K 7", "K 8"], 1), 1, { type: "CHECK_ALL" }).error).toBeTruthy();
    expect(act(s, 0, { type: "XYZ" } as unknown as Move).error).toBeTruthy();
  });
  it("hết giờ: con được rút giúp tới 16, cái rút tới 15 rồi xét hết", () => {
    let s = table(["2 3", "2 3", "K 8"], 1, "K A K K");
    s = reduce(s, { type: "TIME_UP", now: TURN_MS }).state;
    expect(s.players[1]).toMatchObject({ away: true });
    expect(handValue(s.players[1].cards).points).toBe(16);
    s = ok(s, 2, { type: "STAND" });
    s = reduce(s, { type: "TIME_UP", now: TURN_MS }).state;
    expect(handValue(s.players[0].cards).points).toBe(15);
    expect(s.players.map((p) => p.settled?.multiplier)).toEqual([undefined, 1, 1]);
  });
  it("A-A-9 đang 21 vẫn được rút tiếp để săn ngũ linh", () => {
    expect(legalMoves(table(["K 9", "A A 9"], 1), 1)).toEqual({ draw: true, stand: true, check: false });
  });
});

describe("Xì dách: bài đặc biệt lúc chia", () => {
  /** Tìm seed mà bài chia ra thoả `want`. */
  function dealt(want: (s: GameState) => boolean): GameState {
    for (let seed = 1; seed < 20_000; seed++) {
      const s = reduce(setupGame(mkPlayers(3), seed, defaultConfig(), 0), { type: "TIME_UP", now: BET_MS }).state;
      if (want(s)) return s;
    }
    throw new Error("không tìm được seed");
  }
  const kind = (s: GameState, seat: number) => handValue(s.players[seat].cards).kind;
  it("cái có xì dách → so ngay cả bàn", () => {
    const s = dealt((x) => kind(x, 0) === "xi_dach" && kind(x, 1) === "normal");
    expect(top(s).kind).toBe("NEXT_HAND");
    expect(s.players[1].settled).toEqual({ multiplier: -2, chips: -20 });
  });
  it("con có xì dách → ăn ngay x2, lật bài, bỏ qua lượt", () => {
    const s = dealt((x) => kind(x, 1) === "xi_dach" && kind(x, 0) === "normal" && kind(x, 2) === "normal");
    expect(s.players[1].settled).toEqual({ multiplier: 2, chips: 20 });
    expect(top(s)).toMatchObject({ kind: "NEED_DRAW", playerId: "p2" });
    expect(viewFor(s, "p2").players[1].cards).not.toBeNull();
    expect(viewFor(s, "p2").players[0].cards).toBeNull(); // bài cái vẫn úp
  });
  it("con có xì bàng → ăn ngay x3", () => {
    const s = dealt((x) => kind(x, 1) === "xi_bang" && kind(x, 0) === "normal");
    expect(s.players[1].settled!.multiplier).toBe(3);
  });
});

describe("Xì dách: giấu bài và hết trận", () => {
  it("view không lộ bộ bài hay seed", () => {
    const v = viewFor(table(["K 7", "K 7", "K 8"], 1), "p1");
    expect(v).not.toHaveProperty("deck");
    expect(v).not.toHaveProperty("rng");
    expect(v.players.map((p) => p.cards !== null)).toEqual([false, true, false]);
  });
  it("cả ván không ai bấm → dừng chờ, có người bấm thì chơi tiếp", () => {
    let s = setupGame(mkPlayers(2), 3, defaultConfig(), 0);
    while (top(s).endsAt !== null) s = reduce(s, { type: "TIME_UP", now: top(s).endsAt! }).state;
    expect(top(s)).toEqual({ kind: "NEXT_HAND", endsAt: null });
    expect(ok(s, 1, { type: "NEXT_HAND" }).handNo).toBe(2);
  });
  it("bot chơi 500 trận 2–8 người: tổng chip không đổi, đủ số ván, không kẹt", () => {
    for (let seed = 1; seed <= 500; seed++) {
      const n = 2 + (seed % 7);
      const config: Config = { dealerMode: seed % 2 ? "rotate" : "fixed", handsPerDealer: 1 + (seed % 3), totalHands: 10 };
      let s = setupGame(mkPlayers(n), seed, config, 0);
      let rng = seed * 31;
      const random = () => {
        const r = nextRandom(rng);
        rng = r.nextState;
        return r.value;
      };
      for (let steps = 0; !s.over; steps++) {
        if (steps > 5000) throw new Error(`seed ${seed} bị kẹt`);
        const t = top(s);
        const timeUp = () => reduce(s, { type: "TIME_UP", now: t.endsAt! });
        let r;
        if (t.kind === "NEXT_HAND") r = t.endsAt === null ? act(s, 0, { type: "NEXT_HAND" }) : timeUp();
        else if (random() < 0.05) r = timeUp();
        else if (t.kind === "NEED_BETS") {
          const seat = s.players.findIndex((p, i) => i !== s.dealer && p.bet === 0);
          r = act(s, seat, { type: "BET", amount: BETS[Math.floor(random() * BETS.length)] });
        } else {
          const seat = s.players.findIndex((p) => p.id === t.playerId);
          const m = legalMoves(s, seat);
          expect(m.draw || m.stand || m.check).toBe(true); // luôn có việc để làm
          const targets = s.players.filter((p, i) => i !== s.dealer && !p.settled);
          if (m.stand && (!m.draw || random() < 0.7)) r = act(s, seat, { type: "STAND" });
          else if (m.check && (!m.draw || random() < 0.7)) r = act(s, seat, random() < 0.5 ? { type: "CHECK_ALL" } : { type: "CHECK_ONE", targetId: targets[0].id });
          else r = act(s, seat, { type: "DRAW" });
        }
        expect(r.error).toBeUndefined();
        s = r.state;
        if (s.players.reduce((sum, p) => sum + p.chips, 0) !== n * START_CHIPS) throw new Error(`seed ${seed}: lệch tổng chip`);
      }
      expect(s.handNo).toBe(10);
    }
  }, 30_000); // máy chậm có thể quá 5 giây mặc định
  it("ván sau tự mở khi hết giờ xem kết quả", () => {
    const s = ok(table(["K 8", "K 7", "K 9"], 0), 0, { type: "CHECK_ALL" });
    expect(reduce(s, { type: "TIME_UP", now: NEXT_HAND_MS }).state).toMatchObject({ handNo: 2, dealer: 1 });
  });
});
