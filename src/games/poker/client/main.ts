// Vẽ bàn Poker. Nhập tên, phòng chờ và nối mạng do khung chung lo (src/shared/card-table/client.ts).
import type { TableContext, TableGame } from "../../../shared/card-table/client";
import { add, button, cardFace, cardRow, chips, el } from "../../../shared/card-table/dom";
import { roundTable } from "../../../shared/card-table/round-table";
import type { HandResult, LastAction } from "../core/types";
import { START_CHIPS } from "../core/types";
import type { PokerView, ViewPlayer } from "../core/view";

const ACTION_TEXT: Record<LastAction, string> = {
  fold: "bỏ bài",
  check: "xem bài",
  call: "theo",
  raise: "tố",
  all_in: "TẤT TAY",
  small_blind: "mù nhỏ",
  big_blind: "mù lớn",
};

// Mức tố đang kéo dở ở máy mình; `key` đổi (sang lượt khác) thì về mức tối thiểu.
let raiseDraft = { key: "", to: 0 };

const nameOf = (v: PokerView, id: string) => v.players.find((p) => p.id === id)?.name ?? "?";

function statusText(v: PokerView): string {
  if (v.over) return `Hết trận! ${v.players.find((p) => p.place === 1)?.name} thắng.`;
  if (v.pending?.kind === "NEXT_HAND") return v.pending.endsAt === null ? "Tạm dừng vì cả ván không ai bấm gì." : "Hết ván, sắp chia ván mới…";
  if (v.moves) return v.moves.toCall > 0 ? `Lượt của bạn: cần ${chips(v.moves.toCall)} để theo.` : "Lượt của bạn.";
  return v.pending ? `Chờ ${nameOf(v, v.pending.playerId)}…` : "";
}

function seat(v: PokerView, p: ViewPlayer, index: number): HTMLElement {
  const turn = v.pending?.kind === "NEED_BET" && v.pending.playerId === p.id;
  const action = p.lastAction ? ACTION_TEXT[p.lastAction] : "";
  const out = p.place !== null && p.place > 1;
  const won = v.result?.pots.flatMap((pot) => pot.winners).filter((w) => w.playerId === p.id).reduce((sum, w) => sum + w.amount, 0);
  const isMe = p.id === v.youId;
  const note = [p.away && "vắng", !out && (p.bet > 0 && !v.result ? `${action} ${chips(p.bet)}` : action)].filter(Boolean).join(" · ");
  return add(
    el("div", `ct-seat ${turn ? "ct-seat--turn" : ""} ${p.inHand ? "" : "ct-seat--dim"}`),
    el("strong", "", (index === v.button ? "Ⓓ " : "") + (isMe ? "Bạn" : p.name)),
    el("span", "", p.place ? `Hạng ${p.place}` : `${chips(p.chips)} chip`),
    p.inHand && !isMe ? cardRow(p.cards, 2, "ct-cards--small") : null,
    note ? el("span", "ct-muted", note) : null,
    won ? el("span", "ct-win", `Ăn ${chips(won)}`) : null,
  );
}

function resultLines(result: HandResult, v: PokerView): HTMLElement {
  const hands = new Map(result.shown.map((h) => [h.playerId, h.handName]));
  const lines = result.pots.map((pot, i) => {
    const label = result.pots.length === 1 ? "Hũ" : i === 0 ? "Hũ chính" : `Hũ phụ ${i}`;
    const who = pot.winners.map((w) => nameOf(v, w.playerId) + (hands.has(w.playerId) ? ` (${hands.get(w.playerId)})` : "")).join(", ");
    return el("p", "", `${label} ${chips(pot.amount)}: ${who}`);
  });
  const back = result.returned;
  if (back) lines.push(el("p", "", `Trả lại ${nameOf(v, back.playerId)} ${chips(back.amount)} không ai theo`));
  return add(el("div"), ...lines);
}

function betControls(v: PokerView, ctx: TableContext): HTMLElement | null {
  const m = v.moves;
  if (!m) return null;
  const row = el("div", "ct-row");
  if (m.toCall === 0) row.appendChild(button("Xem bài", () => ctx.send({ type: "CHECK" }), "ct-btn--primary"));
  else {
    row.appendChild(button("Bỏ bài", () => ctx.send({ type: "FOLD" })));
    row.appendChild(button(`Theo ${chips(m.toCall)}`, () => ctx.send({ type: "CALL" }), "ct-btn--primary"));
  }
  if (!m.canRaise) return row;

  const key = `${v.handNo}/${v.board.length}/${m.minRaiseTo}/${m.maxRaiseTo}`;
  if (raiseDraft.key !== key) raiseDraft = { key, to: m.minRaiseTo };
  const raise = button("", () => ctx.send({ type: "RAISE", to: raiseDraft.to }));
  const slider = el("input", "ct-slider");
  slider.type = "range";
  slider.setAttribute("aria-label", "Mức tố");
  slider.min = String(m.minRaiseTo);
  slider.max = String(m.maxRaiseTo);
  const show = (to: number) => {
    // Làm tròn chục cho dễ chọn; kéo hết cỡ là tất tay.
    raiseDraft.to = to >= m.maxRaiseTo ? m.maxRaiseTo : Math.max(m.minRaiseTo, Math.round(to / 10) * 10);
    slider.value = String(raiseDraft.to);
    raise.textContent = raiseDraft.to === m.maxRaiseTo ? `Tất tay ${chips(raiseDraft.to)}` : `Tố lên ${chips(raiseDraft.to)}`;
  };
  slider.addEventListener("input", () => show(Number(slider.value)));
  show(raiseDraft.to);
  const presets = add(
    el("div", "ct-row ct-actions__presets"),
    slider,
    button("Bằng hũ", () => show(v.pot + 2 * m.toCall + (v.players.find((p) => p.id === v.youId)?.bet ?? 0))),
    button("Hết chip", () => show(m.maxRaiseTo)),
  );
  row.appendChild(raise);
  return add(el("div", "ct-actions__bet"), row, presets);
}

function renderTable(v: PokerView, ctx: TableContext): HTMLElement {
  const me = v.players.find((p) => p.id === v.youId);
  const board = el("div", "ct-cards");
  for (let i = 0; i < 5; i++) board.appendChild(v.board[i] ? cardFace(v.board[i]) : el("span", "ct-card ct-card--empty"));
  const paused = v.pending?.kind === "NEXT_HAND" && v.pending.endsAt === null;
  return add(
    el("div", "ct-screen"),
    el("p", `ct-status ${v.moves ? "ct-status--me" : ""}`, statusText(v)),
    roundTable(
      v.players.map((p, i) => seat(v, p, i)),
      v.players.findIndex((p) => p.id === v.youId),
      add(
        el("div"),
        el("strong", "", `Ván ${v.handNo}`),
        el("span", "", `Mù ${chips(v.smallBlind)}/${chips(v.smallBlind * 2)}`),
        el("span", "", `tăng sau ${v.handsToNextLevel} ván`),
      ),
      add(
        el("div"),
        board,
        v.result ? resultLines(v.result, v) : el("span", "ct-pot", `Hũ: ${chips(v.pot)}`),
        paused ? button("Chia ván mới", () => ctx.send({ type: "NEXT_HAND" }), "ct-btn--primary") : null,
      ),
    ),
    me?.cards?.length
      ? add(
          el("div", "ct-actions"),
          add(el("div", "ct-row"), cardRow(me.cards, 2), el("strong", "", me.inHand ? (v.yourHandName ?? "") : "Bạn đã bỏ bài")),
          betControls(v, ctx),
        )
      : null,
  );
}

export const pokerGame: TableGame<PokerView> = {
  id: "poker",
  title: "Poker",
  intro: "Texas Hold'em 2–8 người. Mỗi người mở trên máy của mình, cùng nhập 1 mã phòng.",
  rules: [
    `Mỗi người ${chips(START_CHIPS)} chip (chỉ là điểm). Hết chip là bị loại, chơi tới khi còn 1 người.`,
    "Mỗi người 2 lá riêng, bàn mở dần 5 lá chung. Bài của bạn là 5 lá mạnh nhất trong 7 lá.",
    "Thứ tự: thùng phá sảnh > tứ quý > cù lũ > thùng > sảnh > sám cô > hai đôi > đôi > mậu thầu.",
    "Có 4 vòng cược. Mỗi lượt 30 giây, hết giờ máy tự xem bài, không xem được thì bỏ bài.",
    "Ⓓ là người chia bài: hai người kế tiếp đặt mù. Mù tăng dần sau mỗi 5 ván.",
  ],
  isOver: (v) => v.over,
  endsAt: (v) => v.pending?.endsAt ?? null,
  renderTable,
};
