import { describe, expect, it } from "vitest";
import { nextRandom } from "../../src/games/bang/core/rng";
import { bestScore, compareScores, handName } from "../../src/games/poker/core/hand";
import { legalMoves, reduce } from "../../src/games/poker/core/reduce";
import { setupGame } from "../../src/games/poker/core/setup";
import type { Action, Card, GameState } from "../../src/games/poker/core/types";
import { NEXT_HAND_MS, START_CHIPS, TURN_MS } from "../../src/games/poker/core/types";
import { viewFor } from "../../src/games/poker/core/view";

/** "As Kh 10d" → lá bài. */
const cards = (text: string): Card[] =>
  text.split(" ").map((t) => ({ rank: "A23456789TJQK".indexOf(t[0]) + 1, suit: t[1] as Card["suit"] }));
const mkPlayers = (n: number) => Array.from({ length: n }, (_, i) => ({ id: `p${i}`, name: `P${i}` }));
const total = (s: GameState) => s.players.reduce((sum, p) => sum + p.chips + (s.result ? 0 : p.committed), 0);
const turn = (s: GameState) => {
  const top = s.pending[s.pending.length - 1];
  if (top?.kind !== "NEED_BET") throw new Error("không ai tới lượt");
  return s.players.findIndex((p) => p.id === top.playerId);
};
type Move = { type: "FOLD" | "CHECK" | "CALL" } | { type: "RAISE"; to: number };
/** Người đang tới lượt làm `move`, phải hợp lệ. */
function play(s: GameState, ...moves: Move[]): GameState {
  for (const move of moves) {
    const r = reduce(s, { ...move, playerId: s.players[turn(s)].id, now: 0 } as Action);
    expect(r.error).toBeUndefined();
    s = r.state;
  }
  return s;
}
/** Ván 1 với chip và nút chia bài định sẵn: chia lại từ trạng thái "chờ ván mới". */
function deal(chips: number[], button: number): GameState {
  const s = setupGame(mkPlayers(chips.length), 1, 0);
  s.players.forEach((p, i) => (p.chips = chips[i]));
  s.button = (button - 1 + chips.length) % chips.length;
  s.handNo = 0;
  s.pending = [{ kind: "NEXT_HAND", endsAt: 0 }];
  return reduce(s, { type: "TIME_UP", now: 0 }).state;
}

describe("Poker: chấm bài", () => {
  it("nhận đúng tên bài", () => {
    const names: [string, string][] = [
      ["As Ks Qs Js Ts 2h 3d", "Sảnh rồng"],
      ["5h 4h 3h 2h Ah Ks Kd", "Thùng phá sảnh"],
      ["9h 9s 9d 9c Ks Kd 2h", "Tứ quý"],
      ["9h 9s 9d Kc Ks 2d 3h", "Cù lũ"],
      ["2h 7h 9h Jh Kh Ks Kd", "Thùng"],
      ["Ah 2s 3d 4c 5h Ks Kd", "Sảnh"],
      ["9h 9s 9d Kc Qs 2d 3h", "Sám cô"],
      ["9h 9s Kd Kc Qs 2d 3h", "Hai đôi"],
      ["9h 9s Kd Jc Qs 2d 3h", "Đôi"],
      ["9h 7s Kd Jc Qs 2d 3h", "Mậu thầu"],
    ];
    for (const [text, name] of names) expect(handName(bestScore(cards(text)))).toBe(name);
  });
  it("loại bài cao hơn thắng, cùng loại so tiếp tới lá lẻ", () => {
    const beats = (a: string, b: string) => compareScores(bestScore(cards(a)), bestScore(cards(b)));
    expect(beats("2h 7h 9h Jh Kh", "Ah Ks Qd Jc Ts")).toBeGreaterThan(0); // thùng > sảnh
    expect(beats("6h 5s 4d 3c 2h", "Ah 2s 3d 4c 5h")).toBeGreaterThan(0); // sảnh A-5 là sảnh thấp nhất
    expect(beats("Kh Ks Ad 3c 2h", "Kd Kc Qd Jc Th")).toBeGreaterThan(0); // đôi K, lá lẻ A
    expect(beats("As Ah 5d 5c 2h", "Ks Kh Qd Qc Ah")).toBeGreaterThan(0); // đôi cao nhất quyết trước
    expect(beats("Kh Ks Ad 3c 2h", "Kd Kc As 3d 2s")).toBe(0);
  });
  it("Q-K-A-2-3 không phải sảnh", () => {
    expect(handName(bestScore(cards("Qh Ks Ad 2c 3h")))).toBe("Mậu thầu");
  });
});

describe("Poker: mù và lượt đi", () => {
  it("3 người: nút 0 → mù nhỏ 1, mù lớn 2, nút đi trước; sau lá chung thì mù nhỏ đi trước", () => {
    let s = deal([1000, 1000, 1000], 0);
    expect(s.players.map((p) => p.bet)).toEqual([0, 10, 20]);
    expect(turn(s)).toBe(0);
    s = play(s, { type: "CALL" }, { type: "CALL" });
    expect(turn(s)).toBe(2); // mù lớn vẫn được quyền tố
    s = play(s, { type: "CHECK" });
    expect(s.board).toHaveLength(3);
    expect(turn(s)).toBe(1);
  });
  it("2 người: nút đặt mù nhỏ và đi trước, sau lá chung đi sau", () => {
    let s = deal([1000, 1000], 0);
    expect(s.players.map((p) => p.bet)).toEqual([10, 20]);
    expect(turn(s)).toBe(0);
    s = play(s, { type: "CALL" }, { type: "CHECK" });
    expect(turn(s)).toBe(1);
  });
  it("mọi người bỏ → người còn lại ăn hũ, không lộ bài", () => {
    const s = play(deal([1000, 1000, 1000], 0), { type: "FOLD" }, { type: "FOLD" });
    expect(s.players.map((p) => p.chips)).toEqual([1000, 990, 1010]);
    expect(s.result!.shown).toEqual([]);
    expect(viewFor(s, "p0").players[2].cards).toBeNull();
  });
  it("mù tăng sau 5 ván", () => {
    let s = deal([1000, 1000], 0);
    for (let hand = 1; hand < 6; hand++) {
      expect(s.smallBlind).toBe(10);
      s = play(s, { type: "FOLD" });
      s = reduce(s, { type: "TIME_UP", now: NEXT_HAND_MS }).state;
    }
    expect(s.smallBlind).toBe(15);
  });
});

describe("Poker: tố", () => {
  it("tố tối thiểu bằng mức tố trước", () => {
    const s = play(deal([1000, 1000, 1000], 0), { type: "RAISE", to: 60 }); // tố thêm 40
    expect(legalMoves(s, 1)).toMatchObject({ toCall: 50, minRaiseTo: 100, maxRaiseTo: 1000 });
    for (const to of [99, 1001, 100.5, NaN, "100" as unknown as number]) {
      expect(reduce(s, { type: "RAISE", playerId: "p1", to, now: 0 }).error).toBe("Mức tố không hợp lệ");
    }
  });
  it("tất tay thiếu mức tố: người đã đi chỉ được theo hoặc bỏ", () => {
    let s = play(deal([1000, 1000, 130], 0), { type: "RAISE", to: 100 }, { type: "FOLD" }, { type: "RAISE", to: 130 });
    expect(turn(s)).toBe(0);
    expect(legalMoves(s, 0)).toMatchObject({ toCall: 30, canRaise: false });
    s = play(s, { type: "CALL" });
    expect(s.board).toHaveLength(5); // hết người cược → lật hết lá chung
  });
  it("sai lượt, xem bài khi đang có cược, bỏ khi được xem miễn phí đều bị từ chối và state giữ nguyên", () => {
    const s = deal([1000, 1000, 1000], 0);
    for (const action of [
      { type: "CALL", playerId: "p1" },
      { type: "CHECK", playerId: "p0" },
      { type: "CALL", playerId: "nguoi-la" },
      { type: "XYZ", playerId: "p0" },
      { type: "NEXT_HAND", playerId: "p0" },
    ]) {
      const r = reduce(s, { ...action, now: 0 } as Action);
      expect(r.error).toBeTruthy();
      expect(r.state).toBe(s);
    }
    const free = play(s, { type: "CALL" }, { type: "CALL" });
    expect(reduce(free, { type: "FOLD", playerId: "p2", now: 0 }).error).toBeTruthy();
  });
});

describe("Poker: chia hũ", () => {
  /** p0 tất tay 100, p1 tất tay 300, p2 theo 300 — với bài và lá chung cho sẵn. */
  function showdown(holes: [string, string, string], board: string): GameState {
    const s = deal([100, 300, 1000], 0);
    s.players.forEach((p, i) => (p.hole = cards(holes[i])));
    s.deck = cards(board);
    return play(s, { type: "RAISE", to: 100 }, { type: "RAISE", to: 300 }, { type: "CALL" });
  }
  it("người ít chip nhất chỉ ăn hũ chính, hũ phụ về người mạnh nhì", () => {
    const s = showdown(["As Ah", "Ks Kh", "Qs Qh"], "2d 3c 7d 8c Jd");
    expect(s.result!.pots).toEqual([
      { amount: 300, winners: [{ playerId: "p0", amount: 300 }] },
      { amount: 400, winners: [{ playerId: "p1", amount: 400 }] },
    ]);
    expect(s.players.map((p) => p.chips)).toEqual([300, 400, 700]);
  });
  it("hoà thì chia đều; thua hết chip thì bị loại, nhiều chip hơn hạng cao hơn", () => {
    expect(showdown(["2s 3h", "2h 3s", "2c 3d"], "As Kd Qh Jc Ts").players.map((p) => p.chips)).toEqual([100, 300, 1000]);
    const s = showdown(["Ks Kh", "Qs Qh", "As Ah"], "2d 3c 7d 8c Jd");
    expect(s.players.map((p) => p.place)).toEqual([3, 2, 1]);
    expect(s.over).toBe(true);
  });
  it("phần cược thừa không ai theo được trả lại", () => {
    const s = deal([1000, 200], 0);
    s.players[0].hole = cards("2s 7h");
    s.players[1].hole = cards("As Ah");
    s.deck = cards("Kd 3c 9d 8c Jd");
    const end = play(s, { type: "RAISE", to: 1000 }, { type: "CALL" });
    expect(end.result!.returned).toEqual({ playerId: "p0", amount: 800 });
    expect(end.players.map((p) => p.chips)).toEqual([800, 400]);
  });
  it("chip lẻ về người ngồi gần bên trái nút", () => {
    const s = deal([1000, 1000, 1000], 0);
    s.players[0].hole = cards("2s 3h");
    s.players[2].hole = cards("2h 3s");
    s.deck = cards("As Kd Qh Jc Ts");
    s.players[1].committed = 11; // giả lập hũ lẻ
    let end = play(s, { type: "CALL" }, { type: "FOLD" }, { type: "CHECK" });
    while (!end.result) end = play(end, { type: "CHECK" });
    expect(end.result.pots[0].winners).toEqual([{ playerId: "p2", amount: 26 }, { playerId: "p0", amount: 25 }]);
  });
});

describe("Poker: hết giờ và giấu bài", () => {
  it("hết giờ: bỏ bài nếu đang có cược, xem bài nếu miễn phí; sớm hơn hạn thì bỏ qua", () => {
    let s = deal([1000, 1000, 1000], 0);
    expect(reduce(s, { type: "TIME_UP", now: TURN_MS - 1 }).state).toBe(s);
    s = reduce(s, { type: "TIME_UP", now: TURN_MS }).state;
    expect(s.players[0]).toMatchObject({ inHand: false, away: true, lastAction: "fold" });
    s = play(s, { type: "CALL" });
    s = reduce(s, { type: "TIME_UP", now: TURN_MS }).state;
    expect(s.players[2].lastAction).not.toBe("fold");
    expect(s.board).toHaveLength(3);
  });
  it("cả ván không ai bấm → dừng, chờ người bấm chia tiếp", () => {
    let s = deal([1000, 1000], 0);
    s = reduce(s, { type: "TIME_UP", now: TURN_MS }).state;
    expect(s.pending).toEqual([{ kind: "NEXT_HAND", endsAt: null }]);
    expect(reduce(s, { type: "NEXT_HAND", playerId: "p1", now: 0 }).state.handNo).toBe(2);
  });
  it("view không lộ bài người khác, bộ bài hay seed", () => {
    const s = deal([1000, 1000, 1000], 0);
    const v = viewFor(s, "p1");
    expect(v.players.map((p) => p.cards !== null)).toEqual([false, true, false]);
    expect(v).not.toHaveProperty("deck");
    expect(v).not.toHaveProperty("rng");
    expect(JSON.stringify(v)).not.toContain("hole");
    expect(v.moves).toBeNull(); // chưa tới lượt p1
    expect(viewFor(s, "p0").moves).not.toBeNull();
  });
});

describe("Poker: bot chơi hết trận", () => {
  it("300 trận 2–8 người: chip không tự sinh/mất, không kẹt, luôn có 1 người thắng, đủ hạng", () => {
    for (let seed = 1; seed <= 300; seed++) {
      const n = 2 + (seed % 7);
      let s = setupGame(mkPlayers(n), seed, 0);
      let rng = seed * 7919;
      const random = () => {
        const r = nextRandom(rng);
        rng = r.nextState;
        return r.value;
      };
      let steps = 0;
      while (!s.over) {
        if (++steps > 20_000) throw new Error(`seed ${seed} không kết thúc`);
        const top = s.pending[s.pending.length - 1];
        let action: Action = { type: "TIME_UP", now: top.endsAt ?? 0 };
        if (top.kind === "NEXT_HAND" && top.endsAt === null) action = { type: "NEXT_HAND", playerId: "p0", now: 0 };
        if (top.kind === "NEED_BET" && random() > 0.05) {
          const m = legalMoves(s, turn(s));
          const x = random();
          const base = { playerId: top.playerId, now: 0 };
          if (m.canRaise && x < 0.25) {
            const to = x < 0.05 ? m.maxRaiseTo : m.minRaiseTo + Math.floor(random() * (m.maxRaiseTo - m.minRaiseTo + 1) * 0.3);
            action = { type: "RAISE", to, ...base };
          } else if (m.toCall === 0) action = { type: "CHECK", ...base };
          else action = { type: x < 0.6 ? "CALL" : "FOLD", ...base };
        }
        const r = reduce(s, action);
        expect(r.error).toBeUndefined();
        s = r.state;
        if (total(s) !== n * START_CHIPS) throw new Error(`seed ${seed} ván ${s.handNo}: tổng chip ${total(s)}`);
      }
      expect(s.players.map((p) => p.place).sort()).toEqual(Array.from({ length: n }, (_, i) => i + 1));
    }
  }, 30_000); // máy chậm có thể quá 5 giây mặc định
});
