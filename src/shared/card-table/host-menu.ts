// Menu của chủ phòng, dùng chung cho cả 3 game bài tây. Tạo 1 lần rồi gắn lại sau mỗi lần vẽ,
// để menu đang mở (hay nút đang chờ bấm lần 2) không bị đóng khi người khác vừa đi một nước.
import "./style.css";
import type { ClientMessage } from "../room/protocol";
import { add, button, el, sureButton } from "./dom";
import { CARD_GAMES } from "./games";
import type { CardGameId } from "./games";

export interface HostMenu {
  toggle: HTMLButtonElement;
  panel: HTMLElement;
  /** Gọi trước mỗi lần vẽ. `atTable` = đang vẽ bàn chơi: bấm ☰ mới mở. Phòng chờ và bảng kết quả thì luôn mở. */
  update(isOwner: boolean, atTable: boolean, inGame: boolean): void;
}

export function createHostMenu(current: CardGameId, send: (message: ClientMessage) => void): HostMenu {
  let open = false;
  let collapsible = false;
  let playing = false;
  const cancel = sureButton("Huỷ trận, về phòng chờ", () => send({ type: "return_to_lobby" }));
  const games = CARD_GAMES.filter((g) => g.id !== current).map((g) =>
    sureButton(g.title, () => send({ type: "switch_game", game: g.id }), () => playing),
  );
  const panel = add(el("div", "ct-host"), el("strong", "", "Đổi cả phòng sang"), add(el("div", "ct-row"), ...games), cancel);
  const toggle = button("☰", () => {
    open = !open;
    show();
  });
  toggle.setAttribute("aria-label", "Menu chủ phòng");
  function show(): void {
    panel.hidden = collapsible && !open;
    toggle.setAttribute("aria-expanded", String(open));
  }
  return {
    toggle,
    panel,
    update(isOwner, atTable, inGame) {
      if (!atTable) open = false;
      collapsible = atTable;
      playing = inGame;
      cancel.hidden = !inGame;
      toggle.hidden = !isOwner || !atTable;
      show();
      if (!isOwner) panel.hidden = true;
    },
  };
}
