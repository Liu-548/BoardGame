// Khung client chung cho 3 game cờ 2 người (docs/co-chung/02-THIET-KE.md mục 8):
// form → phòng chờ → bàn chơi, đồng hồ 2 bên, nút xin thua / mời hoà / xin đi lại, kết quả.
// Mỗi game chỉ cung cấp `DuelUi`: vẽ bàn cờ + chữ riêng của game. Khuôn nối mạng giống Câu cá.
import "./style.css";
import { getOrCreateToken } from "../../room/identity";
import { RoomClient } from "../../room/net";
import type { ServerMessage } from "../../room/protocol";
import { inviteUrl, makeCopyButton } from "../../invite";
import type { InviteGame } from "../../invite";
import { remainingMs } from "../reduce";
import { TIME_CONTROLS } from "../types";
import type { DuelConfig, DuelView, TimeControlId } from "../types";

type Lobby = Extract<ServerMessage, { type: "lobby" }>;

export interface BoardApi<M, X> {
  move(m: M): void;
  command(c: X): void;
}

export interface DuelUi<V extends DuelView, M, X = never> {
  id: InviteGame;
  title: string;
  tagline: string; // 1 dòng giới thiệu ở form
  rules: string[]; // luật tóm tắt (đầy đủ: docs/<game>/01-LUAT.md)
  colorName: Record<string, string>; // "w" → "Trắng"
  reasons: Record<string, string>; // mã lý do hết ván riêng game → chữ
  renderBoard(host: HTMLElement, view: V, api: BoardApi<M, X>): void;
  moveLog(view: V): string[];
  notice?(view: V): string | null; // cảnh báo thêm dưới dòng trạng thái (bị chiếu, chiếu dai, tính điểm…)
  extraActions?(view: V, api: BoardApi<M, X>): HTMLButtonElement[]; // cờ vây: Bỏ lượt, Đồng ý kết quả…
  configControls?(game: unknown, editable: boolean, onChange: (game: unknown) => void): HTMLElement | null;
}

const COMMON_REASONS: Record<string, string> = {
  resign: "đối thủ xin thua",
  agreement: "hai bên đồng ý hoà",
  timeout: "hết giờ",
  "timeout-draw": "hết giờ nhưng đối thủ không đủ quân để thắng",
};
const TIME_LABEL: Record<TimeControlId, string> = {
  none: "Không giới hạn",
  "5+3": "5 phút + 3 giây/nước",
  "10+5": "10 phút + 5 giây/nước",
  "15+10": "15 phút + 10 giây/nước",
  "30+20": "30 phút + 20 giây/nước",
};
const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
// Không dùng .append(): kiểu Cloudflare Workers đè kiểu DOM (giống Câu cá, Ma Sói).
export function add(parent: HTMLElement, ...children: Node[]): void {
  for (const c of children) parent.appendChild(c);
}
export function button(text: string, onClick: () => void, className = "duel-btn"): HTMLButtonElement {
  const b = el("button", className, text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}
// Số điểm kiểu Việt: 3.5 → "3,5".
export const viNumber = (n: number) => String(n).replace(".", ",");

// Nút cần bấm 2 lần (xin thua, rời phòng giữa ván): lần 1 đổi chữ, 3 giây không bấm thì trở lại.
// Mốc lưu ngoài nút vì màn vẽ lại mỗi khi có message (nút cũ bị thay).
const armedUntil: Record<string, number> = {};
function confirmButton(key: string, text: string, confirmText: string, onConfirm: () => void, className: string): HTMLButtonElement {
  const armed = () => Date.now() < (armedUntil[key] ?? 0);
  const paint = () => {
    b.textContent = armed() ? confirmText : text;
    b.classList.toggle("duel-btn--danger", armed());
  };
  const b = button(text, () => {
    if (armed()) {
      armedUntil[key] = 0;
      return onConfirm();
    }
    armedUntil[key] = Date.now() + 3000;
    paint();
    setTimeout(paint, 3050);
  }, className);
  paint();
  if (armed()) setTimeout(paint, armedUntil[key] - Date.now() + 50);
  return b;
}

function rulesBox(ui: DuelUi<never, unknown, unknown>): HTMLDetailsElement {
  const box = el("details", "duel-rules");
  box.appendChild(el("summary", "", "📖 Luật chơi"));
  const list = el("ul");
  for (const line of ui.rules) list.appendChild(el("li", "", line));
  box.appendChild(list);
  return box;
}

function formatClock(ms: number): string {
  const t = Math.max(0, ms);
  if (t < 10_000) return (t / 1000).toFixed(1).replace(".", ",");
  const s = Math.ceil(t / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

function storage(kind: "local" | "session") {
  try {
    return kind === "local" ? localStorage : sessionStorage;
  } catch {
    return null;
  }
}

export function duelClient<V extends DuelView, M, X = never>(ui: DuelUi<V, M, X>) {
  const nameKey = `${ui.id}:name`;
  const sessionKey = `${ui.id}:session`; // sessionStorage: F5 trong cùng tab vào lại đúng phòng

  function resume(root: HTMLElement, onExit: () => void): boolean {
    let saved: { name?: unknown; code?: unknown } | null = null;
    try {
      saved = JSON.parse(storage("session")?.getItem(sessionKey) ?? "null");
    } catch {
      saved = null;
    }
    if (!saved || typeof saved.name !== "string" || typeof saved.code !== "string") return false;
    mount(root, onExit, { name: saved.name, code: saved.code });
    return true;
  }

  function mount(root: HTMLElement, onExit: () => void, resumeFrom?: { name: string; code: string }, inviteCode?: string): void {
    let conn: RoomClient | null = null;
    let roomCode = "";
    let myId: string | null = null;
    let lobby: Lobby | null = null;
    let view: V | null = null;
    let dismissedEnded = false; // đã bấm "Về phòng chờ" sau khi hết ván
    let draft = { name: storage("local")?.getItem(nameKey) ?? "", code: inviteCode ?? "" };

    // K-44: đồng hồ chỉ sửa chữ, không vẽ lại cả màn.
    const ticker = setInterval(() => {
      if (!conn || !view?.clock) return;
      for (const span of root.querySelectorAll<HTMLElement>(".duel-clock[data-color]")) {
        const color = span.dataset.color!;
        const ms = remainingMs(view.clock, view.turn, color, conn.serverTime());
        span.textContent = formatClock(ms);
        span.classList.toggle("duel-clock--low", ms < 20_000);
      }
    }, 250);

    function leave(): void {
      conn?.close();
      conn = null;
      clearInterval(ticker);
      storage("session")?.removeItem(sessionKey);
      root.replaceChildren();
      onExit();
    }

    const actionBase = () => ({ playerId: myId! });
    const sendAction = (action: Record<string, unknown>) => conn?.send({ type: "action", action: { ...action, ...actionBase() } });
    const api: BoardApi<M, X> = {
      move: (move) => sendAction({ type: "MOVE", move }),
      command: (cmd) => sendAction({ type: "COMMAND", cmd }),
    };

    function showForm(error: string | null): void {
      storage("session")?.removeItem(sessionKey);
      conn?.close();
      conn = null;
      myId = null;
      lobby = null;
      view = null;
      const wrap = el("div", "duel-screen");
      add(wrap, el("h1", "duel-title", ui.title), el("p", "duel-muted", ui.tagline));
      const name = el("input");
      name.type = "text";
      name.placeholder = "Tên của bạn (tối đa 20 ký tự)";
      name.maxLength = 20;
      name.value = draft.name;
      const code = el("input");
      code.type = "text";
      code.placeholder = "Mã phòng";
      code.value = draft.code;
      code.autocapitalize = "characters";
      for (const input of [name, code]) input.addEventListener("keydown", (e) => e.key === "Enter" && join(name.value, code.value));
      const nameLabel = el("label", "duel-label", "Tên của bạn");
      nameLabel.appendChild(name);
      const codeLabel = el("label", "duel-label", "Mã phòng");
      const codeRow = el("div", "duel-row");
      add(codeRow, code, button("Tạo mã mới", () => (code.value = makeCode()), "duel-btn duel-btn--ghost"));
      codeLabel.appendChild(codeRow);
      add(wrap, nameLabel, codeLabel);
      if (error) wrap.appendChild(el("p", "duel-error", error));
      const row = el("div", "duel-row");
      add(row, button("Vào phòng", () => join(name.value, code.value), "duel-btn duel-btn--primary"), button("Về Sảnh", leave, "duel-btn duel-btn--ghost"));
      add(wrap, row, rulesBox(ui as never));
      root.replaceChildren(wrap);
    }

    function makeCode(): string {
      return Array.from(crypto.getRandomValues(new Uint8Array(5)), (b) => CODE_CHARS[b % CODE_CHARS.length]).join("");
    }

    function join(name: string, code: string): void {
      const cleanCode = code.trim().toUpperCase();
      draft = { name, code: cleanCode };
      if (!name.trim()) return showForm("Hãy nhập tên của bạn");
      if (!cleanCode) return showForm("Hãy nhập hoặc tạo mã phòng");
      storage("session")?.setItem(sessionKey, JSON.stringify({ name, code: cleanCode }));
      storage("local")?.setItem(nameKey, name.trim());
      roomCode = cleanCode;
      const host = new URLSearchParams(location.search).get("server") ?? location.host;
      const url = `${location.protocol === "https:" ? "wss" : "ws"}://${host}/${ui.id}/room/${encodeURIComponent(cleanCode)}`;
      conn = new RoomClient(url, name, getOrCreateToken(cleanCode, name), { onMessage });
    }

    function onMessage(m: ServerMessage): void {
      switch (m.type) {
        case "joined":
          myId = m.playerId;
          return;
        case "join_rejected":
          return showForm(m.reason);
        case "error":
          return toast(m.message);
        case "lobby":
          lobby = m;
          if (!m.inGame && !view?.result) view = null; // ván bị huỷ → về phòng chờ
          return refresh();
        case "state": {
          const next = m.view as V;
          if (next.result && dismissedEnded) return;
          dismissedEnded = false;
          view = next;
          return refresh();
        }
      }
    }

    function toast(message: string): void {
      const note = el("div", "duel-toast", message);
      document.body.appendChild(note);
      setTimeout(() => note.remove(), 2500);
    }

    function refresh(): void {
      if (!myId || !lobby) return;
      if (!view || (!lobby.inGame && !view.result)) return renderLobby(lobby);
      renderGame(view, lobby);
    }

    function renderLobby(l: Lobby): void {
      const wrap = el("div", "duel-screen");
      wrap.appendChild(el("h1", "duel-title", `${ui.title} — phòng chờ`));
      const codeRow = el("div", "duel-row");
      const codeText = el("span", "", "Mã phòng: ");
      codeText.appendChild(el("strong", "duel-code", roomCode));
      const copyCode = button("Chép mã", () => undefined, "duel-btn duel-btn--ghost");
      makeCopyButton(copyCode, () => roomCode);
      const copyLink = button("Chép link mời", () => undefined, "duel-btn duel-btn--ghost");
      makeCopyButton(copyLink, () => inviteUrl(ui.id, roomCode));
      add(codeRow, codeText, copyCode, copyLink);
      wrap.appendChild(codeRow);

      const list = el("ul", "duel-list");
      for (const p of l.players) {
        const tags = [p.playerId === myId ? "bạn" : "", p.playerId === l.ownerId ? "chủ phòng" : "", p.connected ? "" : "mất kết nối"];
        list.appendChild(el("li", p.connected ? "" : "duel-muted", [p.name, ...tags.filter(Boolean).map((t) => `(${t})`)].join(" ")));
      }
      wrap.appendChild(list);

      // Tuỳ chọn ván: chủ phòng sửa, người khác chỉ xem (cấu hình công khai, giống Ma Sói R-01d).
      const config = l.config as DuelConfig<unknown>;
      const owner = myId === l.ownerId && !l.inGame;
      const setConfig = (next: DuelConfig<unknown>) => conn?.send({ type: "set_config", config: next });
      const timeLabel = el("label", "duel-label", "Đồng hồ");
      const time = el("select");
      for (const id of Object.keys(TIME_CONTROLS) as TimeControlId[]) {
        const opt = el("option", "", TIME_LABEL[id]);
        opt.value = id;
        opt.selected = id === config.time;
        time.appendChild(opt);
      }
      time.disabled = !owner;
      time.addEventListener("change", () => setConfig({ ...config, time: time.value as TimeControlId }));
      timeLabel.appendChild(time);
      wrap.appendChild(timeLabel);
      const extra = ui.configControls?.(config.game, owner, (game) => setConfig({ ...config, game }));
      if (extra) wrap.appendChild(extra);

      const playing = l.players.filter((p) => p.connected).length;
      if (l.inGame) wrap.appendChild(el("p", "duel-muted", "Ván đang chơi — bạn sẽ vào từ ván sau."));
      else if (playing < 2) wrap.appendChild(el("p", "duel-muted", "Chờ thêm 1 người nữa. Gửi mã hoặc link mời cho bạn bè."));
      const row = el("div", "duel-row");
      if (owner) {
        const start = button("Bắt đầu", () => conn?.send({ type: "start_game" }), "duel-btn duel-btn--primary");
        start.disabled = l.configError !== null;
        row.appendChild(start);
      } else if (!l.inGame) wrap.appendChild(el("p", "duel-muted", "Chờ chủ phòng bắt đầu… (màu quân chia ngẫu nhiên)"));
      row.appendChild(button("Rời phòng", leave, "duel-btn duel-btn--ghost"));
      add(wrap, row, rulesBox(ui as never));
      root.replaceChildren(wrap);
    }

    function playerBar(v: V, color: string): HTMLElement {
      const p = v.players.find((x) => x.color === color);
      const bar = el("div", `duel-player ${v.turn === color ? "duel-player--turn" : ""}`);
      const label = el("span", "duel-player__name", `${p?.name ?? "?"}${color === v.me ? " (bạn)" : ""}`);
      add(bar, el("span", `duel-swatch duel-swatch--${color}`), label, el("span", "duel-muted", ui.colorName[color]));
      if (v.clock) {
        const clock = el("span", `duel-clock ${v.turn === color ? "duel-clock--running" : ""}`);
        clock.dataset.color = color;
        clock.textContent = formatClock(remainingMs(v.clock, v.turn, color, conn?.serverTime() ?? Date.now()));
        bar.appendChild(clock);
      }
      return bar;
    }

    function resultText(v: V): string {
      const r = v.result!;
      const reason = ui.reasons[r.reason] ?? COMMON_REASONS[r.reason] ?? r.reason;
      if (r.winner === null) return `🤝 Hoà — ${reason}.`;
      const name = v.players.find((p) => p.color === r.winner)?.name ?? "?";
      const margin = r.margin !== undefined ? ` (hơn ${viNumber(r.margin)} điểm)` : "";
      // "đối thủ xin thua" đọc từ phía người thắng.
      return `🏆 ${name} (${ui.colorName[r.winner]}) thắng — ${reason}${margin}.`;
    }

    function renderGame(v: V, l: Lobby): void {
      const wrap = el("div", "duel-screen duel-game");
      const me = v.me;
      const bottom = me ?? v.players[0].color; // K-82: bên mình luôn ở dưới
      const top = v.players.find((p) => p.color !== bottom)!.color;

      const head = el("div", "duel-row duel-top");
      head.appendChild(el("span", "duel-muted", `${ui.title} · phòng ${roomCode}`));
      head.appendChild(
        v.result ? button("Rời phòng", leave, "duel-btn duel-btn--ghost duel-btn--small") : confirmButton("leave", "Rời phòng", "Bấm lần nữa để rời", leave, "duel-btn duel-btn--ghost duel-btn--small"),
      );
      wrap.appendChild(head);

      let status: string;
      if (v.result) status = resultText(v);
      else if (v.turn === null) status = "Hai bên cùng thao tác";
      else if (v.turn === me) status = "Lượt của bạn";
      else status = `Lượt của ${v.players.find((p) => p.color === v.turn)?.name ?? "đối thủ"}`;
      wrap.appendChild(el("p", `duel-status ${v.turn === me && !v.result ? "duel-status--me" : ""} ${v.result ? "duel-status--end" : ""}`, status));
      const notice = ui.notice?.(v);
      if (notice) wrap.appendChild(el("p", "duel-notice", notice));

      const board = el("div", "duel-board-host");
      ui.renderBoard(board, v, api);
      add(wrap, playerBar(v, top), board, playerBar(v, bottom));

      // K-85: lời mời hoà / xin đi lại — người được hỏi có 2 nút, người hỏi thấy đang chờ.
      if (me && !v.result) {
        const ask = (by: string | null, what: string, answer: "ANSWER_DRAW" | "ANSWER_TAKEBACK") => {
          if (by === null) return;
          const box = el("div", "duel-ask");
          if (by === me) box.textContent = `Đã ${what}, đang chờ đối thủ trả lời…`;
          else {
            box.appendChild(el("span", "", `Đối thủ ${what}.`));
            add(box, button("Đồng ý", () => sendAction({ type: answer, accept: true }), "duel-btn duel-btn--primary"), button("Không", () => sendAction({ type: answer, accept: false })));
          }
          wrap.appendChild(box);
        };
        ask(v.drawOfferBy, "mời hoà", "ANSWER_DRAW");
        ask(v.takebackBy, "xin đi lại", "ANSWER_TAKEBACK");

        const actions = el("div", "duel-row duel-actions");
        for (const b of ui.extraActions?.(v, api) ?? []) actions.appendChild(b);
        if (v.allowsDraw && v.drawOfferBy === null) actions.appendChild(button("Mời hoà", () => sendAction({ type: "OFFER_DRAW" })));
        if (v.canTakeback && v.takebackBy === null && v.moves.some((m) => m.color === me)) {
          actions.appendChild(button("Xin đi lại", () => sendAction({ type: "REQUEST_TAKEBACK" })));
        }
        actions.appendChild(confirmButton("resign", "Xin thua", "Bấm lần nữa để thua", () => sendAction({ type: "RESIGN" }), "duel-btn"));
        wrap.appendChild(actions);
      }
      if (v.result) {
        const row = el("div", "duel-row");
        if (myId === l.ownerId) row.appendChild(button("Ván mới", () => conn?.send({ type: "start_game" }), "duel-btn duel-btn--primary"));
        row.appendChild(
          button("Về phòng chờ", () => {
            dismissedEnded = true;
            view = null;
            refresh();
          }, "duel-btn duel-btn--ghost"),
        );
        wrap.appendChild(row);
      }

      const log = ui.moveLog(v);
      const details = el("details", "duel-log");
      details.open = true;
      details.appendChild(el("summary", "", `Biên bản (${log.length} nước)`));
      const ol = el("ol");
      // 2 nước mỗi dòng: bên đi trước | bên kia.
      for (let i = 0; i < log.length; i += 2) ol.appendChild(el("li", "", log.slice(i, i + 2).join("   ")));
      details.appendChild(ol);
      add(wrap, details, rulesBox(ui as never));
      root.replaceChildren(wrap);
      ol.scrollTop = ol.scrollHeight; // cuộn trong khung biên bản, không kéo cả trang

    }

    if (resumeFrom) join(resumeFrom.name, resumeFrom.code);
    else showForm(null);
  }

  return { mount, resume };
}
