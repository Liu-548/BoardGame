// Kết thúc ván cờ tướng (docs/co-tuong/02-THIET-KE.md mục 3).
import { opposite } from "./board";
import { inCheck, legalMoves } from "./moves";
import type { HistoryEntry, Side, XiangqiPos } from "./types";
import type { DuelResult } from "../../../shared/duel/types";

export const NO_CAPTURE_DRAW = 120; // 60 nước mỗi bên (01-LUAT §2.3)

// T-33: trong chu kỳ lặp vừa rồi (từ lần xuất hiện trước của khoá cuối tới giờ), bên nào chiếu ở MỌI nước của mình.
// Trả các bên chiếu dai; null nếu khoá cuối chưa lặp tới `times` lần.
function perpetualSides(history: HistoryEntry[], times: number): Side[] | null {
  const last = history[history.length - 1].key;
  const idx = history.flatMap((h, i) => (h.key === last ? [i] : []));
  if (idx.length < times) return null;
  const cycle = history.slice(idx[idx.length - 2] + 1);
  return (["red", "black"] as const).filter((s) => {
    const mine = cycle.filter((h) => h.by === s);
    return mine.length > 0 && mine.every((h) => h.gaveCheck);
  });
}

export function outcome(pos: XiangqiPos): DuelResult | null {
  // T-32.1: hết nước đi hợp lệ → THUA, bị chiếu hay không cũng vậy (khác cờ vua).
  if (legalMoves(pos).length === 0) {
    return { winner: opposite(pos.turn), reason: inCheck(pos.board, pos.turn) ? "checkmate" : "no-moves" };
  }
  const sides = perpetualSides(pos.history, 3);
  if (sides) {
    // Mục 10 dòng 8: đúng 1 bên chiếu dai → bên đó thua; không ai / cả hai → hoà.
    return sides.length === 1 ? { winner: opposite(sides[0]), reason: "perpetual-check" } : { winner: null, reason: "repetition" };
  }
  if (pos.noCapture >= NO_CAPTURE_DRAW) return { winner: null, reason: "no-capture" };
  return null;
}

// T-34: cảnh báo ở lần lặp thứ 2 cho bên đang chiếu dai.
export function perpetualWarning(pos: XiangqiPos): Side | null {
  const sides = perpetualSides(pos.history, 2);
  return sides && sides.length === 1 ? sides[0] : null;
}
