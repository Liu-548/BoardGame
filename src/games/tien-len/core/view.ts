// viewFor: state đã lọc gửi cho 1 người. Bài người khác chỉ lộ khi hết ván.
import type { Card, Chop, Config, GameState, Pending, Top } from "./types";

export interface ViewPlayer {
  id: string;
  name: string;
  score: number;
  delta: number;
  cardCount: number;
  hand: Card[] | null; // null = bài úp
  passed: boolean;
  place: number;
  cong: boolean;
  away: boolean;
}

export interface TienLenView {
  youId: string;
  config: Config;
  players: ViewPlayer[];
  handNo: number;
  top: Top | null;
  chop: Chop | null;
  mustPlay: Card | null;
  instantWin: string | null;
  pending: Pending | null;
  over: boolean;
}

export function viewFor(s: GameState, playerId: string): TienLenView {
  const pending = s.pending[s.pending.length - 1] ?? null;
  const handEnded = pending?.kind !== "NEED_PLAY";
  return {
    youId: playerId,
    config: s.config,
    players: s.players.map(({ id, name, score, delta, hand, passed, place, cong, away }) => ({
      id,
      name,
      score,
      delta,
      cardCount: hand.length,
      hand: handEnded || id === playerId ? hand : null,
      passed,
      place,
      cong,
      away,
    })),
    handNo: s.handNo,
    top: s.top,
    chop: s.chop,
    // Lá nhỏ nhất là của người đang tới lượt: chỉ nói cho người đó.
    mustPlay: pending?.kind === "NEED_PLAY" && pending.playerId === playerId ? s.mustPlay : null,
    instantWin: s.instantWin,
    pending,
    over: s.over,
  };
}
