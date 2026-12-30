import { describe, expect, it } from "vitest";
import { nextRandom } from "../../src/games/bang/core/rng";
import { beats, classify, hasFourPairs, instantWinName, sortCards } from "../../src/games/tien-len/core/combo";
import { reduce } from "../../src/games/tien-len/core/reduce";
import { defaultConfig, sanitizeConfig, setupGame, validateConfig } from "../../src/games/tien-len/core/setup";
import type { Action, Card, GameState } from "../../src/games/tien-len/core/types";
import { AWAY_TURN_MS, NEXT_HAND_MS, TURN_MS } from "../../src/games/tien-len/core/types";
import { viewFor } from "../../src/games/tien-len/core/view";

/** "3s Th 2d" → lá bài. */
const cards = (text: string): Card[] =>
  text.split(" ").filter(Boolean).map((t) => ({ rank: "A23456789TJQK".indexOf(t[0]) + 1, suit: t[1] as Card["suit"] }));
const combo = (text: string) => classify(cards(text))!;
const mkPlayers = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const top = (s: GameState) => s.pending[s.pending.length - 1];
const turn = (s: GameState) => { const t = top(s); return t.kind === "NEED_PLAY" ? Number(t.playerId.slice(1)) : -1; };
const act = (s: GameState, seat: number, text: string | null) =>
  reduce(s, (text === null ? { type: "PASS", playerId: `p${seat}`, now: 0 } : { type: "PLAY", playerId: `p${seat}`, cards: cards(text), now: 0 }) as Action);
/** Chuỗi nước đi: "0:3s" = ghế 0 đánh 3 bích, "1:" = ghế 1 bỏ lượt. */
function run(s: GameState, ...moves: string[]): GameState {
  for (const m of moves) {
    const [seat, text] = m.split(":");
    const r = act(s, Number(seat), text || null);
    expect(r.error, m).toBeUndefined();
    s = r.state;
  }
  return s;
}
/** Ván dựng tay, ghế 0 mở vòng, ai cũng đã đánh ít nhất 1 lá (không cóng) trừ khi `played` nói khác. */
function table(hands: string[], played = hands.map(() => true)): GameState {
  const s = setupGame(mkPlayers(hands.length), 1, defaultConfig(), 0);
  s.players.forEach((p, i) => Object.assign(p, { hand: sortCards(cards(hands[i])), played: played[i], score: 0, delta: 0, place: 0 }));
  s.mustPlay = s.instantWin = null;
  s.pending = [{ kind: "NEED_PLAY", playerId: "p0", endsAt: TURN_MS }];
  return s;
}
const deltas = (s: GameState) => s.players.map((p) => p.delta);

describe("Tiến lên: nhận bộ", () => {
  it.each([
    ["3s", "single"],
    ["2s 2h", "pair"],
    ["9s 9h 9d", "triple"],
    ["9s 9h 9d 9c", "quad"],
    ["3s 4h 5d", "straight"],
    ["Qs Kh Ad", "straight"],
    ["3s 4s 5s 6s 7s 8s 9s Ts Js Qs Ks As", "straight"],
    ["3s 3h 4s 4h 5s 5h", "pairs"],
    ["Js Jh Qs Qh Ks Kh As Ah", "pairs"],
  ])("%s → %s", (text, kind) => expect(combo(text).kind).toBe(kind));

  it.each(["", "3s 4h", "3s 3h 4s", "Ks Ah 2d", "As 2h 3d", "Ks Kh As Ah 2s 2h", "3s 3h 4s 4h", "3s 3h 3d 4s 4h 5s", "3s 5s 7s", "3s 3h 5s 5h 6s 6h"])(
    "'%s' không thành bộ",
    (text) => expect(classify(cards(text))).toBeNull(),
  );
});

describe("Tiến lên: đè và chặt", () => {
  it.each([
    ["4s", "3h", true],
    ["3c", "3s", true], // bích < chuồn < rô < cơ
    ["3d", "3c", true],
    ["3h", "3d", true],
    ["2s", "Ah", true],
    ["2h", "2d", true],
    ["3d 3h", "3s 3c", true],
    ["3s 3c", "3d 3h", false],
    ["4s 5s 6h", "4h 5h 6d", true],
    ["4s 5s 6s 7s", "3s 4h 5d", false], // khác số lá
    ["5s 5h", "4s", false],
    ["3s 3c 4s 4c 5s 5c", "2h", true], // 3 đôi thông chặt 1 heo
    ["3s 3c 4s 4c 5s 5c", "Ah", false],
    ["3s 3c 4s 4c 5s 5c", "2s 2h", false],
    ["3s 3c 3d 3h", "2h", true],
    ["3s 3c 3d 3h", "2s 2h", true],
    ["3s 3c 3d 3h", "2s 2h 2d", false],
    ["3s 3c 3d 3h", "Js Jh Qs Qh Ks Kh", true],
    ["4s 4c 4d 4h", "3s 3c 3d 3h", true],
    ["3s 3c 4s 4c 5s 5c 6s 6c", "As Ac Ad Ah", true], // 4 đôi thông chặt tứ quý
    ["3s 3c 4s 4c 5s 5c 6s 6c", "2s 2h", true],
    ["3s 3c 4s 4c 5s 5c 6s 6c", "Js Jh Qs Qh Ks Kh", true],
    ["As Ac Ad Ah", "3s 3c 4s 4c 5s 5c 6s 6c", false],
    ["3s 3c 4s 4c 5s 5c 6s 6c", "Ah", false],
  ])("%s đè %s: %s", (a, b, expected) => expect(beats(combo(a), combo(b))).toBe(expected));

  it("tìm 4 đôi thông trên tay, lấy đôi cao nhất để so", () => {
    expect(hasFourPairs(cards("3s 3c 4s 4c 5s 5c 6s 6c 6h"), combo("2h"))).toBe(true);
    expect(hasFourPairs(cards("3s 3c 4s 4c 5s 5c 6s 6h"), combo("3d 3h 4d 4h 5d 5h 6c 6d"))).toBe(true);
    expect(hasFourPairs(cards("3s 3c 4s 4c 5s 5c 7s 7c"), combo("2h"))).toBe(false);
    expect(hasFourPairs(cards("Qs Qc Ks Kc As Ac 2s 2c"), combo("2h"))).toBe(false);
  });

  it.each([
    ["3s 4h 5d 6s 7s 8s 9s Ts Js Qs Ks As 2h", "sảnh rồng"],
    ["2s 2c 2d 2h 3s 5s 7s 9s Js Ks 4h 6h 8h", "tứ quý heo"],
    ["3s 3c 4s 4c 5s 5c 6s 6c 7s 7c 9s Js Ks", "5 đôi thông"],
    ["3s 3c 5s 5c 7s 7c 9s 9c Js Jc Ks Kc As", "6 đôi"],
    ["3s 3c 3d 3h 7s 7c 9s 9c Js Jc Ks Kc As", "6 đôi"],
    ["3s 3c 4s 4c 5s 5c 6s 6c 8s 8c 9s Js Ks", null],
    ["Ts Tc Js Jc Qs Qc Ks Kc As Ac 2s 3h 4h", "5 đôi thông"],
    ["Js Jc Qs Qc Ks Kc As Ac 2s 2h 4s 5s 6s", null], // đôi thông không tính heo
  ])("tới trắng: %s → %s", (text, name) => expect(instantWinName(cards(text))).toBe(name));
});

describe("Tiến lên: một ván", () => {
  it("ván đầu: người có lá nhỏ nhất đi trước và phải đánh lá đó", () => {
    let seed = 1;
    let s = setupGame(mkPlayers(3), seed, defaultConfig(), 0);
    while (s.instantWin) s = setupGame(mkPlayers(3), ++seed, defaultConfig(), 0);
    expect(s.players.every((p) => p.hand.length === 13)).toBe(true);
    const seat = turn(s);
    const all = sortCards(s.players.flatMap((p) => p.hand));
    expect(s.players[seat].hand[0]).toEqual(all[0]);
    const play = (c: Card) => reduce(s, { type: "PLAY", playerId: `p${seat}`, cards: [c], now: 0 });
    expect(play(s.players[seat].hand[5]).error).toMatch(/nhỏ nhất/);
    expect(play(all[0]).error).toBeUndefined();
    expect(viewFor(s, `p${seat}`).mustPlay).toEqual(all[0]);
    expect(viewFor(s, `p${(seat + 1) % 3}`).mustPlay).toBeNull();
  });

  it("bỏ lượt là nghỉ hết vòng, người thắng vòng mở vòng mới", () => {
    let s = table(["3s 9s Ks", "4s Ts Kc", "5s Js Kd"]);
    s = run(s, "0:3s", "1:", "2:5s", "0:9s");
    expect(turn(s)).toBe(2); // ghế 1 đã bỏ lượt
    s = run(s, "2:Js", "0:");
    expect(s.top).toBeNull();
    expect(turn(s)).toBe(2);
    expect(s.players.every((p) => !p.passed)).toBe(true);
    expect(act(s, 2, null).error).toMatch(/phải đánh/);
  });

  it("về nhất, nhì, ba, bét: +2 +1 -1 -2", () => {
    const s = run(table(["3s", "4s", "5s", "6s 7s"]), "0:3s", "1:4s", "2:5s");
    expect(deltas(s)).toEqual([2, 1, -1, -2]);
    expect(s.players.map((p) => p.place)).toEqual([1, 2, 3, 4]);
    expect(s.players.map((p) => p.score)).toEqual([2, 1, -1, -2]);
    expect(top(s).kind).toBe("NEXT_HAND");
  });

  it("thiếu người: giữ điểm nhất, nhì, bét của bàn 4 người", () => {
    expect(deltas(run(table(["3s", "4s", "5s 6s"]), "0:3s", "1:4s"))).toEqual([2, 1, -2]);
    expect(deltas(run(table(["3s", "5s 6s"]), "0:3s"))).toEqual([2, -2]);
  });

  it("thối heo: chỉ người bét bị trừ thêm, đen 1 đỏ 2", () => {
    expect(deltas(run(table(["3s", "4s 2s 2h"]), "0:3s"))).toEqual([2, -5]);
  });

  it("cóng: chưa đánh lá nào khi có người về nhất, trừ 4 cộng thối heo", () => {
    let s = run(table(["3s", "4s 5s", "6s 2d", "7s 8s"], [false, true, false, true]), "0:3s");
    expect(s.players.map((p) => p.cong)).toEqual([false, false, true, false]);
    expect(turn(s)).toBe(1);
    s = run(s, "1:4s");
    expect(turn(s)).toBe(3); // người cóng không được đi nữa
    s = run(s, "3:", "1:5s");
    expect(deltas(s)).toEqual([2, 1, -6, -1]); // người cóng chịu bét, người cuối chỉ là ba
  });

  it("cả bàn cóng thì hết ván ngay", () => {
    const s = run(table(["3s", "4s", "5s"], [false, false, false]), "0:3s");
    expect(deltas(s)).toEqual([2, -4, -4]);
    expect(top(s).kind).toBe("NEXT_HAND");
  });

  it("chặt heo: người chặt được cộng, người bị chặt bị trừ", () => {
    const s = run(table(["2h 3s 4s", "5s 5c 5d 5h 9s", "Ks Kc"]), "0:2h", "1:5s 5c 5d 5h");
    expect(deltas(s)).toEqual([-2, 2, 0]);
    expect(s.chop).toEqual({ by: 1, victim: 0, points: 2 });
    expect(deltas(run(table(["2s 2h 3s", "5s 5c 5d 5h 9s", "Ks Kc"]), "0:2s 2h", "1:5s 5c 5d 5h"))).toEqual([-3, 3, 0]);
    // Heo lớn đè heo nhỏ không phải là chặt.
    expect(deltas(run(table(["2s 3s", "2h 9s", "Ks Kc"]), "0:2s", "1:2h"))).toEqual([0, 0, 0]);
  });

  it("người vừa hết bài vẫn bị chặt heo", () => {
    const s = run(table(["2h", "5s 5c 5d 5h 9s", "Ks Kc"]), "0:2h", "1:5s 5c 5d 5h");
    expect(deltas(s)).toEqual([0, 2, 0]);
  });

  it("4 đôi thông: đã bỏ lượt vẫn được hỏi, chỉ hỏi 1 lần cho mỗi bộ trên bàn", () => {
    const four = "6s 6c 7s 7c 8s 8c 9s 9c";
    let s = table(["3s 2h 4s", `${four} Ks`, "Ts Js Qs"]);
    s = run(s, "0:3s", "1:", "2:Ts", "0:2h");
    expect(turn(s)).toBe(1);
    expect(act(s, 1, "Ks").error).toBeDefined();
    const chopped = run(s, `1:${four}`);
    expect(deltas(chopped)).toEqual([-2, 2, 0]);
    s = run(s, "1:");
    expect(turn(s)).toBe(2);
    s = run(s, "2:"); // không hỏi ghế 1 lần nữa, hết vòng
    expect(s.top).toBeNull();
    expect(turn(s)).toBe(0);
  });

  it("đã bỏ lượt thì chỉ được đánh 4 đôi thông", () => {
    const s = run(table(["3s 2h 4s", "6s 6c 7s 7c 8s 8c 9s 9c 9d 9h", "Ts Js"]), "0:3s", "1:", "2:", "0:4s");
    expect(turn(s)).toBe(1); // vòng mới nên lại được đánh như thường
    const again = run(table(["3s 2h 4s", "6s 6c 7s 7c 8s 8c 9s 9c 9d 9h", "Ts Js"]), "0:3s", "1:", "2:Ts", "0:2h");
    expect(act(again, 1, "9s 9c 9d 9h").error).toMatch(/4 đôi thông/);
  });

  it("người thắng vòng đã hết bài thì người ngồi sau mở vòng", () => {
    const s = run(table(["Ks", "4s 5s", "6s 7s"]), "0:Ks", "1:", "2:");
    expect(s.top).toBeNull();
    expect(turn(s)).toBe(1);
  });

  it("chặn nước sai và dữ liệu bậy từ client", () => {
    const s = run(table(["3s 4s 9s", "5s 6s", "7s 8s"]), "0:4s");
    expect(act(s, 0, "9s").error).toMatch(/Chưa tới lượt/);
    expect(act(s, 1, "7s").error).toMatch(/không có/);
    expect(act(s, 1, "5s 5s").error).toMatch(/không có/);
    expect(act(s, 1, "5s 6s").error).toMatch(/không thành bộ/);
    for (const bad of [null, "x", {}, [null], [{}], []]) {
      const r = reduce(s, { type: "PLAY", playerId: "p1", cards: bad, now: 0 } as unknown as Action);
      expect(r.error).toBeDefined();
      expect(r.state).toBe(s);
    }
  });

  it("tới trắng: thắng ngay, mỗi người còn lại trừ 2", () => {
    let found = 0;
    for (let seed = 0; seed < 4000 && found < 3; seed++) {
      const s = setupGame(mkPlayers(4), seed, defaultConfig(), 0);
      if (!s.instantWin) continue;
      found++;
      expect([...deltas(s)].sort((a, b) => a - b)).toEqual([-2, -2, -2, 6]);
      expect(top(s)).toEqual({ kind: "NEXT_HAND", endsAt: NEXT_HAND_MS });
      expect(viewFor(s, "p0").players.every((p) => p.hand?.length === 13)).toBe(true);
    }
    expect(found).toBe(3);
  });

  it("ván sau người về nhất đi trước, không bắt đánh lá nhỏ nhất", () => {
    let s = table(["3s 4s", "Ks 5s", "6s 7s"]);
    s = run(s, "0:3s", "1:Ks", "2:", "0:", "1:5s");
    s = run(s, "2:7s", "0:", "2:6s");
    s = reduce(s, { type: "TIME_UP", now: NEXT_HAND_MS }).state;
    expect(s.handNo).toBe(2);
    if (!s.instantWin) expect(turn(s)).toBe(1);
    expect(s.mustPlay).toBeNull();
  });
});

describe("Tiến lên: hết giờ, cấu hình, giấu bài", () => {
  it("hết giờ: mở vòng thì đánh lá nhỏ nhất, còn lại bỏ lượt; lượt sau chờ ngắn hơn", () => {
    let s = table(["3s 4s 5s", "6s 7s", "8s 9s"]);
    expect(reduce(s, { type: "TIME_UP", now: TURN_MS - 1 }).state).toBe(s);
    s = reduce(s, { type: "TIME_UP", now: TURN_MS }).state;
    expect(s.top?.cards).toEqual(cards("3s"));
    s = reduce(s, { type: "TIME_UP", now: 2 * TURN_MS }).state;
    expect(s.players[1].passed).toBe(true);
    s = reduce(s, { type: "PASS", playerId: "p2", now: 2 * TURN_MS }).state;
    expect(top(s).endsAt).toBe(2 * TURN_MS + AWAY_TURN_MS);
  });

  it("cả ván không ai bấm thì dừng, bấm mới mở tiếp", () => {
    let s = setupGame(mkPlayers(4), 5, defaultConfig(), 0);
    for (let i = 0; i < 500 && top(s).endsAt !== null; i++) s = reduce(s, { type: "TIME_UP", now: top(s).endsAt! }).state;
    expect(top(s)).toEqual({ kind: "NEXT_HAND", endsAt: null });
    expect(reduce(s, { type: "NEXT_HAND", playerId: "p2", now: 0 }).state.handNo).toBe(s.handNo + 1);
  });

  it("cấu hình", () => {
    expect(sanitizeConfig({ totalHands: 5, x: 1 })).toEqual({ totalHands: 5 });
    for (const bad of [null, 3, {}, { totalHands: 7 }, { totalHands: "5" }]) expect(sanitizeConfig(bad)).toBeNull();
    expect(validateConfig(defaultConfig(), 1)).toMatch(/2 người/);
    expect(validateConfig(defaultConfig(), 2)).toBeNull();
  });

  it("không lộ bài người khác, bài thừa hay số ngẫu nhiên", () => {
    const s = table(["3s 4s", "Kh 5s", "6s 7s"]);
    const text = JSON.stringify(viewFor(s, "p0"));
    expect(text).not.toContain('"rank":13');
    expect(text).not.toContain("rng");
    expect(viewFor(s, "p0").players[1]).toMatchObject({ hand: null, cardCount: 2 });
  });
});

describe("Tiến lên: bot chơi ngẫu nhiên trọn trận", () => {
  it("60 trận: luôn kết thúc, không mất lá, điểm khớp hạng", () => {
    let rng = 7;
    const rand = (n: number) => { const r = nextRandom(rng); rng = r.nextState; return Math.floor(r.value * n); };
    let chops = 0;
    for (let game = 0; game < 60; game++) {
      const n = 2 + (game % 3);
      let s = setupGame(mkPlayers(n), game, { totalHands: 5 }, 0);
      let steps = 0;
      while (!s.over) {
        expect(++steps).toBeLessThan(5000);
        if (top(s).kind === "NEXT_HAND") {
          expect(s.players.filter((p) => p.place === 1)).toHaveLength(1);
          s = reduce(s, { type: "TIME_UP", now: top(s).endsAt! }).state;
          continue;
        }
        const seat = turn(s);
        const me = s.players[seat];
        // Thử vài bộ ngẫu nhiên: cùng số với 1 lá, hoặc dãy liên tiếp.
        let next: GameState | null = null;
        for (let t = 0; t < 12 && !next; t++) {
          const c = me.hand[rand(me.hand.length)];
          const same = me.hand.filter((o) => o.rank === c.rank);
          const size = 1 + rand(3);
          const seq = me.hand.filter((o, i) => i === me.hand.findIndex((x) => x.rank === o.rank));
          const pairs = me.hand.filter((o) => me.hand.filter((x) => x.rank === o.rank).length === 2);
          const from = rand(pairs.length / 2) * 2;
          const at = rand(seq.length);
          const pick = [[c], same.slice(0, 2), same, seq.slice(at, at + 2 + size), pairs.slice(from, from + 6), pairs.slice(from, from + 8)][rand(6)];
          const r = reduce(s, { type: "PLAY", playerId: me.id, cards: pick, now: 0 });
          if (!r.error) next = r.state;
        }
        const before = JSON.stringify(s);
        next ??= s.top ? act(s, seat, null).state : reduce(s, { type: "TIME_UP", now: top(s).endsAt! }).state;
        expect(JSON.stringify(s)).toBe(before); // không sửa state truyền vào
        if (next.handNo === s.handNo) {
          // Chỉ người vừa đi mất lá, tay người khác giữ nguyên.
          const sizes = next.players.map((p, i) => p.hand.length - s.players[i].hand.length);
          expect(sizes.every((d, i) => d === 0 || (i === seat && d < 0))).toBe(true);
        }
        if (next.chop && !s.chop) chops++;
        s = next;
      }
    }
    expect(chops).toBeGreaterThan(0);
  }, 30_000); // máy chậm có thể quá 5 giây mặc định
});
