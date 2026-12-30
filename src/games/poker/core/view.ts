// viewFor: state đã lọc gửi cho 1 người. Ẩn bộ bài, số ngẫu nhiên và bài riêng của người khác.
import { bestScore, handName } from "./hand";
import { legalMoves } from "./reduce";
import type { Card, GameState, HandResult, Pending, PokerPlayer } from "./types";
import { HANDS_PER_LEVEL } from "./types";

export type ViewPlayer = Omit<PokerPlayer, "hole" | "acted"> & { cards: Card[] | null }; // null = bài úp

export interface PokerView {
  youId: string;
  players: ViewPlayer[];
  handNo: number;
  button: number;
  smallBlind: number;
  handsToNextLevel: number;
  board: Card[];
  pot: number; // mọi chip đã cược trong ván
  pending: Pending | null;
  moves: ReturnType<typeof legalMoves> | null; // chỉ có khi tới lượt bạn
  yourHandName: string | null; // bài mạnh nhất hiện có (từ khi đủ 3 lá chung)
  result: HandResult | null;
  over: boolean;
}

export function viewFor(s: GameState, playerId: string): PokerView {
  const seat = s.players.findIndex((p) => p.id === playerId);
  const me = s.players[seat];
  const pending = s.pending[s.pending.length - 1] ?? null;
  const shown = new Set(s.result?.shown.map((h) => h.playerId));
  const myTurn = pending?.kind === "NEED_BET" && pending.playerId === playerId;
  return {
    youId: playerId,
    players: s.players.map(({ hole, acted: _acted, ...p }) => ({
      ...p,
      cards: p.id === playerId || shown.has(p.id) ? hole : null,
    })),
    handNo: s.handNo,
    button: s.button,
    smallBlind: s.smallBlind,
    handsToNextLevel: HANDS_PER_LEVEL - ((s.handNo - 1) % HANDS_PER_LEVEL),
    board: s.board,
    pot: s.players.reduce((sum, p) => sum + p.committed, 0),
    pending,
    moves: myTurn ? legalMoves(s, seat) : null,
    yourHandName: me?.hole.length && s.board.length >= 3 ? handName(bestScore([...me.hole, ...s.board])) : null,
    result: s.result,
    over: s.over,
  };
}
