// goRules — ghép luật cờ vây vào hợp đồng chung DuelRules (docs/co-vay/02-THIET-KE.md mục 5).
import type { DuelResult, DuelRules } from "../../../shared/duel/types";
import { boardString } from "./board";
import { handicapPoints } from "./handicap";
import { pass, tryPlace } from "./play";
import { acceptScore, resume, toggleDead } from "./score";
import { HANDICAPS, SIZES } from "./types";
import type { GoCommand, GoConfig, GoMove, GoPos, Handicap, Size, Stone } from "./types";

export type PublicGoPos = Omit<GoPos, "positions">;

export const goRules: DuelRules<GoPos, GoMove, GoCommand, GoConfig> = {
  colors: ["b", "w"], // Đen đi trước
  defaultGameConfig: () => ({ size: 9, handicap: 0 }),
  // G-41: bàn 9×9 chấp tối đa 5.
  sanitizeGameConfig(raw) {
    if (typeof raw !== "object" || raw === null) return null;
    const { size, handicap } = raw as { size?: unknown; handicap?: unknown };
    if (!SIZES.includes(size as Size) || !HANDICAPS.includes(handicap as Handicap)) return null;
    if (size === 9 && (handicap as number) > 5) return null;
    return { size: size as Size, handicap: handicap as Handicap };
  },
  // G-40: quân chấp đặt sẵn, Trắng đi trước, komi 0,5; không chấp: Đen đi trước, komi 7,5.
  start({ size, handicap }) {
    const board: (Stone | null)[] = Array(size * size).fill(null);
    for (const p of handicapPoints(size, handicap)) board[p] = "b";
    return {
      size,
      board,
      turn: handicap ? "w" : "b",
      phase: "play",
      passes: 0,
      lastPasser: null,
      positions: [boardString(board)],
      captures: { b: 0, w: 0 },
      komi: handicap ? 0.5 : 7.5,
      dead: [],
      accepted: { b: false, w: false },
      score: null,
      lastMove: null,
    };
  },
  turn: (pos) => (pos.phase === "play" ? pos.turn : null),
  play(pos, move, color) {
    if (pos.phase !== "play" || color !== pos.turn) return { error: "Chưa tới lượt bạn" };
    if ("pass" in move && move.pass === true) return { pos: pass(pos) };
    if ("point" in move) return tryPlace(pos, move.point);
    return { error: "Nước đi không hợp lệ" };
  },
  command(pos, cmd, color) {
    if (pos.phase !== "scoring") return { error: "Chỉ dùng được lúc tính điểm" };
    if (cmd.type === "TOGGLE_DEAD") return toggleDead(pos, cmd.point);
    if (cmd.type === "ACCEPT_SCORE") return { pos: acceptScore(pos, color as Stone) };
    if (cmd.type === "RESUME") return { pos: resume(pos) };
    return { error: "Lệnh không hợp lệ" };
  },
  // G-34: không có hoà (komi ,5).
  outcome(pos): DuelResult | null {
    if (pos.phase !== "done" || !pos.score) return null;
    const { b, w } = pos.score;
    return { winner: b > w ? "b" : "w", reason: "score", margin: Math.abs(b - w) };
  },
  allowsDraw: false,
  canTakeback: (pos) => pos.phase === "play",
  publicPos: ({ positions: _positions, ...rest }): PublicGoPos => rest,
};
