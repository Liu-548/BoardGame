// Các phòng bài tây tìm nhau để chuyển cả nhóm khi chủ phòng đổi game.
import type { CardGameId } from "../card-table/games";

export interface CardRoomEnv {
  DEV_TOOLS?: string;
  CAU_CA_ROOM: DurableObjectNamespace;
  POKER_ROOM: DurableObjectNamespace;
  XI_DACH_ROOM: DurableObjectNamespace;
  TIEN_LEN_ROOM: DurableObjectNamespace;
}

export const cardRooms = (env: CardRoomEnv): Record<CardGameId, DurableObjectNamespace> => ({
  "cau-ca": env.CAU_CA_ROOM,
  poker: env.POKER_ROOM,
  "xi-dach": env.XI_DACH_ROOM,
  "tien-len": env.TIEN_LEN_ROOM,
});
