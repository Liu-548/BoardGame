// Vẽ bàn Tiến lên. Nhập tên, phòng chờ và nối mạng do khung chung lo (src/shared/card-table/client.ts).
import type { TableContext, TableGame } from "../../../shared/card-table/client";
import { add, button, cardFace, cardLabel, cardRow, choice, el } from "../../../shared/card-table/dom";
import { roundTable } from "../../../shared/card-table/round-table";
import { sameCard } from "../../cau-ca/core/rules";
import { beats, classify, sortCards } from "../core/combo";
import type { Card, Config } from "../core/types";
import { TOTAL_HANDS } from "../core/types";
import type { TienLenView, ViewPlayer } from "../core/view";

const PLACES = ["", "Về nhất", "Về nhì", "Về ba"];
const signed = (n: number) => (n > 0 ? `+${n}` : String(n));
const winLose = (n: number) => (n > 0 ? "ct-win" : n < 0 ? "ct-lose" : "");

// Lá đang chọn chỉ có ở máy mình, giữ qua các lần vẽ lại trong cùng 1 ván.
let picked: Card[] = [];
let pickedHand = 0;

const nameOf = (v: TienLenView, seat: number) => (v.players[seat].id === v.youId ? "Bạn" : v.players[seat].name);
const handEnded = (v: TienLenView) => v.pending?.kind !== "NEED_PLAY";
const isTurn = (v: TienLenView, id: string) => v.pending?.kind === "NEED_PLAY" && v.pending.playerId === id;

function placeText(v: TienLenView, p: ViewPlayer): string {
  const heo = !v.instantWin && p.hand?.some((c) => c.rank === 2) ? ", thối heo" : "";
  if (p.cong) return `Cóng${heo}`;
  // Bàn thiếu người: người cuối vẫn là bét, trừ khi đã có người cóng chịu bét thay.
  const last = p.place === v.players.length && !v.players.some((o) => o.cong);
  return last ? `Bét${heo}` : PLACES[p.place];
}

function statusText(v: TienLenView, me: ViewPlayer | undefined): string {
  if (v.over) return "Hết trận!";
  if (v.pending?.kind === "NEXT_HAND") {
    if (v.instantWin) return `${nameOf(v, v.players.findIndex((p) => p.place === 1))} tới trắng: ${v.instantWin}!`;
    return v.pending.endsAt === null ? "Tạm dừng vì cả ván không ai bấm gì." : "Hết ván, sắp chia ván mới…";
  }
  if (me && isTurn(v, me.id)) {
    if (me.passed) return "Bạn có 4 đôi thông, chặt không?";
    if (v.mustPlay) return `Bạn đi trước, nước đầu phải có ${cardLabel(v.mustPlay)}.`;
    return v.top ? "Lượt của bạn." : "Lượt của bạn: mở vòng mới, đánh gì cũng được.";
  }
  return `Chờ ${v.players.find((p) => isTurn(v, p.id))?.name}…`;
}

function seat(v: TienLenView, p: ViewPlayer): HTMLElement {
  const isMe = p.id === v.youId;
  const ended = handEnded(v);
  const note = [
    p.place || p.cong ? placeText(v, p) : `${p.cardCount} lá`,
    p.passed && !p.place && !ended && "bỏ lượt",
    p.away && "vắng",
  ].filter(Boolean).join(" · ");
  return add(
    el("div", `ct-seat ${isTurn(v, p.id) ? "ct-seat--turn" : ""} ${p.passed && !ended ? "ct-seat--dim" : ""}`),
    el("strong", "", isMe ? "Bạn" : p.name),
    el("span", "", `${p.score} điểm`),
    el("span", "ct-muted", note),
    p.delta || ended ? el("span", winLose(p.delta), signed(p.delta)) : null,
    ended && !isMe && p.cardCount ? cardRow(p.hand, p.cardCount, "ct-cards--small ct-cards--rest") : null,
  );
}

function board(v: TienLenView, ctx: TableContext): HTMLElement {
  const node = el("div");
  const caption = v.chop
    ? el("strong", "ct-win", `${nameOf(v, v.chop.by)} chặt heo của ${nameOf(v, v.chop.victim).replace(/^Bạn$/, "bạn")}: +${v.chop.points}`)
    : v.top && el("span", "", `${nameOf(v, v.top.seat)} đánh`);
  add(node, caption);
  if (v.top) add(node, cardRow(v.top.cards, v.top.cards.length, v.top.cards.length > 6 ? "ct-cards--long" : ""));
  else if (!handEnded(v)) add(node, el("span", "ct-muted", "Vòng mới"));
  if (v.pending?.kind === "NEXT_HAND" && v.pending.endsAt === null) add(node, button("Mở ván mới", () => ctx.send({ type: "NEXT_HAND" }), "ct-btn--primary"));
  return node;
}

function myHand(v: TienLenView, hand: Card[], ctx: TableContext): HTMLElement {
  const row = el("div", "ct-hand");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", "Bài của bạn");
  for (const card of hand) {
    const on = picked.some((c) => sameCard(c, card));
    const b = button("", () => {
      picked = on ? picked.filter((c) => !sameCard(c, card)) : [...picked, card];
      ctx.redraw();
    }, "ct-hand__card");
    b.setAttribute("aria-pressed", String(on));
    b.disabled = handEnded(v);
    row.appendChild(add(b, cardFace(card)));
  }
  return row;
}

function controls(v: TienLenView, me: ViewPlayer, ctx: TableContext): HTMLElement | null {
  if (handEnded(v) || me.place || me.cong) return null;
  const myTurn = isTurn(v, me.id);
  const combo = classify(picked);
  const top = v.top && classify(v.top.cards);
  let hint = "";
  if (picked.length && !combo) hint = "Chưa thành bộ";
  else if (combo && top && !beats(combo, top)) hint = "Chưa đè được";
  else if (combo && v.mustPlay && !picked.some((c) => sameCard(c, v.mustPlay!))) hint = `Phải có ${cardLabel(v.mustPlay)}`;
  const play = button("Đánh", () => ctx.send({ type: "PLAY", cards: sortCards(picked) }), "ct-btn--primary");
  play.disabled = !myTurn || !combo || hint !== "";
  const pass = button("Bỏ lượt", () => ctx.send({ type: "PASS" }));
  pass.disabled = !myTurn || !v.top;
  const clear = button("✕", () => {
    picked = [];
    ctx.redraw();
  }, "ct-btn--ghost");
  clear.setAttribute("aria-label", "Bỏ chọn");
  clear.disabled = picked.length === 0;
  // Gợi ý nằm cùng hàng với nút để khung tay không đổi chiều cao lúc đang chạm chọn lá.
  return add(el("div", "ct-row ct-hand__controls"), play, pass, clear, hint ? el("span", "ct-muted", hint) : null);
}

function ranking(v: TienLenView): HTMLElement {
  const table = add(el("table", "ct-scores"), add(el("tr"), el("th", "", "Hạng"), el("th", "", "Người chơi"), el("th", "", "Điểm")));
  const sorted = [...v.players].sort((a, b) => b.score - a.score);
  for (const p of sorted) {
    const rank = 1 + sorted.filter((o) => o.score > p.score).length;
    add(table, add(el("tr"), el("td", "", String(rank)), el("td", "", p.name), el("td", "", String(p.score))));
  }
  return table;
}

function renderTable(v: TienLenView, ctx: TableContext): HTMLElement {
  const myIndex = v.players.findIndex((p) => p.id === v.youId);
  const me = v.players[myIndex];
  const hand = me?.hand ?? [];
  if (pickedHand !== v.handNo) picked = [];
  pickedHand = v.handNo;
  picked = picked.filter((c) => hand.some((o) => sameCard(c, o)));
  const buttons = me ? controls(v, me, ctx) : null;
  return add(
    el("div", "ct-screen"),
    el("p", `ct-status ${me && isTurn(v, me.id) ? "ct-status--me" : ""}`, statusText(v, me)),
    v.over ? ranking(v) : null,
    roundTable(
      v.players.map((p) => seat(v, p)),
      myIndex,
      add(el("div"), el("strong", "", `Ván ${v.handNo}/${v.config.totalHands}`)),
      board(v, ctx),
    ),
    me && hand.length ? add(el("div", `ct-actions ${buttons ? "" : "ct-actions--static"}`), myHand(v, hand, ctx), buttons) : null,
  );
}

function renderConfig(raw: unknown, set: ((config: unknown) => void) | null): HTMLElement {
  const { totalHands } = raw as Config;
  return choice("Số ván của trận", TOTAL_HANDS.map((n) => [n, `${n} ván`]), totalHands, set && ((n) => set({ totalHands: n })));
}

export const tienLenGame: TableGame<TienLenView> = {
  id: "tien-len",
  title: "Tiến lên",
  intro: "Tiến lên miền Nam, 2–4 người, mỗi người 13 lá. Mỗi người mở trên máy của mình, cùng nhập 1 mã phòng.",
  rules: [
    "3 nhỏ nhất, 2 (heo) lớn nhất. Cùng số thì bích < chuồn < rô < cơ.",
    "Đánh lẻ, đôi, sám, sảnh (từ 3 lá, không có heo), đôi thông, tứ quý. Đè bằng bộ cùng loại, cùng số lá, lớn hơn.",
    "Bỏ lượt là nghỉ tới hết vòng.",
    "3 đôi thông chặt 1 heo. Tứ quý chặt 1 heo, đôi heo, 3 đôi thông. 4 đôi thông chặt cả tứ quý, kể cả khi đã bỏ lượt.",
    "Nhất +2, nhì +1, ba −1, bét −2. Thiếu người thì người cuối vẫn là bét.",
    "Bị chặt hoặc thối heo: heo đen trừ 1, heo đỏ trừ 2. Người chặt được cộng số đó.",
    "Cóng (chưa đánh được lá nào khi có người về nhất): trừ 4.",
    "Tới trắng (sảnh rồng, tứ quý heo, 5 đôi thông, 6 đôi): ăn mỗi người 2 điểm.",
  ],
  renderConfig,
  isOver: (v) => v.over,
  endsAt: (v) => v.pending?.endsAt ?? null,
  renderTable,
};
