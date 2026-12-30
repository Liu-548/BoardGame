// T-VUA-* (docs/co-chung/03-XAY-DUNG.md). Số perft: docs/co-vua/01-LUAT.md §3.
import { describe, expect, it } from "vitest";
import { parseFen } from "../../src/games/co-vua/core/board";
import { insufficientMaterial, outcome, timeoutResult } from "../../src/games/co-vua/core/end";
import { inCheck, legalMoves, makeMove, positionKey } from "../../src/games/co-vua/core/moves";
import { chessRules } from "../../src/games/co-vua/core/rules";
import { san } from "../../src/games/co-vua/core/san";
import type { ChessMove, ChessPos } from "../../src/games/co-vua/core/types";
import { makeDuelAdapter } from "../../src/shared/duel/adapter";

const sq = (name: string) => (Number(name[1]) - 1) * 8 + "abcdefgh".indexOf(name[0]);
const mv = (uci: string): ChessMove => ({ from: sq(uci.slice(0, 2)), to: sq(uci.slice(2, 4)), ...(uci[4] ? { promotion: uci[4].toUpperCase() as "Q" } : {}) });
const fen = (f: string): ChessPos => {
  const p = parseFen(f);
  return { ...p, keys: [positionKey(p)] };
};
function perft(pos: ChessPos, depth: number): number {
  const moves = legalMoves(pos);
  if (depth === 1) return moves.length;
  return moves.reduce((n, m) => n + perft(makeMove(pos, m), depth - 1), 0);
}
// Chơi 1 chuỗi nước qua chessRules (có SAN + khoá lặp).
function playAll(start: ChessPos, ucis: string[]): ChessPos {
  return ucis.reduce((p, u) => {
    const r = chessRules.play(p, mv(u), p.turn);
    if ("error" in r) throw new Error(`${u}: ${r.error}`);
    return r.pos;
  }, start);
}
const has = (pos: ChessPos, uci: string) => legalMoves(pos).some((m) => m.from === mv(uci).from && m.to === mv(uci).to);

describe("T-VUA-PERFT", () => {
  it("khai cuộc 20 / 400 / 8 902 / 197 281", () => {
    const start = chessRules.start({});
    expect([1, 2, 3, 4].map((d) => perft(start, d))).toEqual([20, 400, 8902, 197281]);
  });
  it("Kiwipete 48 / 2 039 / 97 862", () => {
    const kiwi = fen("r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1");
    expect([1, 2, 3].map((d) => perft(kiwi, d))).toEqual([48, 2039, 97862]);
  });
});

describe("T-VUA-SPECIAL", () => {
  it("nhập thành bị chặn khi đang chiếu, ô đi qua bị khống chế, Xe đã đi", () => {
    expect(has(fen("4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1"), "e1g1")).toBe(true);
    expect(has(fen("4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1"), "e1c1")).toBe(true);
    expect(has(fen("4k3/4r3/8/8/8/8/8/R3K2R w KQ - 0 1"), "e1g1")).toBe(false); // đang bị chiếu
    expect(has(fen("4k3/5r2/8/8/8/8/8/R3K2R w KQ - 0 1"), "e1g1")).toBe(false); // f1 bị khống chế
    expect(has(fen("4k3/8/8/8/8/8/8/R3K2R w Q - 0 1"), "e1g1")).toBe(false); // mất quyền
  });
  it("nhập thành dài khi b1 bị khống chế vẫn được", () => {
    expect(has(fen("4k3/8/8/8/8/8/8/Rr2K3 w Q - 0 1"), "e1c1")).toBe(false); // b1 có quân
    expect(has(fen("1r2k3/8/8/8/8/8/8/R3K3 w Q - 0 1"), "e1c1")).toBe(true); // b1 chỉ bị khống chế
  });
  it("Xe bị ăn tại ô gốc → mất quyền nhập thành", () => {
    const p = playAll(fen("4k3/8/8/8/8/8/6b1/R3K2R b KQ - 0 1"), ["g2h1"]);
    expect(p.castling.wK).toBe(false);
    expect(p.castling.wQ).toBe(true);
  });
  it("bắt tốt qua đường đúng 1 nước", () => {
    let p = playAll(fen("4k3/3p4/8/4P3/8/8/8/4K3 b - - 0 1"), ["d7d5"]);
    expect(has(p, "e5d6")).toBe(true);
    const after = makeMove(p, mv("e5d6"));
    expect(after.board[sq("d5")]).toBeNull();
    p = playAll(p, ["e1e2", "e8e7"]);
    expect(has(p, "e5d6")).toBe(false);
  });
  it("bắt tốt qua đường làm lộ Vua theo hàng ngang → cấm", () => {
    const p = playAll(fen("8/2p5/8/KP5r/8/8/8/7k b - - 0 1"), ["c7c5"]);
    expect(has(p, "b5c6")).toBe(false);
  });
  it("phong cấp đủ 4 quân, thiếu promotion → từ chối", () => {
    const p = fen("8/P7/8/8/8/8/8/k6K w - - 0 1");
    expect(legalMoves(p).filter((m) => m.to === sq("a8")).map((m) => m.promotion).sort()).toEqual(["B", "N", "Q", "R"]);
    expect(chessRules.play(p, { from: sq("a7"), to: sq("a8") }, "w")).toEqual({ error: "Nước đi không hợp lệ" });
    const r = chessRules.play(p, mv("a7a8n"), "w");
    expect("pos" in r && r.pos.board[sq("a8")]).toEqual({ color: "w", type: "N" });
  });
  it("không đi được khi chưa tới lượt, nước lạ bị từ chối", () => {
    const s = chessRules.start({});
    expect(chessRules.play(s, mv("e7e5"), "b")).toEqual({ error: "Chưa tới lượt bạn" });
    expect(chessRules.play(s, { from: "e2" as unknown as number, to: 28 }, "w")).toEqual({ error: "Nước đi không hợp lệ" });
    expect(chessRules.play(s, mv("e2e5"), "w")).toEqual({ error: "Nước đi không hợp lệ" });
  });
});

describe("T-VUA-END", () => {
  it("chiếu hết (Fool's mate)", () => {
    const p = playAll(chessRules.start({}), ["f2f3", "e7e5", "g2g4", "d8h4"]);
    expect(inCheck(p, "w")).toBe(true);
    expect(outcome(p)).toEqual({ winner: "b", reason: "checkmate" });
    expect(p.san).toEqual(["f3", "e5", "g4", "Qh4#"]);
  });
  it("hết nước → hoà", () => {
    expect(outcome(fen("7k/5Q2/6K1/8/8/8/8/8 b - - 0 1"))).toEqual({ winner: null, reason: "stalemate" });
  });
  it("4 thế cờ chết, K+2N–K thì chưa", () => {
    for (const f of ["8/8/8/4k3/8/8/8/4K3", "8/8/8/4k3/8/8/8/2B1K3", "8/8/8/4k3/8/8/8/2N1K3", "8/8/8/2b1k3/8/8/8/2B1K3"]) {
      expect(insufficientMaterial(parseFen(`${f} w - - 0 1`).board)).toBe(true);
    }
    expect(insufficientMaterial(parseFen("8/8/8/1b2k3/8/8/8/2B1K3 w - - 0 1").board)).toBe(false); // Tượng khác màu ô
    expect(insufficientMaterial(parseFen("8/8/8/4k3/8/8/8/1NN1K3 w - - 0 1").board)).toBe(false);
  });
  it("lặp 3 lần → hoà; sau e2-e4 không đếm sai vì ô bắt tốt (V-30)", () => {
    const shuffle = ["g1f3", "g8f6", "f3g1", "f6g8"];
    let p = playAll(chessRules.start({}), shuffle);
    expect(outcome(p)).toBeNull();
    p = playAll(p, shuffle);
    expect(outcome(p)).toEqual({ winner: null, reason: "repetition" });
    // e2-e4 đặt ô e3 nhưng không ai bắt được → khoá không chứa e3
    const e4 = playAll(chessRules.start({}), ["e2e4"]);
    expect(e4.keys[1].endsWith(" -")).toBe(true);
  });
  it("100 nửa nước không ăn quân, không đi Tốt → hoà", () => {
    expect(outcome(fen("4k3/8/8/8/8/8/8/R3K3 w - - 100 80"))?.reason).toBe("fifty");
    expect(outcome(fen("4k3/8/8/8/8/8/8/R3K3 w - - 99 80"))).toBeNull();
  });
  it("hết giờ khi đối thủ chỉ còn Vua + Mã → hoà", () => {
    expect(timeoutResult(fen("4k3/8/8/8/8/8/8/1N2K3 w - - 0 1"), "b")).toBe("draw");
    expect(timeoutResult(fen("4k3/8/8/8/8/8/8/R3K3 w - - 0 1"), "b")).toBe("loss");
  });
});

describe("T-VUA-SAN", () => {
  it("Nf3, exd5, O-O, O-O-O, e8=Q+, phân biệt Nbd2 / R1e2, #", () => {
    const s = chessRules.start({});
    expect(san(s, mv("g1f3"))).toBe("Nf3");
    const p = playAll(s, ["e2e4", "d7d5"]);
    expect(san(p, mv("e4d5"))).toBe("exd5");
    expect(san(fen("4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1"), mv("e1g1"))).toBe("O-O");
    expect(san(fen("4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1"), mv("e1c1"))).toBe("O-O-O");
    expect(san(fen("3k4/4P3/8/8/8/8/8/4K3 w - - 0 1"), mv("e7e8q"))).toBe("e8=Q+");
    expect(san(fen("4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1"), mv("b1d2"))).toBe("Nbd2");
    expect(san(fen("7k/8/8/8/8/4R3/8/4RK2 w - - 0 1"), mv("e1e2"))).toBe("R1e2");
    expect(san(fen("6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1"), mv("a1a8"))).toBe("Ra8#");
  });
});

describe("T-VUA-DUEL", () => {
  it("ván ngắn qua adapter: đi lại 2 nước giữa ván rồi đi tiếp tới chiếu hết", () => {
    const a = makeDuelAdapter(chessRules);
    let s = a.setup([{ id: "A", name: "An" }, { id: "B", name: "Bình" }], 0, { time: "none", game: {} }, 0);
    const go = (id: string, uci: string) => {
      const r = a.reduce(s, { type: "MOVE", playerId: id, move: mv(uci), now: 1 });
      expect(r.error).toBeUndefined();
      s = r.state;
    };
    go("A", "f2f3");
    go("B", "e7e5");
    s = a.reduce(s, { type: "REQUEST_TAKEBACK", playerId: "A", now: 1 }).state;
    s = a.reduce(s, { type: "ANSWER_TAKEBACK", playerId: "B", accept: true, now: 1 }).state;
    expect(s.moves).toHaveLength(0);
    expect(s.pos.san).toEqual([]);
    go("A", "f2f3");
    go("B", "e7e5");
    go("A", "g2g4");
    go("B", "d8h4");
    expect(s.result).toEqual({ winner: "b", reason: "checkmate" });
    expect(a.viewFor(s, "A").pos).not.toHaveProperty("keys");
  });
});
