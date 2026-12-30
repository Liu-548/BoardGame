// Nhận diện bộ bài và so bộ nào đè được bộ nào. Client dùng chung để bật/tắt nút Đánh.
import type { Card } from "./types";

const HEO = 15;
const SUIT_ORDER = ["s", "c", "d", "h"]; // bích < chuồn < rô < cơ

/** 3 nhỏ nhất … K = 13, A = 14, heo = 15. */
export const value = (c: Card) => (c.rank <= 2 ? c.rank + 13 : c.rank);
const strength = (c: Card) => value(c) * 4 + SUIT_ORDER.indexOf(c.suit);
export const sortCards = (cards: Card[]) => [...cards].sort((a, b) => strength(a) - strength(b));

export type ComboKind = "single" | "pair" | "triple" | "quad" | "straight" | "pairs"; // pairs = đôi thông
export interface Combo {
  kind: ComboKind;
  length: number; // số lá
  high: Card; // lá lớn nhất, dùng để so
}

const consecutive = (values: number[]) => values.every((v, i) => i === 0 || v === values[i - 1] + 1);

/** null = không phải bộ hợp lệ. */
export function classify(cards: Card[]): Combo | null {
  const sorted = sortCards(cards);
  const values = sorted.map(value);
  const length = cards.length;
  if (length === 0) return null;
  const high = sorted[length - 1];
  const make = (kind: ComboKind): Combo => ({ kind, length, high });

  if (values[0] === values[length - 1]) return length <= 4 ? make((["single", "pair", "triple", "quad"] as const)[length - 1]) : null;
  if (values[length - 1] === HEO) return null; // sảnh và đôi thông không được có heo
  if (length >= 3 && consecutive(values)) return make("straight");
  const evens = values.filter((_, i) => i % 2 === 0);
  const odds = values.filter((_, i) => i % 2 === 1);
  if (length >= 6 && length % 2 === 0 && evens.every((v, i) => v === odds[i]) && consecutive(evens)) return make("pairs");
  return null;
}

const isHeo = (c: Combo, kind: ComboKind) => c.kind === kind && value(c.high) === HEO;

/** Bộ "hàng" `next` chặt được `top` khác loại: 3 đôi thông < tứ quý < 4 đôi thông. */
function chops(next: Combo, top: Combo): boolean {
  const threePairs = top.kind === "pairs" && top.length === 6;
  if (next.kind === "pairs" && next.length === 6) return isHeo(top, "single");
  if (next.kind === "quad") return isHeo(top, "single") || isHeo(top, "pair") || threePairs;
  if (next.kind === "pairs") return isHeo(top, "single") || isHeo(top, "pair") || threePairs || top.kind === "quad";
  return false;
}

export function beats(next: Combo, top: Combo): boolean {
  if (next.kind === top.kind && next.length === top.length) return strength(next.high) > strength(top.high);
  return chops(next, top);
}

/** Trên tay có 4 đôi thông đè được `top` không (được đánh cả khi đã bỏ lượt). */
export function hasFourPairs(hand: Card[], top: Combo): boolean {
  const sorted = sortCards(hand);
  for (let first = 3; first + 3 < HEO; first++) {
    const run = [0, 1, 2, 3].flatMap((i) => sorted.filter((c) => value(c) === first + i).slice(-2));
    const combo = run.length === 8 ? classify(run) : null;
    if (combo && beats(combo, top)) return true;
  }
  return false;
}

/** Tiền phạt heo: đen 1, đỏ 2. */
export const heoPoints = (cards: Card[]) =>
  cards.filter((c) => c.rank === 2).reduce((sum, c) => sum + (c.suit === "s" || c.suit === "c" ? 1 : 2), 0);

/** Tên bộ tới trắng, null nếu không có. */
export function instantWinName(hand: Card[]): string | null {
  const count = (v: number) => hand.filter((c) => value(c) === v).length;
  const values = Array.from({ length: 13 }, (_, i) => i + 3);
  const noHeo = values.slice(0, -1);
  if (count(HEO) === 4) return "tứ quý heo";
  if (noHeo.every((v) => count(v) > 0)) return "sảnh rồng";
  if (noHeo.some((v) => [0, 1, 2, 3, 4].every((i) => v + i < HEO && count(v + i) >= 2))) return "5 đôi thông";
  if (values.reduce((sum, v) => sum + Math.floor(count(v) / 2), 0) === 6) return "6 đôi";
  return null;
}
