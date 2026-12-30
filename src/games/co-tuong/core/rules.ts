// xiangqiRules — ghép luật cờ tướng vào hợp đồng chung DuelRules (docs/co-tuong/02-THIET-KE.md mục 5).
import type { DuelRules } from "../../../shared/duel/types";
import { START_FEN, opposite, parseFen, positionKey } from "./board";
import { outcome, perpetualWarning } from "./end";
import { inCheck, legalMoves, makeMove } from "./moves";
import { notate } from "./notation";
import type { Side, XiangqiMove, XiangqiPos } from "./types";

export type XiangqiConfig = Record<string, never>;
export type PublicXiangqiPos = Omit<XiangqiPos, "history"> & { inCheck: boolean; perpetualWarning: Side | null };

export const xiangqiRules: DuelRules<XiangqiPos, XiangqiMove, never, XiangqiConfig> = {
  colors: ["red", "black"],
  defaultGameConfig: () => ({}),
  sanitizeGameConfig: (raw) => (raw === undefined || (typeof raw === "object" && raw !== null) ? {} : null),
  start() {
    const { board, turn } = parseFen(START_FEN);
    return { board, turn, noCapture: 0, history: [{ key: positionKey(board, turn), gaveCheck: false, by: null }], notation: [], lastMove: null };
  },
  turn: (pos) => pos.turn,
  play(pos, move, color) {
    if (color !== pos.turn) return { error: "Chưa tới lượt bạn" };
    const found = legalMoves(pos).find((m) => m.from === move.from && m.to === move.to); // chỉ so ===
    if (!found) return { error: "Nước đi không hợp lệ" };
    const text = notate(pos.board, found);
    const next = makeMove(pos, found);
    const entry = { key: positionKey(next.board, next.turn), gaveCheck: inCheck(next.board, opposite(pos.turn)), by: pos.turn }; // T-31
    return { pos: { ...next, history: [...pos.history, entry], notation: [...pos.notation, text] } };
  },
  outcome,
  allowsDraw: true,
  publicPos(pos): PublicXiangqiPos {
    const { history: _history, ...rest } = pos;
    return { ...rest, inCheck: inCheck(pos.board, pos.turn), perpetualWarning: perpetualWarning(pos) };
  },
};
