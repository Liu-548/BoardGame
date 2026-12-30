// Vẽ bàn Xì dách. Nhập tên, phòng chờ và nối mạng do khung chung lo (src/shared/card-table/client.ts).
import type { TableContext, TableGame } from "../../../shared/card-table/client";
import { add, button, cardRow, chips, el } from "../../../shared/card-table/dom";
import { roundTable } from "../../../shared/card-table/round-table";
import type { HandValue } from "../core/hand";
import type { Config, Settlement } from "../core/types";
import { BETS, HANDS_PER_DEALER, TOTAL_HANDS } from "../core/types";
import type { ViewPlayer, XiDachView } from "../core/view";

function valueText({ kind, points }: HandValue): string {
  switch (kind) {
    case "xi_bang":
      return "XÌ BÀNG";
    case "xi_dach":
      return "XÌ DÁCH";
    case "five":
      return `NGŨ LINH (${points})`;
    case "bust":
      return `Quắc (${points})`;
    default:
      return `${points} điểm`;
  }
}

function settledText({ multiplier, chips: won }: Settlement): string {
  if (multiplier === 0) return "Hoà";
  const times = Math.abs(multiplier) > 1 ? ` (x${Math.abs(multiplier)})` : "";
  return multiplier > 0 ? `+${chips(won)}${times}` : `${chips(won)}${times}`;
}
const winLose = (n: number) => (n > 0 ? "ct-win" : n < 0 ? "ct-lose" : "");

/** Chip cái ăn/thua trong ván, tính từ các con đã xét. */
const dealerTotal = (v: XiDachView) => v.players.reduce((sum, p) => sum - (p.settled?.chips ?? 0), 0);

function statusText(v: XiDachView): string {
  const youDeal = v.players[v.dealer].id === v.youId;
  if (v.over) return "Hết trận!";
  switch (v.pending?.kind) {
    case "NEED_BETS":
      if (youDeal) return "Bạn làm cái ván này. Chờ mọi người đặt cược…";
      return v.players.find((p) => p.id === v.youId)?.bet ? "Đã đặt cược, chờ những người khác…" : "Chọn mức cược của bạn.";
    case "NEXT_HAND":
      return v.pending.endsAt === null ? "Tạm dừng vì cả ván không ai bấm gì." : "Hết ván, sắp mở ván mới…";
    case "NEED_DRAW": {
      if (v.moves) return youDeal ? "Lượt nhà cái: rút thêm, hoặc chạm vào từng người để xét." : "Lượt của bạn: rút thêm hay dừng?";
      const { playerId } = v.pending;
      return `Chờ ${v.players.find((p) => p.id === playerId)?.name}…`;
    }
  }
  return "";
}

function seat(v: XiDachView, p: ViewPlayer, index: number, ctx: TableContext): HTMLElement {
  const isDealer = index === v.dealer;
  const turn = v.pending?.kind === "NEED_DRAW" && v.pending.playerId === p.id;
  const isMe = p.id === v.youId;
  const lines = [
    el("strong", "", (isDealer ? "👑 " : "") + (isMe ? "Bạn" : p.name)),
    el("span", "", `${chips(p.chips)} chip`),
    el("span", "ct-muted", [isDealer ? "nhà cái" : p.bet ? `cược ${p.bet}` : "chưa cược", p.away && "vắng"].filter(Boolean).join(" · ")),
    // Bài nhà cái đã nằm lớn ở giữa bàn, bài mình ở khung dưới.
    p.cardCount && !isMe && !isDealer ? cardRow(p.cards, p.cardCount, "ct-cards--small") : null,
    p.value && !isMe && !isDealer ? el("span", "", valueText(p.value)) : null,
    p.settled ? el("span", winLose(p.settled.chips), settledText(p.settled)) : null,
  ];
  // Tới lượt cái xét: cả ô người chơi thành nút cho dễ chạm.
  if (v.moves?.check && !isDealer && !p.settled) {
    const check = button("", () => ctx.send({ type: "CHECK_ONE", targetId: p.id }), "ct-seat ct-seat--check");
    check.setAttribute("aria-label", `Xét ${p.name}`);
    return add(check, ...lines, el("span", "ct-seat__check", "Xét"));
  }
  return add(el("div", `ct-seat ${turn ? "ct-seat--turn" : ""}`), ...lines);
}

function controls(v: XiDachView, me: ViewPlayer, ctx: TableContext): HTMLElement | null {
  const youDeal = v.players[v.dealer].id === me.id;
  if (v.pending?.kind === "NEED_BETS" && !youDeal && me.bet === 0) {
    return add(el("div", "ct-row"), ...BETS.map((amount) => button(`Cược ${amount}`, () => ctx.send({ type: "BET", amount }), "ct-btn--primary")));
  }
  if (v.moves) {
    const draw = button("Rút bài", () => ctx.send({ type: "DRAW" }), "ct-btn--primary");
    draw.disabled = !v.moves.draw;
    const stop = youDeal
      ? button("Xét hết", () => ctx.send({ type: "CHECK_ALL" }))
      : button("Dừng", () => ctx.send({ type: "STAND" }));
    stop.disabled = !(youDeal ? v.moves.check : v.moves.stand);
    let hint = "";
    if (stop.disabled) hint = youDeal ? "Đủ 15 điểm mới được xét." : "Đủ 16 điểm mới được dừng.";
    else if (me.value?.kind === "bust") hint = "Bạn đã quắc nhưng chưa ai biết. Bấm Dừng.";
    return add(el("div", "ct-row"), draw, stop, hint ? el("span", "ct-muted", hint) : null);
  }
  return null;
}

function ranking(v: XiDachView): HTMLElement {
  const table = add(el("table", "ct-scores"), add(el("tr"), el("th", "", "Hạng"), el("th", "", "Người chơi"), el("th", "", "Chip")));
  const sorted = [...v.players].sort((a, b) => b.chips - a.chips);
  for (const p of sorted) {
    const rank = 1 + sorted.filter((o) => o.chips > p.chips).length;
    add(table, add(el("tr"), el("td", "", String(rank)), el("td", "", p.name), el("td", "", chips(p.chips))));
  }
  return table;
}

function renderTable(v: XiDachView, ctx: TableContext): HTMLElement {
  const me = v.players.find((p) => p.id === v.youId);
  const dealer = v.players[v.dealer];
  const paused = v.pending?.kind === "NEXT_HAND" && v.pending.endsAt === null;
  const anySettled = v.players.some((p) => p.settled);
  const myResult = me === dealer && anySettled ? dealerTotal(v) : me?.settled?.chips;
  const waitingForMe = v.moves !== null || (v.pending?.kind === "NEED_BETS" && me !== dealer && me?.bet === 0);
  return add(
    el("div", "ct-screen"),
    el("p", `ct-status ${waitingForMe ? "ct-status--me" : ""}`, statusText(v)),
    v.over ? ranking(v) : null,
    roundTable(
      v.players.map((p, i) => seat(v, p, i, ctx)),
      v.players.findIndex((p) => p.id === v.youId),
      add(el("div"), el("strong", "", `Ván ${v.handNo}/${v.config.totalHands}`), el("span", "", `Cái: ${dealer.name}`)),
      add(
        el("div"),
        dealer.cardCount ? cardRow(dealer.cards, dealer.cardCount) : el("span", "", "Chưa chia bài"),
        dealer.value ? el("span", "ct-pot", valueText(dealer.value)) : null,
        paused ? button("Mở ván mới", () => ctx.send({ type: "NEXT_HAND" }), "ct-btn--primary") : null,
      ),
    ),
    me
      ? add(
          el("div", "ct-actions"),
          me.cards && me.value
            ? add(
                el("div", "ct-row"),
                cardRow(me.cards, me.cardCount),
                el("strong", "", valueText(me.value)),
                myResult === undefined ? null : el("span", winLose(myResult), myResult > 0 ? `+${chips(myResult)}` : chips(myResult)),
              )
            : null,
          controls(v, me, ctx),
        )
      : null,
  );
}

/** Hàng nút chọn 1 giá trị. `set` null = chỉ xem. */
function choice<T>(label: string, options: [T, string][], current: T, set: ((value: T) => void) | null): HTMLElement {
  const row = el("div", "ct-row");
  row.setAttribute("role", "group");
  row.setAttribute("aria-label", label);
  for (const [value, text] of options) {
    const b = button(text, () => set?.(value));
    b.setAttribute("aria-pressed", String(value === current));
    b.disabled = set === null;
    row.appendChild(b);
  }
  return add(el("div", "ct-label"), el("span", "", label), row);
}

function renderConfig(raw: unknown, set: ((config: unknown) => void) | null): HTMLElement {
  const config = raw as Config;
  const change = <K extends keyof Config>(key: K) => (set ? (value: Config[K]) => set({ ...config, [key]: value }) : null);
  return add(
    el("div", "ct-screen"),
    choice("Nhà cái", [["rotate", "Xoay vòng"], ["fixed", "Cố định (chủ phòng)"]], config.dealerMode, change("dealerMode")),
    config.dealerMode === "rotate"
      ? choice("Đổi cái sau", HANDS_PER_DEALER.map((n) => [n, `${n} ván`]), config.handsPerDealer, change("handsPerDealer"))
      : null,
    choice("Số ván của trận", TOTAL_HANDS.map((n) => [n, `${n} ván`]), config.totalHands, change("totalHands")),
  );
}

export const xiDachGame: TableGame<XiDachView> = {
  id: "xi-dach",
  title: "Xì dách",
  intro: "2–8 người, có nhà cái. Mỗi người mở trên máy của mình, cùng nhập 1 mã phòng.",
  rules: [
    "Xì bàng (2 lá A) ăn 3 lần cược. Xì dách (A + 10/J/Q/K) và ngũ linh (5 lá không quá 21) ăn 2 lần. Còn lại ăn 1.",
    "J, Q, K tính 10. A tính 1, 10 hoặc 11 khi có 2–3 lá, từ 4 lá thì tính 1.",
    "Nhà con đủ 16 điểm mới được dừng. Nhà cái đủ 15 mới được xét bài.",
    "Trên 21 là quắc. Con quắc cứ bấm Dừng, cả bàn chưa biết. Cái cũng quắc thì hoà.",
    "Nhà cái xét từng người, có thể rút thêm rồi xét người còn lại.",
    "Chip chỉ là điểm, được phép âm. Hết số ván thì xếp hạng.",
  ],
  renderConfig,
  isOver: (v) => v.over,
  endsAt: (v) => v.pending?.endsAt ?? null,
  renderTable,
};
