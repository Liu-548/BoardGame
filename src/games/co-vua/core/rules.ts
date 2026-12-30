// chessRules — ghép luật cờ vua vào hợp đồng chung DuelRules (docs/co-vua/02-THIET-KE.md mục 5).
import type { DuelRules } from "../../../shared/duel/types";
import { START_FEN, parseFen } from "./board";
import { outcome, timeoutResult } from "./end";
import { legalMoves, makeMove, positionKey } from "./moves";
import { san } from "./san";
import type { ChessMove, ChessPos } from "./types";

export type ChessConfig = Record<string, never>;
export type PublicChessPos = Omit<ChessPos, "keys">;

export const chessRules: DuelRules<ChessPos, ChessMove, never, ChessConfig> = {
  colors: ["w", "b"],
  defaultGameConfig: () => ({}),
  sanitizeGameConfig: (raw) => (raw === undefined || (typeof raw === "object" && raw !== null) ? {} : null),
  start() {
    const pos = parseFen(START_FEN);
    return { ...pos, keys: [positionKey(pos)] };
  },
  turn: (pos) => pos.turn,
  play(pos, move, color) {
    if (color !== pos.turn) return { error: "Chưa tới lượt bạn" };
    const legal = legalMoves(pos);
    // Dữ liệu từ client: chỉ so ===, nước lạ/thiếu phong cấp (V-23) đều không khớp.
    const found = legal.find((m) => m.from === move.from && m.to === move.to && (m.promotion ?? null) === (move.promotion ?? null));
    if (!found) return { error: "Nước đi không hợp lệ" };
    const text = san(pos, found, legal);
    const next = makeMove(pos, found);
    return { pos: { ...next, keys: [...pos.keys, positionKey(next)], san: [...pos.san, text] } };
  },
  outcome,
  timeoutResult,
  allowsDraw: true,
  publicPos: ({ keys: _keys, ...rest }): PublicChessPos => rest,
};
