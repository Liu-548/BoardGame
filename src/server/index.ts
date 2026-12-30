// Việc 3.1: Worker "hello world". Việc 3.2: chuyển request sang Durable
// Object (Room), có WebSocket + Hibernation (việc 3.3).
//
// Việc 3.4: định tuyến theo mã phòng — đường dẫn `/room/<mã>`. `env.ROOM.
// idFromName(code)` LUÔN trả về cùng 1 ID cho cùng 1 chuỗi `code`, nên "cùng
// mã → cùng Room" tự động đúng, không cần tự lưu bảng ánh xạ mã→instance ở
// đâu cả. Chưa có màn hình lobby để tự sinh mã (việc 3.9) — tạm thời ai gõ mã
// gì trên URL thì vào đúng phòng đó, kể cả mã tự bịa.

import { WerewolfRoom } from "../games/werewolf/server/room";
import { CauCaRoom } from "../games/cau-ca/server/room";
import { CoVuaRoom } from "../games/co-vua/server/room";
import { CoTuongRoom } from "../games/co-tuong/server/room";
import { CoVayRoom } from "../games/co-vay/server/room";
import { PokerRoom } from "../games/poker/server/room";
import { XiDachRoom } from "../games/xi-dach/server/room";
import { TienLenRoom } from "../games/tien-len/server/room";
import { Room } from "../games/bang/server/room";

export interface Env {
  ROOM: DurableObjectNamespace;
  WEREWOLF_ROOM: DurableObjectNamespace;
  CAU_CA_ROOM: DurableObjectNamespace;
  CO_VUA_ROOM: DurableObjectNamespace;
  CO_TUONG_ROOM: DurableObjectNamespace;
  CO_VAY_ROOM: DurableObjectNamespace;
  POKER_ROOM: DurableObjectNamespace;
  XI_DACH_ROOM: DurableObjectNamespace;
  TIEN_LEN_ROOM: DurableObjectNamespace;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    // D-02: Ma Sói có đường riêng, nhánh /room/<mã> của Bang! giữ nguyên.
    const werewolf = url.pathname.match(/^\/werewolf\/room\/([^/]+)\/?$/);
    if (werewolf) return env.WEREWOLF_ROOM.get(env.WEREWOLF_ROOM.idFromName(werewolf[1])).fetch(request);
    const cauCa = url.pathname.match(/^\/cau-ca\/room\/([^/]+)\/?$/);
    if (cauCa) return env.CAU_CA_ROOM.get(env.CAU_CA_ROOM.idFromName(cauCa[1])).fetch(request);
    // 3 game cờ 2 người (docs/co-chung/02-THIET-KE.md mục 7).
    const board = url.pathname.match(/^\/(co-vua|co-tuong|co-vay)\/room\/([^/]+)\/?$/);
    if (board) {
      const ns = { "co-vua": env.CO_VUA_ROOM, "co-tuong": env.CO_TUONG_ROOM, "co-vay": env.CO_VAY_ROOM }[board[1]]!;
      return ns.get(ns.idFromName(board[2])).fetch(request);
    }
    const poker = url.pathname.match(/^\/poker\/room\/([^/]+)\/?$/);
    if (poker) return env.POKER_ROOM.get(env.POKER_ROOM.idFromName(poker[1])).fetch(request);
    const xiDach = url.pathname.match(/^\/xi-dach\/room\/([^/]+)\/?$/);
    if (xiDach) return env.XI_DACH_ROOM.get(env.XI_DACH_ROOM.idFromName(xiDach[1])).fetch(request);
    const tienLen = url.pathname.match(/^\/tien-len\/room\/([^/]+)\/?$/);
    if (tienLen) return env.TIEN_LEN_ROOM.get(env.TIEN_LEN_ROOM.idFromName(tienLen[1])).fetch(request);

    const match = url.pathname.match(/^\/room\/([^/]+)\/?$/);

    if (!match) {
      return new Response("Thiếu mã phòng trong đường dẫn — dùng /room/<mã phòng>", { status: 404 });
    }

    const roomCode = match[1];
    const id = env.ROOM.idFromName(roomCode);
    const stub = env.ROOM.get(id);
    return stub.fetch(request);
  },
};

export { Room, WerewolfRoom, CauCaRoom, CoVuaRoom, CoTuongRoom, CoVayRoom, PokerRoom, XiDachRoom, TienLenRoom };
