// Đặt quân / bỏ lượt (docs/co-vay/02-THIET-KE.md mục 2).
import { boardString, liberties, neighbors, opposite, region } from "./board";
import type { GoPos } from "./types";

// G-20: đúng thứ tự 01-LUAT §1.2 — bắt quân địch TRƯỚC, rồi mới xét tự sát, rồi siêu cướp.
export function tryPlace(pos: GoPos, point: number): { pos: GoPos } | { error: string } {
  const { size, turn } = pos;
  if (!Number.isInteger(point) || point < 0 || point >= size * size) return { error: "Nước đi không hợp lệ" };
  if (pos.board[point] !== null) return { error: "Điểm này đã có quân" };
  const board = pos.board.slice();
  board[point] = turn;
  for (const n of neighbors(point, size)) {
    if (board[n] === opposite(turn) && liberties(board, size, n) === 0) {
      for (const s of region(board, size, n).points) board[s] = null;
    }
  }
  const taken = pos.board.filter((s, i) => s === opposite(turn) && board[i] === null).length;
  if (liberties(board, size, point) === 0) return { error: "Tự sát không được phép" };
  const key = boardString(board);
  if (pos.positions.includes(key)) return { error: "Cướp — không được lặp lại thế cờ cũ" };
  return {
    pos: {
      ...pos,
      board,
      turn: opposite(turn),
      passes: 0,
      positions: [...pos.positions, key],
      captures: { ...pos.captures, [turn]: pos.captures[turn] + taken },
      lastMove: { point },
    },
  };
}

// G-21: bỏ lượt không tạo thế cờ mới. 2 lần liên tiếp → giai đoạn tính điểm.
export function pass(pos: GoPos): GoPos {
  const passes = pos.passes + 1;
  return {
    ...pos,
    turn: opposite(pos.turn),
    passes,
    lastPasser: pos.turn,
    lastMove: { pass: true },
    ...(passes >= 2 ? { phase: "scoring" as const, dead: [], accepted: { b: false, w: false } } : {}),
  };
}
