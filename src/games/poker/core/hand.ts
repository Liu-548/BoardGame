// Chấm bài: chọn 5 lá mạnh nhất trong 5–7 lá.
import type { Card } from "./types";

const HAND_NAMES = [
  "Mậu thầu",
  "Đôi",
  "Hai đôi",
  "Sám cô",
  "Sảnh",
  "Thùng",
  "Cù lũ",
  "Tứ quý",
  "Thùng phá sảnh",
];

/** Điểm bài: [loại bài, rồi các hạng để so khi cùng loại]. So bằng `compareScores`. */
export type Score = number[];

export const handName = (score: Score) => (score[0] === 8 && score[1] === 14 ? "Sảnh rồng" : HAND_NAMES[score[0]]);

export function compareScores(a: Score, b: Score): number {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

function scoreFive(cards: Card[]): Score {
  const ranks = cards.map((c) => (c.rank === 1 ? 14 : c.rank)).sort((a, b) => b - a);
  const count = (rank: number) => ranks.filter((r) => r === rank).length;
  // Hạng xuất hiện nhiều đứng trước (đôi, sám, tứ quý), rồi tới hạng cao.
  const groups = [...new Set(ranks)].sort((a, b) => count(b) - count(a) || b - a);
  const flush = cards.every((c) => c.suit === cards[0].suit);
  const wheel = ranks.join() === "14,5,4,3,2"; // A-2-3-4-5: A tính là 1
  const straight = wheel || (groups.length === 5 && ranks[0] - ranks[4] === 4);
  const straightHigh = wheel ? 5 : ranks[0];

  if (straight && flush) return [8, straightHigh];
  if (count(groups[0]) === 4) return [7, ...groups];
  if (count(groups[0]) === 3 && groups.length === 2) return [6, ...groups];
  if (flush) return [5, ...ranks];
  if (straight) return [4, straightHigh];
  if (count(groups[0]) === 3) return [3, ...groups];
  if (count(groups[0]) === 2 && groups.length === 3) return [2, ...groups];
  if (count(groups[0]) === 2) return [1, ...groups];
  return [0, ...ranks];
}

export function bestScore(cards: Card[]): Score {
  if (cards.length === 5) return scoreFive(cards);
  // Bỏ lần lượt từng lá cho tới khi còn 5 (7 lá: 42 lần chấm, đủ nhanh).
  return cards
    .map((_, skip) => bestScore(cards.filter((_, i) => i !== skip)))
    .reduce((best, score) => (compareScores(score, best) > 0 ? score : best));
}
