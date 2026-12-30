// Vẽ DOM cho Câu cá: màn nhập tên/mã, phòng chờ, bàn chơi. Không nối mạng — main.ts lo.
import { roundTable } from "../../../shared/card-table/round-table";
import type { ServerMessage } from "../../../shared/room/protocol";
import type { Card } from "../core/types";
import type { CauCaView } from "../core/view";
import { canCapture, canDiscard, captureTargets, cardPoints, isRed, sameCard } from "../core/rules";
import { DEAL, MAX_PLAYERS, MIN_PLAYERS } from "../core/types";
import { inviteUrl, makeCopyButton } from "../../../shared/invite";

type Lobby = Extract<ServerMessage, { type: "lobby" }>;

function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}
// Không dùng .append(): kiểu Cloudflare Workers đè kiểu DOM của nó (giống Ma Sói).
function add(parent: HTMLElement, ...children: Node[]): void {
  for (const c of children) parent.appendChild(c);
}
function button(text: string, onClick: () => void, className = "cc-btn"): HTMLButtonElement {
  const b = el("button", className, text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}

const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = { h: "♥", d: "♦", s: "♠", c: "♣" };
// ︎: ép vẽ chất bài dạng chữ, không thành emoji màu trên điện thoại.
export const cardText = (c: Card) => `${RANKS[c.rank]}${SUITS[c.suit]}︎`;
const cardsText = (cards: Card[]) => cards.map(cardText).join(" ");

// Tóm tắt luật nhà (đặc tả đầy đủ: claude/cau-ca-luat-nha.md, Project Board_Game) —
// xổ ra/thu lại được, hiện ở phòng chờ và cuối màn chơi để người mới tự tra.
function rulesBox(): HTMLDetailsElement {
  const box = el("details", "cc-rules");
  box.appendChild(el("summary", "", "📖 Luật chơi"));
  const list = el("ul");
  const lines = [
    `Mục tiêu: gom bài đỏ để điểm cao hơn mốc (3 người: ${DEAL[3].base}, 4 người: ${DEAL[4].base}).`,
    "Câu: A–9 ăn lá cộng vừa đủ 10 (A-9, 2-8, 3-7, 4-6, 5-5). 10, J, Q, K chỉ ăn lá cùng hạng. Không xét chất. Mỗi lần ăn 1 lá.",
    "Mỗi lượt: dùng 1 lá trên tay câu 1 lá trên bàn, HOẶC hạ 1 lá không câu được gì. Sau đó máy lật 1 lá nọc — ăn được thì bắt buộc ăn (vừa hạ lá nào mà lá lật ăn được nó thì phải ăn đúng lá đó).",
    "Điểm: lá đỏ 2–8 tính theo số, 9/10/J/Q/K đỏ = 10, A đỏ = 20, A đen = 5 (chỉ khi chơi 4 người), lá đen khác = 0.",
    "Kinh bài: người đi cuối được xem trộm 1 lá. Nếu là A thì cả bàn cùng thấy và người đi cuối được thưởng (A đỏ +20, A đen +5).",
    "Hết ván: lá còn lại trên bàn về tay người đi cuối.",
  ];
  for (const line of lines) list.appendChild(el("li", "", line));
  box.appendChild(list);
  return box;
}

function cardButton(c: Card, extra: string, onClick: (() => void) | null): HTMLButtonElement {
  const b = el("button", `cc-card ${isRed(c) ? "cc-card--red" : ""} ${extra}`, cardText(c));
  b.type = "button";
  b.setAttribute("aria-label", cardText(c));
  if (onClick) b.addEventListener("click", onClick);
  else b.disabled = true;
  return b;
}

// ---------- Màn nhập tên + mã phòng ----------
export interface FormHandlers {
  onJoin(name: string, code: string): void;
  onBack(): void;
  makeCode(): string;
}

export function renderForm(root: HTMLElement, init: { name: string; code: string; error: string | null }, h: FormHandlers): void {
  const wrap = el("div", "cc-screen");
  wrap.appendChild(el("h1", "cc-title", "Câu cá 🎣"));
  wrap.appendChild(el("p", "cc-muted", "Bài Tây 3–4 người. Mỗi người mở trên máy của mình, cùng nhập 1 mã phòng."));
  const name = el("input");
  name.type = "text";
  name.placeholder = "Tên của bạn (tối đa 20 ký tự)";
  name.maxLength = 20;
  name.value = init.name;
  const code = el("input");
  code.type = "text";
  code.placeholder = "Mã phòng";
  code.value = init.code;
  code.autocapitalize = "characters";
  // Enter ở ô tên/mã = bấm "Vào phòng" (điện thoại: nút "Đi" trên bàn phím).
  for (const input of [name, code]) {
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") h.onJoin(name.value, code.value);
    });
  }
  const nameLabel = el("label", "cc-label", "Tên của bạn");
  nameLabel.appendChild(name);
  const codeLabel = el("label", "cc-label", "Mã phòng");
  const codeRow = el("div", "cc-row");
  add(codeRow, code, button("Tạo mã mới", () => (code.value = h.makeCode()), "cc-btn cc-btn--ghost"));
  codeLabel.appendChild(codeRow);
  add(wrap, nameLabel, codeLabel);
  if (init.error) wrap.appendChild(el("p", "cc-error", init.error));
  const row = el("div", "cc-row");
  add(row, button("Vào phòng", () => h.onJoin(name.value, code.value), "cc-btn cc-btn--primary"), button("Về Sảnh", h.onBack, "cc-btn cc-btn--ghost"));
  wrap.appendChild(row);
  wrap.appendChild(rulesBox());
  root.replaceChildren(wrap);
}

// ---------- Phòng chờ ----------
export interface LobbyHandlers {
  onStart(): void;
  onLeave(): void;
}

export function renderLobby(root: HTMLElement, lobby: Lobby, myId: string, roomCode: string, h: LobbyHandlers): void {
  const wrap = el("div", "cc-screen");
  wrap.appendChild(el("h1", "cc-title", "Câu cá — phòng chờ"));
  const codeRow = el("div", "cc-row cc-codebox");
  const codeText = el("span", "", "Mã phòng: ");
  codeText.appendChild(el("strong", "cc-code", roomCode));
  const copyCode = button("Chép mã", () => undefined, "cc-btn cc-btn--ghost");
  makeCopyButton(copyCode, () => roomCode);
  // Link mời: bạn bè bấm là tới thẳng form có sẵn mã phòng (shared/invite.ts).
  const copyLink = button("Chép link mời", () => undefined, "cc-btn cc-btn--ghost");
  makeCopyButton(copyLink, () => inviteUrl("cau-ca", roomCode));
  add(codeRow, codeText, copyCode, copyLink);
  wrap.appendChild(codeRow);
  const list = el("ul", "cc-list");
  for (const p of lobby.players) {
    const tags = [p.playerId === myId ? "bạn" : "", p.playerId === lobby.ownerId ? "chủ phòng" : "", p.connected ? "" : "mất kết nối", p.waiting ? "chờ ván sau" : ""];
    list.appendChild(el("li", p.connected ? "" : "cc-muted", [p.name, ...tags.filter(Boolean).map((t) => `(${t})`)].join(" ")));
  }
  wrap.appendChild(list);
  // Phòng mới mở chưa đủ người là chuyện bình thường — báo đang chờ (chữ xám),
  // không hiện như lỗi đỏ. Chỉ quá 4 người mới là lỗi thật.
  const playing = lobby.players.filter((p) => !p.waiting).length;
  if (lobby.inGame) wrap.appendChild(el("p", "cc-muted", "Ván đang chơi — bạn sẽ vào từ ván sau."));
  else if (playing < MIN_PLAYERS) wrap.appendChild(el("p", "cc-muted", `Cần ${MIN_PLAYERS}–${MAX_PLAYERS} người — đang có ${playing}, chờ thêm ${MIN_PLAYERS - playing} người nữa. Gửi mã hoặc link mời cho bạn bè.`));
  else if (lobby.configError) wrap.appendChild(el("p", "cc-error", lobby.configError));
  const row = el("div", "cc-row");
  if (myId === lobby.ownerId && !lobby.inGame) {
    const start = button("Bắt đầu", h.onStart, "cc-btn cc-btn--primary");
    start.disabled = lobby.configError !== null;
    row.appendChild(start);
  } else if (!lobby.inGame) {
    wrap.appendChild(el("p", "cc-muted", "Chờ chủ phòng bắt đầu…"));
  }
  row.appendChild(button("Rời phòng", h.onLeave, "cc-btn cc-btn--ghost"));
  wrap.appendChild(row);
  wrap.appendChild(rulesBox());
  root.replaceChildren(wrap);
}

// Nút "Rời phòng" giữa ván: bấm lần 1 đổi chữ thành "Bấm lần nữa để rời", 3 giây
// không bấm thì trở lại — tránh chạm nhầm là văng khỏi ván. Mốc hết hạn lưu NGOÀI
// hàm vì màn chơi vẽ lại từ đầu mỗi khi có người đi (nút cũ bị thay bằng nút mới).
const LEAVE_CONFIRM_MS = 3000;
let leaveArmedUntil = 0;
function leaveButton(onLeave: () => void, needConfirm: boolean): HTMLButtonElement {
  const armed = () => Date.now() < leaveArmedUntil;
  const paint = () => {
    b.textContent = armed() ? "Bấm lần nữa để rời" : "Rời phòng";
    b.classList.toggle("cc-btn--danger", armed());
  };
  const b = button("Rời phòng", () => {
    if (!needConfirm || armed()) {
      leaveArmedUntil = 0;
      return onLeave();
    }
    leaveArmedUntil = Date.now() + LEAVE_CONFIRM_MS;
    paint();
    setTimeout(paint, LEAVE_CONFIRM_MS + 50);
  }, "cc-btn cc-btn--ghost cc-btn--small");
  if (needConfirm) {
    paint();
    if (armed()) setTimeout(paint, leaveArmedUntil - Date.now() + 50);
  }
  return b;
}

// ---------- Bàn chơi ----------
export interface GameHandlers {
  onHand(card: Card): void;
  onTable(card: Card): void;
  onDiscard(): void;
  onNewGame(): void;
  onToLobby(): void;
  onLeave(): void;
}

function lastMoveText(v: CauCaView): string {
  const m = v.lastMove;
  if (!m) return "";
  const who = v.players.find((p) => p.id === m.playerId)?.name ?? "?";
  const played = m.playedTook.length ? `câu ${cardText(m.played)} ăn ${cardsText(m.playedTook)}` : `hạ ${cardText(m.played)}`;
  const flip = !m.flipped ? "" : m.flipTook.length ? ` · lật ${cardText(m.flipped)} ăn ${cardsText(m.flipTook)}` : ` · lật ${cardText(m.flipped)} (để lại bàn)`;
  return `${who}: ${played}${flip}`;
}

export function renderGame(root: HTMLElement, v: CauCaView, lobby: Lobby, roomCode: string, selected: Card | null, h: GameHandlers): void {
  const wrap = el("div", "cc-screen cc-game");
  const me = v.you;
  const myTurn = me !== null && v.currentSeat === me.seat && !v.over;
  const myPending = v.pending !== null && v.pending.playerId === me?.id;
  const current = v.players[v.currentSeat];

  const top = el("div", "cc-row cc-top");
  add(top, el("span", "", `Phòng ${roomCode}`), el("span", "cc-clock"));
  top.appendChild(leaveButton(h.onLeave, !v.over));
  wrap.appendChild(top);

  // Trạng thái lượt
  let status: string;
  if (v.over) status = "Hết ván!";
  else if (myPending) status = `Lá lật ${cardText(v.pending!.card)} ăn được nhiều lá — chọn 1 lá trên bàn.`;
  else if (v.pending) status = `${current.name} đang chọn lá cho lá lật ${cardText(v.pending.card)}…`;
  else if (myTurn && selected) {
    // Lá câu được thì KHÔNG được hạ (§1.3) — nói rõ ngay, đừng để người chơi bấm
    // nút "Hạ" bị mờ mà không hiểu vì sao (title chỉ hiện khi rê chuột, điện thoại không thấy).
    status = canDiscard(selected, v.table)
      ? `Đã chọn ${cardText(selected)} — lá này không câu được gì, bấm "Hạ lá đã chọn".`
      : `Đã chọn ${cardText(selected)} — bấm lá sáng trên bàn để câu (lá câu được thì không được hạ).`;
  } else if (myTurn) status = "Lượt của bạn — chọn 1 lá trên tay (lá viền xanh là lá câu được).";
  else status = `Lượt của ${current.name}`;
  wrap.appendChild(el("p", `cc-status ${myTurn || myPending ? "cc-status--me" : ""}`, status));
  const last = lastMoveText(v);
  if (last) wrap.appendChild(el("p", "cc-muted cc-last", last));

  // Bàn tròn: người chơi ngồi quanh, bài trên bàn ở giữa.
  const seats = v.players.map((p) => {
    const pts = p.captured.reduce((t, c) => t + cardPoints(c, v.playerCount), 0) + p.bonus;
    const tags = [p.seat === v.firstSeat ? "đi đầu" : "", p.seat === v.lastSeat ? "đi cuối" : ""].filter(Boolean).join(", ");
    const box = el("div", `ct-seat ${p.seat === v.currentSeat && !v.over ? "ct-seat--turn" : ""}`);
    add(box,
      el("strong", "", p.id === me?.id ? "Bạn" : p.name),
      el("span", "", `${pts} điểm${p.bonus ? ` (kinh +${p.bonus})` : ""}`),
      el("span", "", `tay ${p.handCount} · ăn ${p.captured.length}`),
    );
    if (tags) box.appendChild(el("span", "ct-muted", tags));
    return box;
  });
  const info = el("div");
  add(info, el("strong", "", "Trên bàn"), el("span", "", `Nọc: ${v.stockCount}`));
  const table = el("div", "cc-cards cc-table");
  const pendingTargets = myPending ? captureTargets(v.pending!.card, v.table) : [];
  for (const c of v.table) {
    const lit = myPending ? pendingTargets.some((t) => sameCard(t, c)) : myTurn && !v.pending && selected !== null && canCapture(selected, c);
    table.appendChild(cardButton(c, lit ? "cc-card--lit" : "", lit ? () => h.onTable(c) : null));
  }
  if (v.table.length === 0) table.appendChild(el("span", "ct-muted", "(trống)"));
  const board = el("div");
  board.appendChild(table);
  wrap.appendChild(roundTable(seats, me?.seat ?? 0, info, board));

  // Lá kinh
  if (v.peek) {
    const lastName = v.players[v.lastSeat].name;
    const text = v.peek.rank === 1 ? `Lá kinh là ${cardText(v.peek)} — ${lastName} được thưởng.` : `Bạn kinh được lá ${cardText(v.peek)} (chỉ mình bạn thấy).`;
    wrap.appendChild(el("p", "cc-peek", text));
  }

  // Bài tay
  if (me && !v.over) {
    wrap.appendChild(el("h2", "cc-h2", "Bài của bạn"));
    const hand = el("div", "cc-cards");
    const canAct = myTurn && !v.pending;
    for (const c of me.hand) {
      const sel = selected !== null && sameCard(selected, c);
      const can = captureTargets(c, v.table).length > 0;
      hand.appendChild(cardButton(c, `${sel ? "cc-card--sel" : ""} ${canAct && can ? "cc-card--can" : ""}`, canAct ? () => h.onHand(c) : null));
    }
    wrap.appendChild(hand);
    if (canAct) {
      const discard = button("Hạ lá đã chọn", h.onDiscard, "cc-btn");
      discard.disabled = selected === null || !canDiscard(selected, v.table);
      if (selected && !canDiscard(selected, v.table)) discard.title = "Lá này câu được — chỉ được hạ lá không câu được lá nào";
      wrap.appendChild(discard);
    }
  }

  // Kết quả
  if (v.over && v.scores) {
    wrap.appendChild(el("h2", "cc-h2", "Kết quả"));
    const base = DEAL[v.playerCount].base;
    const best = Math.max(...v.scores.map((s) => s.points));
    const winners = v.scores.filter((s) => s.points === best).map((s) => v.players.find((p) => p.id === s.playerId)?.name ?? "?");
    wrap.appendChild(el("p", "cc-winner", `🏆 ${winners.join(" và ")} cao điểm nhất (${best} điểm). Mốc hoà ván ${v.playerCount} người: ${base} điểm.`));
    const tbl = el("table", "cc-scores");
    const head = el("tr");
    add(head, el("th", "", "Người chơi"), el("th", "", "Điểm"), el("th", "", "So với mốc"));
    tbl.appendChild(head);
    for (const s of v.scores) {
      const row = el("tr");
      const name = v.players.find((p) => p.id === s.playerId)?.name ?? "?";
      add(row, el("td", "", name), el("td", "", String(s.points)), el("td", s.delta >= 0 ? "cc-win" : "cc-lose", (s.delta > 0 ? "+" : "") + s.delta));
      tbl.appendChild(row);
    }
    wrap.appendChild(tbl);
    const row = el("div", "cc-row");
    if (me?.id === lobby.ownerId) row.appendChild(button("Ván mới", h.onNewGame, "cc-btn cc-btn--primary"));
    row.appendChild(button("Về phòng chờ", h.onToLobby, "cc-btn cc-btn--ghost"));
    wrap.appendChild(row);
  }
  wrap.appendChild(rulesBox());
  root.replaceChildren(wrap);
}
