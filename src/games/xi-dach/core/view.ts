// viewFor: state đã lọc gửi cho 1 người. Ẩn bộ bài, số ngẫu nhiên và bài chưa lật của người khác.
import { handValue } from "./hand";
import type { HandValue } from "./hand";
import { legalMoves } from "./reduce";
import type { Card, Config, GameState, Pending, Settlement } from "./types";

export interface ViewPlayer {
  id: string;
  name: string;
  chips: number;
  bet: number;
  away: boolean;
  cardCount: number;
  cards: Card[] | null; // null = bài úp
  value: HandValue | null; // chỉ có khi thấy bài
  settled: Settlement | null;
}

export interface XiDachView {
  youId: string;
  config: Config;
  players: ViewPlayer[];
  handNo: number;
  dealer: number;
  pending: Pending | null;
  moves: ReturnType<typeof legalMoves> | null; // chỉ có khi tới lượt bạn
  over: boolean;
}

export function viewFor(s: GameState, playerId: string): XiDachView {
  const pending = s.pending[s.pending.length - 1] ?? null;
  const myTurn = pending?.kind === "NEED_DRAW" && pending.playerId === playerId;
  return {
    youId: playerId,
    config: s.config,
    players: s.players.map((p, seat) => {
      const visible = p.cards.length > 0 && (p.id === playerId || (seat === s.dealer ? s.dealerShown : p.settled !== null));
      return {
        id: p.id,
        name: p.name,
        chips: p.chips,
        bet: p.bet,
        away: p.away,
        cardCount: p.cards.length,
        cards: visible ? p.cards : null,
        value: visible ? handValue(p.cards) : null,
        settled: p.settled,
      };
    }),
    handNo: s.handNo,
    dealer: s.dealer,
    pending,
    moves: myTurn ? legalMoves(s, s.players.findIndex((p) => p.id === playerId)) : null,
    over: s.over,
  };
}
