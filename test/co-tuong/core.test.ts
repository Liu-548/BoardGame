// T-TUONG-* (docs/co-chung/03-XAY-DUNG.md). Toạ độ (cột, hàng): hàng 0 ở trên (phía Đen), cột 0 bên trái (góc nhìn Đỏ).
import { describe, expect, it } from "vitest";
import { parseFen, positionKey } from "../../src/games/co-tuong/core/board";
import { NO_CAPTURE_DRAW, outcome, perpetualWarning } from "../../src/games/co-tuong/core/end";
import { inCheck, legalMoves, makeMove } from "../../src/games/co-tuong/core/moves";
import { notate } from "../../src/games/co-tuong/core/notation";
import { xiangqiRules } from "../../src/games/co-tuong/core/rules";
import type { XiangqiPos } from "../../src/games/co-tuong/core/types";
import { makeDuelAdapter } from "../../src/shared/duel/adapter";

const P = (c: number, r: number) => r * 9 + c;
function pos(fen: string): XiangqiPos {
  const { board, turn } = parseFen(fen);
  return { board, turn, noCapture: 0, history: [{ key: positionKey(board, turn), gaveCheck: false, by: null }], notation: [], lastMove: null };
}
const movesFrom = (p: XiangqiPos, c: number, r: number) => legalMoves(p).filter((m) => m.from === P(c, r)).map((m) => m.to).sort((a, b) => a - b);
const pts = (...cr: [number, number][]) => cr.map(([c, r]) => P(c, r)).sort((a, b) => a - b);
function perft(p: XiangqiPos, d: number): number {
  const ms = legalMoves(p);
  return d === 1 ? ms.length : ms.reduce((n, m) => n + perft(makeMove(p, m), d - 1), 0);
}
function playAll(p: XiangqiPos, moves: [number, number, number, number][]): XiangqiPos {
  return moves.reduce((q, [fc, fr, tc, tr]) => {
    const r = xiangqiRules.play(q, { from: P(fc, fr), to: P(tc, tr) }, q.turn);
    if ("error" in r) throw new Error(`${fc},${fr}→${tc},${tr}: ${r.error}`);
    return r.pos;
  }, p);
}

describe("T-TUONG-PERFT", () => {
  it("khai cuộc 44 / 1 920 / 79 666", () => {
    const s = xiangqiRules.start({});
    expect([1, 2, 3].map((d) => perft(s, d))).toEqual([44, 1920, 79666]);
  });
});

describe("T-TUONG-PIECE", () => {
  it("Mã bị cản chân", () => {
    const p = pos("3k5/9/9/9/9/4N4/4P4/9/9/4K4 w");
    expect(movesFrom(p, 4, 5)).toEqual(pts([3, 3], [5, 3], [2, 4], [2, 6], [6, 4], [6, 6]));
  });
  it("Tượng bị cản mắt, không qua sông", () => {
    expect(movesFrom(pos("3k5/9/9/9/9/9/9/9/3P5/2B1K4 w"), 2, 9)).toEqual(pts([0, 7]));
    expect(movesFrom(pos("3k5/9/9/9/9/2B6/9/9/9/4K4 w"), 2, 5)).toEqual(pts([0, 7], [4, 7]));
  });
  it("Sĩ và Tướng không ra khỏi cung", () => {
    const p = pos("5k3/9/9/9/9/9/9/9/4A4/3K5 w");
    expect(movesFrom(p, 4, 8)).toEqual(pts([3, 7], [5, 7], [5, 9]));
    expect(movesFrom(p, 3, 9)).toEqual(pts([3, 8], [4, 9]));
  });
  it("Tốt chưa qua sông chỉ tiến; qua sông mới đi ngang; không lùi", () => {
    expect(movesFrom(pos("5k3/9/9/9/9/9/4P4/9/9/3K5 w"), 4, 6)).toEqual(pts([4, 5]));
    expect(movesFrom(pos("5k3/9/9/9/4P4/9/9/9/9/3K5 w"), 4, 4)).toEqual(pts([4, 3], [3, 4], [5, 4]));
    expect(movesFrom(pos("5k3/9/9/9/9/9/4p4/9/9/3K5 b"), 4, 6)).toEqual(pts([4, 7], [3, 6], [5, 6]));
  });
  it("Pháo ăn qua đúng 1 ngòi, không ăn khi không có ngòi", () => {
    const m = movesFrom(pos("5k3/9/9/4r4/4p4/9/9/4C4/9/3K5 w"), 4, 7);
    expect(m).toContain(P(4, 3));
    expect(m).not.toContain(P(4, 4));
    expect(m).toHaveLength(13);
  });
  it("lộ mặt tướng → cấm", () => {
    const p = pos("4k4/9/9/9/9/9/9/9/9/3K5 w");
    expect(movesFrom(p, 3, 9)).toEqual(pts([3, 8]));
  });
  it("bị Pháo chiếu: rút ngòi là nước hợp lệ", () => {
    const p = pos("3k5/9/9/9/9/4c4/9/4N4/9/4K4 w");
    expect(inCheck(p.board, "red")).toBe(true);
    expect(movesFrom(p, 4, 7)).toEqual(pts([3, 5], [5, 5], [2, 6], [6, 6], [2, 8], [6, 8], [3, 9], [5, 9])); // Mã rời cột = rút ngòi
    expect(legalMoves(p).every((m) => m.from === P(4, 7) || m.from === P(4, 9))).toBe(true); // chỉ Mã hoặc Tướng mới gỡ được chiếu
  });
});

describe("T-TUONG-END", () => {
  it("chiếu bí", () => {
    expect(outcome(pos("R2k5/R8/9/9/9/9/9/9/9/4K4 b"))).toEqual({ winner: "red", reason: "checkmate" });
  });
  it("hết nước mà không bị chiếu → THUA (khác cờ vua)", () => {
    const p = pos("3k5/R8/9/9/9/9/9/9/9/4K4 b");
    expect(inCheck(p.board, "black")).toBe(false);
    expect(outcome(p)).toEqual({ winner: "red", reason: "no-moves" });
  });
  it("chiếu dai: cảnh báo ở lần lặp 2, xử thua ở lần lặp 3", () => {
    const cycle: [number, number, number, number][] = [[3, 0, 3, 1], [8, 0, 8, 1], [3, 1, 3, 0], [8, 1, 8, 0]];
    const once = playAll(pos("3k4R/9/9/9/9/9/9/9/9/5K3 b"), cycle);
    expect(perpetualWarning(once)).toBe("red");
    expect(outcome(once)).toBeNull();
    const twice = playAll(once, cycle);
    expect(outcome(twice)).toEqual({ winner: "black", reason: "perpetual-check" });
  });
  it("lặp mà không ai chiếu → hoà", () => {
    const cycle: [number, number, number, number][] = [[4, 9, 4, 8], [3, 0, 3, 1], [4, 8, 4, 9], [3, 1, 3, 0]];
    const p = playAll(playAll(pos("3k5/9/9/9/9/9/9/9/9/4K4 w"), cycle), cycle);
    expect(outcome(p)).toEqual({ winner: null, reason: "repetition" });
  });
  it("120 nửa nước không ăn quân → hoà", () => {
    expect(outcome({ ...xiangqiRules.start({}), noCapture: NO_CAPTURE_DRAW })).toEqual({ winner: null, reason: "no-capture" });
    expect(outcome({ ...xiangqiRules.start({}), noCapture: NO_CAPTURE_DRAW - 1 })).toBeNull();
  });
});

describe("T-TUONG-NOTE", () => {
  it("Pháo 2 bình 5, Mã 2 tiến 3, Xe 1 tiến 1, Tượng 3 tiến 5, nước của Đen, Xe trước tiến 2", () => {
    const s = xiangqiRules.start({});
    expect(notate(s.board, { from: P(7, 7), to: P(4, 7) })).toBe("Pháo 2 bình 5");
    expect(notate(s.board, { from: P(7, 9), to: P(6, 7) })).toBe("Mã 2 tiến 3");
    expect(notate(s.board, { from: P(8, 9), to: P(8, 8) })).toBe("Xe 1 tiến 1");
    expect(notate(s.board, { from: P(6, 9), to: P(4, 7) })).toBe("Tượng 3 tiến 5");
    expect(notate(s.board, { from: P(1, 2), to: P(4, 2) })).toBe("Pháo 2 bình 5");
    expect(notate(s.board, { from: P(1, 0), to: P(2, 2) })).toBe("Mã 2 tiến 3");
    const two = pos("5k3/9/9/9/9/9/4R4/9/4R4/3K5 w");
    expect(notate(two.board, { from: P(4, 6), to: P(4, 4) })).toBe("Xe trước tiến 2");
    expect(notate(two.board, { from: P(4, 8), to: P(4, 7) })).toBe("Xe sau tiến 1");
    expect(notate(s.board, { from: P(0, 9), to: P(0, 8) })).toBe("Xe 9 tiến 1");
    const back = pos("5k3/9/9/9/9/9/9/4R4/9/3K5 w");
    expect(notate(back.board, { from: P(4, 7), to: P(4, 9) })).toBe("Xe 5 thoái 2");
  });
});

describe("T-TUONG-DUEL", () => {
  it("ván qua adapter: nước sai bị từ chối, view có inCheck, không có history", () => {
    const a = makeDuelAdapter(xiangqiRules);
    let s = a.setup([{ id: "A", name: "An" }, { id: "B", name: "Bình" }], 0, { time: "none", game: {} }, 0);
    expect(a.reduce(s, { type: "MOVE", playerId: "A", move: { from: P(7, 7), to: P(7, 1) }, now: 1 }).error).toBe("Nước đi không hợp lệ");
    s = a.reduce(s, { type: "MOVE", playerId: "A", move: { from: P(7, 7), to: P(4, 7) }, now: 1 }).state;
    const v = a.viewFor(s, "B");
    expect(v.me).toBe("black");
    expect(v.pos).not.toHaveProperty("history");
    expect(v.pos).toMatchObject({ inCheck: false, perpetualWarning: null, notation: ["Pháo 2 bình 5"] });
  });
});
