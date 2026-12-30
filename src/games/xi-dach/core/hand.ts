// Tính điểm và so bài.
import type { Card } from "./types";
import { MAX_CARDS } from "./types";

export type HandKind = "bust" | "normal" | "five" | "xi_dach" | "xi_bang";
const STRENGTH: Record<HandKind, number> = { bust: 0, normal: 1, five: 2, xi_dach: 3, xi_bang: 4 };
const MULTIPLIER: Record<HandKind, number> = { bust: 0, normal: 1, five: 2, xi_dach: 2, xi_bang: 3 };

export interface HandValue {
  kind: HandKind;
  points: number;
}

/** 2–3 lá: mỗi A tính 1, 10 hoặc 11, chọn cách được điểm cao nhất mà không quá 21. Từ 4 lá: A tính 1. */
export function handValue(cards: Card[]): HandValue {
  const aceValues = cards.length <= 3 ? [1, 10, 11] : [1];
  let totals = [0];
  for (const c of cards) {
    const values = c.rank === 1 ? aceValues : [Math.min(c.rank, 10)];
    totals = totals.flatMap((t) => values.map((v) => t + v));
  }
  const valid = totals.filter((t) => t <= 21);
  const points = valid.length > 0 ? Math.max(...valid) : Math.min(...totals);

  const aces = cards.filter((c) => c.rank === 1).length;
  if (cards.length === 2 && aces === 2) return { kind: "xi_bang", points };
  if (cards.length === 2 && aces === 1 && cards.some((c) => c.rank >= 10)) return { kind: "xi_dach", points };
  if (points > 21) return { kind: "bust", points };
  return { kind: cards.length === MAX_CARDS ? "five" : "normal", points };
}

export const isSpecial = (cards: Card[]) => ["xi_dach", "xi_bang"].includes(handValue(cards).kind);
/** Chưa quắc và chưa đủ 5 lá (đúng 21 vẫn được rút, ví dụ A-A-9 rút tiếp để săn ngũ linh). */
export const canDraw = (cards: Card[]) => cards.length < MAX_CARDS && handValue(cards).points <= 21;

/** Con so với cái: dương = con thắng mấy lần cược, âm = con thua, 0 = hoà. */
export function compareHands(player: Card[], dealer: Card[]): number {
  const p = handValue(player);
  const d = handValue(dealer);
  const diff = STRENGTH[p.kind] - STRENGTH[d.kind] || (p.kind === "normal" ? p.points - d.points : 0);
  if (diff === 0) return 0;
  return diff > 0 ? MULTIPLIER[p.kind] : -MULTIPLIER[d.kind];
}
