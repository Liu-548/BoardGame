// T-VAY-* (docs/co-chung/03-XAY-DUNG.md). Bàn dựng bằng chuỗi: '.' trống, 'b' Đen, 'w' Trắng; hàng đầu ở trên.
import { describe, expect, it } from "vitest";
import { boardString, pointName } from "../../src/games/co-vay/core/board";
import { handicapPoints, starPoints } from "../../src/games/co-vay/core/handicap";
import { tryPlace } from "../../src/games/co-vay/core/play";
import { goRules } from "../../src/games/co-vay/core/rules";
import { territory } from "../../src/games/co-vay/core/score";
import type { GoPos, Stone } from "../../src/games/co-vay/core/types";
import { makeDuelAdapter } from "../../src/shared/duel/adapter";

const N = 9;
const P = (x: number, y: number) => y * N + x;
function goPos(rows: string[], turn: Stone = "b"): GoPos {
  const board = Array.from({ length: N * N }, (_, i) => {
    const ch = rows[Math.floor(i / N)]?.[i % N] ?? ".";
    return ch === "b" || ch === "w" ? ch : null;
  });
  return { ...goRules.start({ size: 9, handicap: 0 }), board, turn, positions: [boardString(board)] };
}
function place(pos: GoPos, x: number, y: number): GoPos {
  const r = tryPlace(pos, P(x, y));
  if ("error" in r) throw new Error(r.error);
  return r.pos;
}
const err = (pos: GoPos, x: number, y: number) => {
  const r = tryPlace(pos, P(x, y));
  return "error" in r ? r.error : null;
};
const play = (pos: GoPos, move: Parameters<typeof goRules.play>[1]) => {
  const r = goRules.play(pos, move, pos.turn);
  if ("error" in r) throw new Error(r.error);
  return r.pos;
};

describe("T-VAY-PLAY", () => {
  it("bắt 1 quân ở góc, ở cạnh, giữa bàn", () => {
    expect(place(goPos(["wb", "."]), 0, 1).board[P(0, 0)]).toBeNull();
    expect(place(goPos(["bwb", "..."]), 1, 1).board[P(1, 0)]).toBeNull();
    const mid = place(goPos(["", ".....b", "....bwb", "......"]), 5, 3);
    expect(mid.board[P(5, 2)]).toBeNull();
    expect(mid.captures.b).toBe(1);
  });
  it("bắt nhóm lớn và 2 nhóm cùng lúc", () => {
    const group = place(goPos(["wwwb", "bb.."]), 2, 1);
    expect([0, 1, 2].every((x) => group.board[P(x, 0)] === null)).toBe(true);
    expect(group.captures.b).toBe(3);
    const two = place(goPos(["w.wb", "b.b.", ".b.."], "b"), 1, 0);
    expect(two.board[P(0, 0)]).toBeNull();
    expect(two.board[P(2, 0)]).toBeNull();
    expect(two.captures.b).toBe(2);
  });
  it("tự sát 1 quân và tự sát nhóm → từ chối; đặt vào điểm có quân → từ chối", () => {
    expect(err(goPos([".w", "w."]), 0, 0)).toBe("Tự sát không được phép");
    expect(err(goPos(["b.w", "bww", "w.."]), 1, 0)).toBe("Tự sát không được phép");
    expect(err(goPos(["b"]), 0, 0)).toBe("Điểm này đã có quân");
    expect(err(goPos([""]), 81, 0)).toBe("Nước đi không hợp lệ");
  });
  it("trông như tự sát nhưng bắt được quân → hợp lệ", () => {
    const p = place(goPos([".wb", "wb."]), 0, 0);
    expect(p.board[P(0, 0)]).toBe("b");
    expect(p.board[P(1, 0)]).toBeNull();
  });
  it("2 lần bỏ lượt liên tiếp → tính điểm, không ai chạy đồng hồ", () => {
    let p = play(goRules.start({ size: 9, handicap: 0 }), { pass: true });
    expect(p.phase).toBe("play");
    p = play(p, { point: P(4, 4) });
    p = play(p, { pass: true });
    expect(p.passes).toBe(1);
    p = play(p, { pass: true });
    expect(p.phase).toBe("scoring");
    expect(goRules.turn(p)).toBeNull();
    expect(goRules.play(p, { point: 0 }, "b")).toEqual({ error: "Chưa tới lượt bạn" });
  });
});

describe("T-VAY-KO", () => {
  const ko = () => goPos([".bw.", "b.bw", ".bw."], "w");
  it("bắt lại ngay trong cướp → từ chối; đi chỗ khác 1 nước rồi bắt lại → được", () => {
    const taken = place(ko(), 1, 1); // Trắng ăn Đen ở (2,1)
    expect(taken.board[P(2, 1)]).toBeNull();
    expect(err(taken, 2, 1)).toBe("Cướp — không được lặp lại thế cờ cũ");
    const later = place(place(taken, 8, 8), 7, 7);
    expect(place(later, 2, 1).board[P(1, 1)]).toBeNull();
  });
});

describe("T-VAY-SCORE", () => {
  const wall = Array.from({ length: 9 }, () => "....bw...");
  it("bàn 9×9 kết thúc sẵn: Đen 45, Trắng 36 + 7,5", () => {
    expect(territory(goPos(wall)).score).toEqual({ b: 45, w: 43.5 });
  });
  it("điểm trống giáp cả 2 màu là của chung", () => {
    const rows = [...wall];
    rows[0] = "....b.w..";
    const t = territory(goPos(rows));
    expect(t.owner[P(5, 0)]).toBeNull();
  });
  it("đánh dấu 1 quân → cả nhóm, đổi đánh dấu xoá cả 2 đồng ý, cả 2 đồng ý → hết ván", () => {
    const rows = [...wall];
    rows[1] = ".ww.bw...";
    let p: GoPos = { ...goPos(rows), phase: "scoring", passes: 2, lastPasser: "w" };
    p = (goRules.command!(p, { type: "ACCEPT_SCORE" }, "w") as { pos: GoPos }).pos;
    expect(p.accepted.w).toBe(true);
    p = (goRules.command!(p, { type: "TOGGLE_DEAD", point: P(1, 1) }, "b") as { pos: GoPos }).pos;
    expect(p.dead.sort()).toEqual([P(1, 1), P(2, 1)]);
    expect(p.accepted).toEqual({ b: false, w: false });
    expect(territory(p).score.b).toBe(45);
    p = (goRules.command!(p, { type: "ACCEPT_SCORE" }, "b") as { pos: GoPos }).pos;
    p = (goRules.command!(p, { type: "ACCEPT_SCORE" }, "w") as { pos: GoPos }).pos;
    expect(p.phase).toBe("done");
    expect(goRules.outcome(p)).toEqual({ winner: "b", reason: "score", margin: 1.5 });
    expect(goRules.command!(p, { type: "RESUME" }, "b")).toEqual({ error: "Chỉ dùng được lúc tính điểm" });
  });
  it("Đánh tiếp → lượt về người không bỏ lượt cuối, phải bỏ lượt 2 lần mới tính lại", () => {
    let p = play(play(goRules.start({ size: 9, handicap: 0 }), { pass: true }), { pass: true }); // Đen rồi Trắng bỏ lượt
    p = (goRules.command!(p, { type: "RESUME" }, "w") as { pos: GoPos }).pos;
    expect(p.phase).toBe("play");
    expect(p.turn).toBe("b");
    expect(p.passes).toBe(0);
  });
  it("chạm điểm trống khi đánh dấu → lỗi", () => {
    const p: GoPos = { ...goPos(wall), phase: "scoring" };
    expect(goRules.command!(p, { type: "TOGGLE_DEAD", point: 0 }, "b")).toEqual({ error: "Hãy chạm vào 1 quân" });
  });
});

describe("T-VAY-HANDI", () => {
  it("vị trí quân chấp đúng thứ tự", () => {
    const names = (size: 9 | 19, n: number) => handicapPoints(size, n).map((p) => pointName(p, size));
    expect(names(19, 2)).toEqual(["Q16", "D4"]);
    expect(names(19, 3)).toEqual(["Q16", "D4", "Q4"]);
    expect(names(19, 4)).toEqual(["Q16", "D4", "Q4", "D16"]);
    expect(names(19, 5)).toContain("K10");
    expect(names(19, 6).slice(4)).toEqual(["D10", "Q10"]);
    expect(names(19, 9)).toHaveLength(9);
    expect(names(9, 5)).toEqual(["G7", "C3", "G3", "C7", "E5"]);
    expect(starPoints(13).map((p) => pointName(p, 13))).toEqual(["K10", "D4", "K4", "D10", "G7"]);
  });
  it("Trắng đi trước, komi 0,5; 9×9 chấp 6 bị từ chối", () => {
    const s = goRules.start({ size: 19, handicap: 4 });
    expect(s.turn).toBe("w");
    expect(s.komi).toBe(0.5);
    expect(s.board.filter((x) => x === "b")).toHaveLength(4);
    expect(goRules.sanitizeGameConfig({ size: 9, handicap: 6 })).toBeNull();
    expect(goRules.sanitizeGameConfig({ size: 13, handicap: 9 })).toEqual({ size: 13, handicap: 9 });
    expect(goRules.sanitizeGameConfig({ size: 10, handicap: 0 })).toBeNull();
    expect(goRules.sanitizeGameConfig({ size: 9, handicap: 1 })).toBeNull();
  });
});

describe("T-VAY-DUEL", () => {
  it("đồng hồ dừng khi tính điểm, chạy lại khi Đánh tiếp; không xin đi lại / hoà", () => {
    const a = makeDuelAdapter(goRules);
    let s = a.setup([{ id: "A", name: "An" }, { id: "B", name: "Bình" }], 0, { time: "5+3", game: { size: 9, handicap: 0 } }, 0);
    const act = (x: Parameters<typeof a.reduce>[1]) => {
      const r = a.reduce(s, x);
      expect(r.error).toBeUndefined();
      s = r.state;
    };
    act({ type: "MOVE", playerId: "A", move: { point: 40 }, now: 1000 });
    expect(a.reduce(s, { type: "OFFER_DRAW", playerId: "B", now: 1 }).error).toBe("Trò này không có hoà");
    act({ type: "MOVE", playerId: "B", move: { pass: true }, now: 2000 });
    act({ type: "MOVE", playerId: "A", move: { pass: true }, now: 3000 });
    expect(s.clock!.runningSince).toBeNull();
    expect(a.deadline(s)).toBeNull();
    expect(a.viewFor(s, "A").canTakeback).toBe(false);
    expect(a.reduce(s, { type: "REQUEST_TAKEBACK", playerId: "A", now: 1 }).error).toBeDefined();
    act({ type: "COMMAND", playerId: "B", cmd: { type: "RESUME" }, now: 60_000 });
    expect(s.clock!.runningSince).toBe(60_000);
    expect(a.viewFor(s, "A").turn).toBe("w"); // Đen bỏ lượt cuối → Trắng đi
    expect(a.viewFor(s, "A").pos).not.toHaveProperty("positions");
    act({ type: "RESIGN", playerId: "B", now: 61_000 });
    expect(s.result).toEqual({ winner: "b", reason: "resign" });
  });
});
