// Các game bài tây chủ phòng đổi qua lại được mà không phải lập phòng mới.
export const CARD_GAMES = [
  { id: "cau-ca", title: "Câu cá" },
  { id: "poker", title: "Poker" },
  { id: "xi-dach", title: "Xì dách" },
  { id: "tien-len", title: "Tiến lên" },
] as const;

export type CardGameId = (typeof CARD_GAMES)[number]["id"];

/** Rời game đang mở để sang game khác cùng phòng (không có = về Sảnh). */
export interface NextGame {
  game: CardGameId;
  session: { name: string; code: string };
}

export const isCardGame = (id: string): id is CardGameId => CARD_GAMES.some((g) => g.id === id);
