import { MAX_PLAYERS as CAU_CA_MAX } from "../../games/cau-ca/core/types";
import { MAX_PLAYERS as POKER_MAX } from "../../games/poker/core/types";
import { MAX_PLAYERS as TIEN_LEN_MAX } from "../../games/tien-len/core/types";
import { MAX_PLAYERS as XI_DACH_MAX } from "../../games/xi-dach/core/types";

// Các game bài tây chủ phòng đổi qua lại được mà không phải lập phòng mới.
export const CARD_GAMES = [
  { id: "cau-ca", title: "Câu cá", maxPlayers: CAU_CA_MAX },
  { id: "poker", title: "Poker", maxPlayers: POKER_MAX },
  { id: "xi-dach", title: "Xì dách", maxPlayers: XI_DACH_MAX },
  { id: "tien-len", title: "Tiến lên", maxPlayers: TIEN_LEN_MAX },
] as const;

export type CardGameId = (typeof CARD_GAMES)[number]["id"];

/** Rời game đang mở để sang game khác cùng phòng (không có = về Sảnh). */
export interface NextGame {
  game: CardGameId;
  session: { name: string; code: string };
}

export const isCardGame = (id: string): id is CardGameId => CARD_GAMES.some((g) => g.id === id);
