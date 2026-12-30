// Cờ vây client: bàn SVG vẽ bằng code, chạm 2 lần mới đặt, giai đoạn tính điểm (docs/co-vay/02-THIET-KE.md mục 6).
import "./style.css";
import { add, button, duelClient, el, viNumber } from "../../../shared/duel/client/shell";
import type { BoardApi } from "../../../shared/duel/client/shell";
import type { DuelView } from "../../../shared/duel/types";
import { pointName } from "../core/board";
import { starPoints } from "../core/handicap";
import { tryPlace } from "../core/play";
import type { PublicGoPos } from "../core/rules";
import { territory } from "../core/score";
import { HANDICAPS, SIZES } from "../core/types";
import type { GoCommand, GoConfig, GoMove, GoPos } from "../core/types";

type View = DuelView<PublicGoPos, GoMove>;
const COLOR = { b: "Đen", w: "Trắng" };
const SVG = "http://www.w3.org/2000/svg";
const svg = (tag: string, attrs: Record<string, string | number>) => {
  const node = document.createElementNS(SVG, tag);
  for (const [k, val] of Object.entries(attrs)) node.setAttribute(k, String(val));
  return node;
};

// G-62: chạm lần 1 hiện quân mờ, chạm lại đúng chỗ mới đặt.
let ghost: number | null = null;
let hint = "";
let seenMoves = -1;

function renderBoard(host: HTMLElement, v: View, api: BoardApi<GoMove, GoCommand>): void {
  if (v.moves.length !== seenMoves) {
    seenMoves = v.moves.length;
    ghost = null;
    hint = "";
  }
  const pos = v.pos;
  const n = pos.size;
  const flip = v.me === "w"; // K-82: Trắng ở dưới
  const view = (p: number) => {
    const x = p % n;
    const y = Math.floor(p / n);
    return flip ? [n - 1 - x, n - 1 - y] : [x, y];
  };
  const scoring = pos.phase !== "play";
  const myTurn = v.me !== null && v.turn === v.me && !v.result;
  const owner = scoring ? territory(pos).owner : null;
  const redraw = () => renderBoard(host, v, api);

  // Toạ độ SVG: giao điểm (x, y) ở (x + 1, y + 1); chừa 1 ô lề cho chữ toạ độ.
  const root = svg("svg", { viewBox: `0 0 ${n + 1} ${n + 1}`, class: "cg-board", role: "img", "aria-label": `Bàn cờ vây ${n}×${n}` });
  root.appendChild(svg("rect", { x: 0, y: 0, width: n + 1, height: n + 1, fill: "#dcb35c" }));
  for (let i = 1; i <= n; i++) {
    root.appendChild(svg("line", { x1: 1, y1: i, x2: n, y2: i, stroke: "#000", "stroke-width": 0.035 }));
    root.appendChild(svg("line", { x1: i, y1: 1, x2: i, y2: n, stroke: "#000", "stroke-width": 0.035 }));
  }
  for (const p of starPoints(n)) {
    const [x, y] = view(p);
    root.appendChild(svg("circle", { cx: x + 1, cy: y + 1, r: 0.11, fill: "#000" }));
  }
  // G-63: toạ độ A–T (bỏ I), 1–n từ dưới lên — theo góc nhìn bàn đang xoay.
  for (let i = 0; i < n; i++) {
    const colName = pointName(flip ? n - 1 - i : i, n).replace(/\d+/, "");
    const rowName = String(flip ? i + 1 : n - i);
    for (const yy of [0.45, n + 0.7]) root.appendChild(Object.assign(svg("text", { x: i + 1, y: yy, class: "cg-coord" }), { textContent: colName }));
    for (const xx of [0.45, n + 0.6]) root.appendChild(Object.assign(svg("text", { x: xx, y: i + 1.15, class: "cg-coord" }), { textContent: rowName }));
  }
  for (let p = 0; p < n * n; p++) {
    const [x, y] = view(p);
    const stone = pos.board[p];
    if (stone) {
      const dead = pos.dead.includes(p);
      root.appendChild(svg("image", { href: `/co-vay/stones/${stone === "b" ? "black" : "white"}.svg`, x: x + 0.52, y: y + 0.52, width: 0.96, height: 0.96, opacity: dead ? 0.35 : 1 }));
      const last = pos.lastMove && "point" in pos.lastMove && pos.lastMove.point === p;
      if (last && !scoring) root.appendChild(svg("circle", { cx: x + 1, cy: y + 1, r: 0.2, fill: "none", stroke: stone === "b" ? "#fff" : "#000", "stroke-width": 0.07 }));
    }
    if (owner?.[p] && (!stone || pos.dead.includes(p))) {
      root.appendChild(svg("rect", { x: x + 0.82, y: y + 0.82, width: 0.36, height: 0.36, fill: owner[p] === "b" ? "#111" : "#fff", stroke: "#555", "stroke-width": 0.03 }));
    }
    if (p === ghost && v.me) root.appendChild(svg("image", { href: `/co-vay/stones/${v.me === "b" ? "black" : "white"}.svg`, x: x + 0.52, y: y + 0.52, width: 0.96, height: 0.96, opacity: 0.5 }));
    // Ô chạm trong suốt phủ đúng 1 giao điểm.
    const hit = svg("rect", { x: x + 0.5, y: y + 0.5, width: 1, height: 1, fill: "transparent", class: "cg-hit", "data-point": p });
    hit.addEventListener("click", () => {
      if (v.result || !v.me) return;
      if (scoring) return stone && api.command({ type: "TOGGLE_DEAD", point: p });
      if (!myTurn) return;
      if (ghost === p) return api.move({ point: p });
      // Kiểm trước ở client (đã có quân, tự sát); siêu cướp cần lịch sử chỉ server có → server báo lỗi.
      const r = tryPlace({ ...(pos as GoPos), positions: [] }, p);
      ghost = "error" in r ? null : p;
      hint = "error" in r ? r.error : `Chạm lại ${pointName(p, n)} để đặt quân.`;
      redraw();
    });
    root.appendChild(hit);
  }
  host.replaceChildren(root);
  if (hint) host.appendChild(el("p", "duel-muted cg-hint", hint));
}

function configControls(raw: unknown, editable: boolean, onChange: (game: unknown) => void): HTMLElement {
  const game = raw as GoConfig;
  const box = el("div", "duel-row");
  const size = el("select");
  for (const s of SIZES) {
    const opt = el("option", "", `${s}×${s}`);
    opt.value = String(s);
    opt.selected = s === game.size;
    size.appendChild(opt);
  }
  const handicap = el("select");
  for (const h of HANDICAPS) {
    if (game.size === 9 && h > 5) continue; // G-41
    const opt = el("option", "", h === 0 ? "Không chấp" : `Chấp ${h} quân`);
    opt.value = String(h);
    opt.selected = h === game.handicap;
    handicap.appendChild(opt);
  }
  size.disabled = handicap.disabled = !editable;
  size.addEventListener("change", () => {
    const s = Number(size.value) as GoConfig["size"];
    onChange({ size: s, handicap: s === 9 ? Math.min(game.handicap, 5) : game.handicap });
  });
  handicap.addEventListener("change", () => onChange({ ...game, handicap: Number(handicap.value) }));
  const l1 = el("label", "duel-label", "Cỡ bàn");
  l1.appendChild(size);
  const l2 = el("label", "duel-label", "Chấp quân (Đen được đặt sẵn, Trắng đi trước)");
  l2.appendChild(handicap);
  add(box, l1, l2);
  return box;
}

export const coVay = duelClient<View, GoMove, GoCommand>({
  id: "co-vay",
  title: "Cờ vây 碁",
  tagline: "2 người, mỗi người mở trên máy của mình và cùng nhập 1 mã phòng. Màu quân chia ngẫu nhiên, Đen đi trước.",
  rules: [
    "Mỗi lượt đặt 1 quân lên giao điểm trống (chạm 1 lần hiện quân mờ, chạm lại để đặt) hoặc bỏ lượt.",
    "Nhóm quân hết khí (không còn giao điểm trống kề ngang/dọc) bị bắt. Cấm tự sát, cấm lặp lại thế cờ cũ (cướp).",
    "Hai bên bỏ lượt liên tiếp → tính điểm: cùng chạm các nhóm quân chết, cả hai bấm \"Đồng ý kết quả\". Không thống nhất thì \"Đánh tiếp\".",
    "Điểm = quân của mình trên bàn + giao điểm trống chỉ mình bao quanh. Trắng được cộng komi 7,5 (ván chấp: 0,5). Không có hoà.",
  ],
  colorName: COLOR,
  reasons: { score: "đếm điểm" },
  renderBoard,
  moveLog: (v) => v.moves.map((m) => ("point" in m.move ? pointName(m.move.point, v.pos.size) : "Bỏ lượt")),
  notice(v) {
    const pos = v.pos;
    if (pos.phase === "scoring") {
      const s = territory(pos).score;
      const ok = (["b", "w"] as const).filter((c) => pos.accepted[c]).map((c) => `${COLOR[c]} ✓`);
      return `Tính điểm — chạm 1 nhóm quân để đánh dấu chết/sống. Tạm tính: Đen ${viNumber(s.b)} · Trắng ${viNumber(s.w)} (komi ${viNumber(pos.komi)}).${ok.length ? ` Đã đồng ý: ${ok.join(", ")}.` : ""}`;
    }
    if (v.result) return null;
    const caps = `Quân đã bắt — Đen: ${pos.captures.b} · Trắng: ${pos.captures.w}.`;
    const passed = pos.passes === 1 && pos.lastPasser !== v.me && v.turn === v.me;
    return passed ? `Đối thủ vừa bỏ lượt — bạn bỏ lượt nữa là sang tính điểm. ${caps}` : caps;
  },
  extraActions(v, api) {
    if (v.pos.phase === "play") {
      return v.turn === v.me ? [button("Bỏ lượt", () => api.move({ pass: true }))] : [];
    }
    const accepted = v.me !== null && v.pos.accepted[v.me as "b" | "w"];
    const accept = button(accepted ? "✓ Đã đồng ý" : "Đồng ý kết quả", () => api.command({ type: "ACCEPT_SCORE" }), "duel-btn duel-btn--primary");
    accept.disabled = accepted;
    return [accept, button("Đánh tiếp", () => api.command({ type: "RESUME" }))];
  },
  configControls,
});
