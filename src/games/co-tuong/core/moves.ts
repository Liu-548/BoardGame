// Sinh nước cờ tướng (docs/co-tuong/02-THIET-KE.md mục 2).
import { at, colOf, crossedRiver, forward, inPalace, opposite, ownHalf, rowOf } from "./board";
import type { Piece, Point, Side, XiangqiMove, XiangqiPos } from "./types";

type Board = (Piece | null)[];
const ORTHO = [[0, 1], [0, -1], [1, 0], [-1, 0]];
const DIAG = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

// T-22: cách đi từng quân, chưa xét Tướng mình bị chiếu.
export function pieceMoves(board: Board, side: Side): XiangqiMove[] {
  const out: XiangqiMove[] = [];
  const add = (from: Point, to: Point | null) => {
    if (to !== null && board[to]?.side !== side) out.push({ from, to });
  };
  for (let from = 0; from < 90; from++) {
    const p = board[from];
    if (!p || p.side !== side) continue;
    const c = colOf(from);
    const r = rowOf(from);
    switch (p.type) {
      case "K":
        for (const [dc, dr] of ORTHO) if (inPalace(side, c + dc, r + dr)) add(from, at(c + dc, r + dr));
        break;
      case "A":
        for (const [dc, dr] of DIAG) if (inPalace(side, c + dc, r + dr)) add(from, at(c + dc, r + dr));
        break;
      case "B": // đi chữ "điền", bị cản mắt, không qua sông
        for (const [dc, dr] of DIAG) {
          const eye = at(c + dc, r + dr);
          const to = at(c + 2 * dc, r + 2 * dr);
          if (eye !== null && to !== null && !board[eye] && ownHalf(side, r + 2 * dr)) add(from, to);
        }
        break;
      case "N": // 1 bước thẳng (chân) rồi 1 bước chéo ra xa; chân có quân → bị cản
        for (const [dc, dr] of ORTHO) {
          const leg = at(c + dc, r + dr);
          if (leg === null || board[leg]) continue;
          if (dc === 0) for (const s of [-1, 1]) add(from, at(c + s, r + 2 * dr));
          else for (const s of [-1, 1]) add(from, at(c + 2 * dc, r + s));
        }
        break;
      case "R":
      case "C":
        for (const [dc, dr] of ORTHO) {
          let screen = false; // Pháo: đã gặp ngòi chưa
          for (let k = 1; ; k++) {
            const to = at(c + dc * k, r + dr * k);
            if (to === null) break;
            const target = board[to];
            if (p.type === "R") {
              add(from, to);
              if (target) break;
            } else if (!screen) {
              if (target) screen = true; // ngòi: quân bất kỳ màu
              else add(from, to);
            } else if (target) {
              if (target.side !== side) add(from, to); // ăn qua đúng 1 ngòi
              break;
            }
          }
        }
        break;
      case "P":
        add(from, at(c, r + forward(side)));
        if (crossedRiver(side, r)) for (const s of [-1, 1]) add(from, at(c + s, r));
        break;
    }
  }
  return out;
}

const kingPoint = (board: Board, side: Side) => board.findIndex((p) => p?.side === side && p.type === "K");

// T-21: bị chiếu = 2 Tướng lộ mặt, hoặc có nước của địch ăn được Tướng mình.
export function inCheck(board: Board, side: Side): boolean {
  const king = kingPoint(board, side);
  const enemyKing = kingPoint(board, opposite(side));
  if (king < 0) return true;
  if (enemyKing >= 0 && colOf(king) === colOf(enemyKing)) {
    const [lo, hi] = king < enemyKing ? [king, enemyKing] : [enemyKing, king];
    let clear = true;
    for (let p = lo + 9; p < hi; p += 9) if (board[p]) clear = false;
    if (clear) return true;
  }
  return pieceMoves(board, opposite(side)).some((m) => m.to === king);
}

export function makeMove(pos: XiangqiPos, m: XiangqiMove): XiangqiPos {
  const board = pos.board.slice();
  const captured = board[m.to];
  board[m.to] = board[m.from];
  board[m.from] = null;
  return { ...pos, board, turn: opposite(pos.turn), noCapture: captured ? 0 : pos.noCapture + 1, lastMove: m };
}

// T-20: giả hợp lệ → đi thử → bỏ nước để Tướng người vừa đi bị chiếu / lộ mặt.
export function legalMoves(pos: XiangqiPos): XiangqiMove[] {
  return pieceMoves(pos.board, pos.turn).filter((m) => !inCheck(makeMove(pos, m).board, pos.turn));
}
