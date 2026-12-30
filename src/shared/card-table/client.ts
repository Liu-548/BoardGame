// Khung client chung cho Poker, Xì dách, Tiến lên: nhập tên/mã phòng, phòng chờ, nối mạng, vào lại sau F5.
// Mỗi game chỉ khai báo `TableGame` và tự vẽ bàn chơi của mình. Cùng khuôn với Câu cá.
import "./style.css";
import { getOrCreateToken } from "../room/identity";
import { RoomClient } from "../room/net";
import type { ServerMessage } from "../room/protocol";
import { add, button, el, sureButton, toast } from "./dom";
import { isCardGame } from "./games";
import type { CardGameId, NextGame } from "./games";
import { createHostMenu } from "./host-menu";

type Lobby = Extract<ServerMessage, { type: "lobby" }>;

export interface TableContext {
  isOwner: boolean;
  /** Gửi hành động; khung tự điền playerId của mình. */
  send(action: { type: string; [key: string]: unknown }): void;
  /** Vẽ lại màn hình (sau khi đổi lựa chọn chỉ có ở máy mình). */
  redraw(): void;
}

export interface TableGame<V> {
  id: CardGameId; // cũng là đường dẫn server: /<id>/room/<mã>
  title: string;
  intro: string;
  rules: string[];
  /** Tuỳ chọn ở phòng chờ. `set` = null khi không phải chủ phòng (chỉ xem). */
  renderConfig?(config: unknown, set: ((config: unknown) => void) | null): HTMLElement;
  isOver(view: V): boolean;
  /** Hạn giờ của việc đang chờ (giờ server), null = không đếm. */
  endsAt(view: V): number | null;
  renderTable(view: V, ctx: TableContext): HTMLElement;
}

type Session = NextGame["session"];

const NAME_KEY = "card-table:name";
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const sessionKey = (id: string) => `${id}:session`;

// Trình duyệt có thể chặn storage (chế độ riêng tư): khi đó chỉ mất phần ghi nhớ, game vẫn chạy.
function store(action: () => void): void {
  try {
    action();
  } catch {
    // bỏ qua
  }
}
function read(action: () => string | null): string {
  try {
    return action() ?? "";
  } catch {
    return "";
  }
}

function makeCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(5));
  return Array.from(bytes, (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
}

/** Gọi lúc mở trang: tab này đang ở trong phòng thì vào lại, trả true. */
export function resumeTableGame<V>(game: TableGame<V>, root: HTMLElement, onExit: (next?: NextGame) => void): boolean {
  const raw = read(() => sessionStorage.getItem(sessionKey(game.id)));
  if (!raw) return false;
  mountTableGame(game, root, onExit, JSON.parse(raw) as Session);
  return true;
}

export function mountTableGame<V>(game: TableGame<V>, root: HTMLElement, onExit: (next?: NextGame) => void, resume?: Session): void {
  let conn: RoomClient | null = null;
  let myId = "";
  let roomCode = "";
  let lobby: Lobby | null = null;
  let view: V | null = null;
  let dismissedEnded = false; // đã bấm "Về phòng chờ" sau khi hết trận
  let draft: Session = { name: read(() => localStorage.getItem(NAME_KEY)), code: "" };

  // Tạo 1 lần rồi gắn lại mỗi lần vẽ, để phần đang mở không tự đóng khi bàn đổi trạng thái.
  const menu = createHostMenu(game.id, (message) => conn?.send(message));
  const leaveButton = sureButton("Rời phòng", () => leave());
  const rules = add(el("details", "ct-rules"), el("summary", "", "Luật chơi tóm tắt"), add(el("ul"), ...game.rules.map((rule) => el("li", "", rule))));

  // Đồng hồ: chỉ sửa chữ, không vẽ lại cả màn.
  const clock = setInterval(updateClock, 250);
  function updateClock(): void {
    const span = root.querySelector(".ct-clock");
    if (!span || !conn) return;
    const endsAt = view === null ? null : game.endsAt(view);
    const seconds = endsAt === null ? null : Math.max(0, Math.ceil((endsAt - conn.serverTime()) / 1000));
    span.textContent = seconds === null ? "" : `⏱ ${seconds}s`;
    span.classList.toggle("ct-clock--urgent", seconds !== null && seconds <= 5);
  }

  function disconnect(): void {
    conn?.close();
    conn = null;
    myId = "";
    lobby = null;
    view = null;
    store(() => sessionStorage.removeItem(sessionKey(game.id)));
  }

  function leave(next?: NextGame): void {
    disconnect();
    clearInterval(clock);
    root.replaceChildren();
    onExit(next);
  }

  function join(session: Session): void {
    draft = { name: session.name.trim(), code: session.code.trim().toUpperCase() };
    if (!draft.code) return showForm("Hãy nhập hoặc tạo mã phòng");
    store(() => sessionStorage.setItem(sessionKey(game.id), JSON.stringify(draft)));
    store(() => localStorage.setItem(NAME_KEY, draft.name));
    roomCode = draft.code;
    const host = new URLSearchParams(location.search).get("server") ?? location.host;
    const protocol = location.protocol === "https:" ? "wss" : "ws";
    const url = `${protocol}://${host}/${game.id}/room/${encodeURIComponent(roomCode)}`;
    conn = new RoomClient(url, draft.name, getOrCreateToken(roomCode, draft.name), { onMessage });
  }

  function onMessage(m: ServerMessage): void {
    switch (m.type) {
      case "joined":
        myId = m.playerId;
        return;
      case "join_rejected":
        disconnect();
        return showForm(m.reason);
      case "error":
        return toast(m.message);
      case "switch_game":
        if (isCardGame(m.game)) leave({ game: m.game, session: draft });
        return;
      case "lobby":
        lobby = m;
        // Trận bị huỷ → về phòng chờ. Trận đã hết thì giữ bảng kết quả tới khi tự bấm "Về phòng chờ".
        if (!m.inGame && view !== null && !game.isOver(view)) view = null;
        return refresh();
      case "state": {
        const next = m.view as V;
        if (game.isOver(next) && dismissedEnded) return;
        dismissedEnded = false;
        view = next;
        return refresh();
      }
    }
  }

  function showForm(error: string | null): void {
    const form = el("form", "ct-screen");
    const name = el("input");
    name.type = "text";
    name.maxLength = 20;
    name.value = draft.name;
    const code = el("input");
    code.type = "text";
    code.value = draft.code;
    code.autocapitalize = "characters";
    const submit = el("button", "ct-btn ct-btn--primary", "Vào phòng");
    submit.type = "submit";
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      join({ name: name.value, code: code.value });
    });
    add(
      form,
      el("h1", "ct-title", game.title),
      el("p", "ct-muted", game.intro),
      add(el("label", "ct-label", "Tên của bạn"), name),
      add(el("label", "ct-label", "Mã phòng"), code),
      error ? el("p", "ct-error", error) : null,
      add(
        el("div", "ct-row"),
        submit,
        button("Tạo mã mới", () => (code.value = makeCode())),
        button("Về Sảnh", () => leave(), "ct-btn--ghost"),
      ),
      rules,
    );
    root.replaceChildren(form);
  }

  function renderLobby(l: Lobby): HTMLElement {
    const isOwner = myId === l.ownerId;
    const list = el("ul", "ct-list");
    for (const p of l.players) {
      const tags = [
        p.playerId === myId && "bạn",
        p.playerId === l.ownerId && "chủ phòng",
        !p.connected && "mất kết nối",
        p.waiting && "chờ trận sau",
      ].filter(Boolean);
      list.appendChild(el("li", p.connected ? "" : "ct-muted", p.name + (tags.length ? ` (${tags.join(", ")})` : "")));
    }
    const start = button("Bắt đầu", () => conn?.send({ type: "start_game" }), "ct-btn--primary");
    start.disabled = l.configError !== null;
    let status = "";
    if (l.inGame) status = "Trận đang chơi, bạn sẽ vào từ trận sau.";
    else if (l.configError) status = l.configError;
    else if (!isOwner) status = "Chờ chủ phòng bắt đầu…";
    const setConfig = isOwner && !l.inGame ? (config: unknown) => conn?.send({ type: "set_config", config }) : null;
    return add(
      el("div", "ct-screen"),
      el("h1", "ct-title", `${game.title}: phòng chờ`),
      add(el("p", "", "Mã phòng: "), el("strong", "ct-code", roomCode)),
      list,
      game.renderConfig?.(l.config, setConfig) ?? null,
      status ? el("p", "ct-muted", status) : null,
      menu.panel,
      add(el("div", "ct-row"), isOwner && !l.inGame ? start : null, leaveButton),
      rules,
    );
  }

  function refresh(): void {
    if (!myId || !lobby) return;
    const atTable = view !== null && !game.isOver(view);
    menu.update(myId === lobby.ownerId, atTable, atTable || lobby.inGame, lobby.players.filter((p) => p.connected).length);
    if (view === null) return root.replaceChildren(renderLobby(lobby));
    const isOwner = myId === lobby.ownerId;
    const over = game.isOver(view);
    const table = game.renderTable(view, {
      isOwner,
      send: (action) => conn?.send({ type: "action", action: { ...action, playerId: myId } }),
      redraw: refresh,
    });
    const toLobby = button("Về phòng chờ", () => {
      dismissedEnded = true;
      view = null;
      refresh();
    });
    root.replaceChildren(
      add(
        el("div", "ct-screen"),
        add(el("div", "ct-row ct-top"), el("span", "ct-muted", `Phòng ${roomCode}`), el("span", "ct-clock"), menu.toggle, leaveButton),
        menu.panel,
        table,
        over
          ? add(
              el("div", "ct-row"),
              isOwner ? button("Trận mới", () => conn?.send({ type: "start_game" }), "ct-btn--primary") : null,
              toLobby,
            )
          : null,
        rules,
      ),
    );
    updateClock();
  }

  if (resume) join(resume);
  else showForm(null);
}
