import { describe, expect, it } from "vitest";
import { decideJoin, normalizeName, pickOwner, rejectImport, takenSeats, tooManyPlayers, viewHash } from "../../src/shared/room/logic";
import type { Seat } from "../../src/shared/room/logic";

const seat = (name: string, token = "t1", id = name): Seat => ({ playerId: id, name, token, waiting: false });
const none = new Set<string>();

describe("Đổi game: nhận nhóm từ phòng khác", () => {
  const group = [seat("An", "a"), seat("Bình", "b"), seat("Chi", "c")];
  it("phòng trống, hoặc chỉ còn chính nhóm đó → nhận", () => {
    expect(rejectImport([], none, group, 4)).toBeNull();
    expect(rejectImport([seat("An", "a", "cũ")], new Set(["cũ"]), group, 4)).toBeNull();
  });
  it("người lạ đang ngồi thì từ chối, đã thoát thì nhận", () => {
    const old = [seat("Lạ", "x")];
    expect(rejectImport(old, new Set(["Lạ"]), group, 4)).toContain("nhóm khác");
    expect(rejectImport(old, none, group, 4)).toBeNull();
  });
  it("quá số người tối đa của game mới → từ chối", () => {
    expect(rejectImport([], none, group, 2)).toContain("tối đa 2");
  });
});

describe("Khoá số người", () => {
  const four = ["An", "Bình", "Chi", "Dũng"].map((n) => seat(n, `t-${n}`));
  const ids = new Set(four.map((s) => s.playerId));
  const without = (id: string) => new Set([...ids].filter((x) => x !== id));
  const join = (seats: Seat[], connected: Set<string>, active: boolean, name: string, now = 0) =>
    decideJoin(seats, connected, takenSeats(seats, connected, active, now), active, name, `t-${name}`, 4).kind;

  it("đủ 4 người thì người thứ 5 bị từ chối, kể cả vào giữa trận để chờ trận sau", () => {
    expect(join(four, ids, false, "Em")).toBe("reject");
    expect(join(four, ids, true, "Em")).toBe("reject");
    expect(join(four.slice(0, 3), ids, true, "Em")).toBe("wait_next_game");
    const waiting = [...four.slice(0, 3), { ...four[3], waiting: true }];
    expect(join(waiting, ids, true, "Em")).toBe("reject"); // người chờ cũng tính
  });
  it("rớt mạng giữa trận: vẫn giữ chỗ và vào lại được", () => {
    expect(join(four, without("Chi"), true, "Em")).toBe("reject");
    expect(join(four, without("Chi"), true, "Chi")).toBe("reclaim");
  });
  it("thoát ở phòng chờ: nhả chỗ, chỗ đã có người ngồi thì không vào lại được", () => {
    expect(join(four, without("Chi"), false, "Em")).toBe("new_seat");
    const five = [...four, seat("Em", "t-Em")];
    expect(join(five, new Set([...without("Chi"), "Em"]), false, "Chi")).toBe("reject");
    expect(join(five, new Set([...without("Chi"), "Em"]), false, "An")).toBe("reclaim");
  });
  it("vừa đổi game sang: giữ chỗ cho nhóm trong lúc từng máy nối lại", () => {
    const held = four.map((s) => ({ ...s, heldUntil: 100 }));
    expect(join(held, none, false, "Em", 50)).toBe("reject");
    expect(join(held, none, false, "Chi", 50)).toBe("reclaim");
    expect(join(held, none, false, "Em", 100)).toBe("new_seat");
  });
  it("khoá lúc bắt đầu", () => {
    expect(tooManyPlayers(4, 4)).toBeNull();
    expect(tooManyPlayers(5, 4)).toContain("tối đa 4 người, phòng đang có 5");
  });
});

describe("T-ROOM", () => {
  it("T-R-01 normalizeName", () => {
    const k = (s: string) => (normalizeName(s) as { key: string }).key;
    expect(k(" An ")).toBe(k("an"));
    expect(k("AN")).toBe(k("an"));
    expect(k("é")).toBe(k("é")); // é tổ hợp = dựng sẵn
    expect(normalizeName("   ").ok).toBe(false);
    expect(normalizeName("a".repeat(21)).ok).toBe(false);
    expect(normalizeName("a".repeat(20)).ok).toBe(true);
  });
  it("T-R-02 cùng tên + cùng token → reclaim", () => {
    expect(decideJoin([seat("An")], none, none, true, "an", "t1", 12)).toEqual({ kind: "reclaim", playerId: "An" });
  });
  it("T-R-03 khác token, đang kết nối → reject", () => {
    expect(decideJoin([seat("An")], new Set(["An"]), new Set(["An"]), false, "An", "x", 12).kind).toBe("reject");
  });
  it("T-R-04 khác token, mất kết nối → takeover", () => {
    expect(decideJoin([seat("An")], none, none, true, "An", "x", 12)).toEqual({ kind: "takeover", playerId: "An" });
  });
  it("T-R-05 tên mới: phòng chờ → new_seat; đầy → reject", () => {
    expect(decideJoin([seat("An")], none, none, false, "Bình", "t", 12).kind).toBe("new_seat");
    expect(decideJoin([seat("An"), seat("B")], new Set(["An", "B"]), new Set(["An", "B"]), false, "C", "t", 2).kind).toBe("reject");
  });
  it("T-R-06 tên mới giữa ván → wait_next_game", () => {
    expect(decideJoin([seat("An")], none, none, true, "Bình", "t", 2).kind).toBe("wait_next_game");
  });
  it("tên không hợp lệ → reject", () => {
    expect(decideJoin([], none, none, false, "", "t", 12).kind).toBe("reject");
  });
  it("T-R-07 viewHash", () => {
    expect(viewHash({ a: 1, b: [2] })).toBe(viewHash({ a: 1, b: [2] }));
    expect(viewHash({ a: 1 })).not.toBe(viewHash({ a: 2 }));
  });
  it("T-R-08 pickOwner", () => {
    expect(pickOwner(["a", "b", "c"], new Set(["a", "b"]))).toBe("a");
    expect(pickOwner(["a", "b", "c"], new Set(["b", "c"]))).toBe("b");
    expect(pickOwner(["a"], none)).toBeNull();
  });
});
