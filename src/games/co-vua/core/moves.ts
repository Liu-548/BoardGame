// Sinh nước cờ vua (docs/co-vua/02-THIET-KE.md mục 2).
import { at, fileOf, opposite, placement, rankOf, squareName } from "./board";
import type { ChessMove, ChessPos, Color, Piece, Promotion, Square } from "./types";

type Board = (Piece | null)[];
const ROOK_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const BISHOP_DIRS = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
const KNIGHT_JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]];
const KING_STEPS = [...ROOK_DIRS, ...BISHOP_DIRS];
const PROMOTIONS: Promotion[] = ["Q", "R", "B", "N"];

const is = (p: Piece | null, color: Color, ...types: Piece["type"][]) => p !== null && p.color === color && types.includes(p.type);

// V-21: ô `sq` có bị bên `by` khống chế không — nhìn NGƯỢC từ sq, không sinh nước của đối phương.
export function isAttacked(board: Board, sq: Square, by: Color): boolean {
  const f = fileOf(sq);
  const r = rankOf(sq);
  const pawnFrom = by === "w" ? -1 : 1; // Tốt trắng đứng ở hàng thấp hơn ô bị ăn
  for (const df of [-1, 1]) {
    const s = at(f + df, r + pawnFrom);
    if (s !== null && is(board[s], by, "P")) return true;
  }
  for (const [df, dr] of KNIGHT_JUMPS) {
    const s = at(f + df, r + dr);
    if (s !== null && is(board[s], by, "N")) return true;
  }
  for (const [df, dr] of KING_STEPS) {
    const s = at(f + df, r + dr);
    if (s !== null && is(board[s], by, "K")) return true;
  }
  for (const [dirs, types] of [[ROOK_DIRS, ["R", "Q"]], [BISHOP_DIRS, ["B", "Q"]]] as const) {
    for (const [df, dr] of dirs) {
      for (let k = 1; ; k++) {
        const s = at(f + df * k, r + dr * k);
        if (s === null) break;
        const p = board[s];
        if (p) {
          if (is(p, by, ...types)) return true;
          break;
        }
      }
    }
  }
  return false;
}

export const kingSquare = (board: Board, color: Color) => board.findIndex((p) => p !== null && p.color === color && p.type === "K");
export const inCheck = (pos: ChessPos, color: Color) => isAttacked(pos.board, kingSquare(pos.board, color), opposite(color));

// Nước "giả hợp lệ": đúng cách đi của quân, chưa xét Vua mình bị chiếu (trừ nhập thành — V-22).
export function pseudoMoves(pos: ChessPos): ChessMove[] {
  const { board, turn } = pos;
  const enemy = opposite(turn);
  const out: ChessMove[] = [];
  const add = (from: Square, to: Square) => {
    const p = board[from]!;
    // V-23: Tốt tới hàng cuối sinh 4 nước phong cấp.
    if (p.type === "P" && (rankOf(to) === 7 || rankOf(to) === 0)) for (const promotion of PROMOTIONS) out.push({ from, to, promotion });
    else out.push({ from, to });
  };
  for (let from = 0; from < 64; from++) {
    const p = board[from];
    if (!p || p.color !== turn) continue;
    const f = fileOf(from);
    const r = rankOf(from);
    if (p.type === "P") {
      const dir = turn === "w" ? 1 : -1;
      const one = at(f, r + dir);
      if (one !== null && !board[one]) {
        add(from, one);
        const two = at(f, r + 2 * dir);
        if (r === (turn === "w" ? 1 : 6) && two !== null && !board[two]) add(from, two);
      }
      for (const df of [-1, 1]) {
        const s = at(f + df, r + dir);
        if (s !== null && (board[s]?.color === enemy || s === pos.ep)) add(from, s);
      }
      continue;
    }
    if (p.type === "N" || p.type === "K") {
      for (const [df, dr] of p.type === "N" ? KNIGHT_JUMPS : KING_STEPS) {
        const s = at(f + df, r + dr);
        if (s !== null && board[s]?.color !== turn) add(from, s);
      }
      if (p.type === "K") castlingMoves(pos, from, out);
      continue;
    }
    const dirs = p.type === "R" ? ROOK_DIRS : p.type === "B" ? BISHOP_DIRS : KING_STEPS;
    for (const [df, dr] of dirs) {
      for (let k = 1; ; k++) {
        const s = at(f + df * k, r + dr * k);
        if (s === null) break;
        const target = board[s];
        if (!target) add(from, s);
        else {
          if (target.color === enemy) add(from, s);
          break;
        }
      }
    }
  }
  return out;
}

// V-22: nhập thành kiểm đủ 5 điều kiện ngay tại đây (01-LUAT §1.3).
function castlingMoves(pos: ChessPos, from: Square, out: ChessMove[]): void {
  const { board, turn, castling } = pos;
  const home = turn === "w" ? 4 : 60;
  if (from !== home) return;
  const enemy = opposite(turn);
  const attacked = (s: Square) => isAttacked(board, s, enemy);
  const rookOk = (s: Square) => is(board[s], turn, "R");
  if (attacked(home)) return; // đang bị chiếu
  const kSide = turn === "w" ? castling.wK : castling.bK;
  const qSide = turn === "w" ? castling.wQ : castling.bQ;
  if (kSide && rookOk(home + 3) && !board[home + 1] && !board[home + 2] && !attacked(home + 1) && !attacked(home + 2)) {
    out.push({ from, to: home + 2 });
  }
  // Nhập thành dài: b-file chỉ cần trống, không cần an toàn.
  if (qSide && rookOk(home - 4) && !board[home - 1] && !board[home - 2] && !board[home - 3] && !attacked(home - 1) && !attacked(home - 2)) {
    out.push({ from, to: home - 2 });
  }
}

// V-24: đi 1 nước, trả bản MỚI. Không kiểm hợp lệ. `keys`/`san` để nguyên (rules.ts cập nhật).
export function makeMove(pos: ChessPos, m: ChessMove): ChessPos {
  const board = pos.board.slice();
  const piece = board[m.from]!;
  let captured = board[m.to];
  // Bắt tốt qua đường: quân bị ăn nằm ở ô KHÁC ô đích.
  if (piece.type === "P" && m.to === pos.ep && fileOf(m.from) !== fileOf(m.to) && !captured) {
    const victim = m.to + (piece.color === "w" ? -8 : 8);
    captured = board[victim];
    board[victim] = null;
  }
  board[m.to] = m.promotion ? { color: piece.color, type: m.promotion } : piece;
  board[m.from] = null;
  if (piece.type === "K" && Math.abs(m.to - m.from) === 2) {
    const kingSide = m.to > m.from;
    const rookFrom = kingSide ? m.from + 3 : m.from - 4;
    board[kingSide ? m.from + 1 : m.from - 1] = board[rookFrom];
    board[rookFrom] = null;
  }
  const castling = { ...pos.castling };
  if (piece.type === "K") {
    if (piece.color === "w") castling.wK = castling.wQ = false;
    else castling.bK = castling.bQ = false;
  }
  // Xe đi khỏi ô gốc, hoặc BỊ ĂN tại ô gốc → mất quyền nhập thành phía đó (01-LUAT §3).
  for (const s of [m.from, m.to]) {
    if (s === 0) castling.wQ = false;
    if (s === 7) castling.wK = false;
    if (s === 56) castling.bQ = false;
    if (s === 63) castling.bK = false;
  }
  return {
    ...pos,
    board,
    turn: opposite(pos.turn),
    castling,
    ep: piece.type === "P" && Math.abs(m.to - m.from) === 16 ? (m.from + m.to) / 2 : null,
    halfmove: piece.type === "P" || captured ? 0 : pos.halfmove + 1,
    lastMove: m,
  };
}

// V-20: giả hợp lệ → đi thử → bỏ nước để Vua người vừa đi bị khống chế.
export function legalMoves(pos: ChessPos): ChessMove[] {
  return pseudoMoves(pos).filter((m) => {
    const next = makeMove(pos, m);
    return !isAttacked(next.board, kingSquare(next.board, pos.turn), next.turn);
  });
}

// V-30: khoá thế cờ — ô bắt tốt qua đường chỉ tính khi có nước bắt đó thật sự đi được.
export function positionKey(pos: ChessPos): string {
  const c = pos.castling;
  const rights = (c.wK ? "K" : "") + (c.wQ ? "Q" : "") + (c.bK ? "k" : "") + (c.bQ ? "q" : "") || "-";
  const epLive = pos.ep !== null && legalMoves(pos).some((m) => m.to === pos.ep && pos.board[m.from]?.type === "P");
  return `${placement(pos.board)} ${pos.turn} ${rights} ${epLive ? squareName(pos.ep!) : "-"}`;
}
