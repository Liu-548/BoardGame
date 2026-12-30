// Cờ vua client: vẽ bàn + chạm–chạm đi quân (docs/co-vua/02-THIET-KE.md mục 6). Khung chung: shared/duel/client/shell.ts.
import "./style.css";
import { add, button, duelClient, el } from "../../../shared/duel/client/shell";
import type { DuelView } from "../../../shared/duel/types";
import { fileOf, rankOf, squareName } from "../core/board";
import { inCheck, kingSquare, legalMoves } from "../core/moves";
import type { PublicChessPos } from "../core/rules";
import type { ChessMove, ChessPos, PieceType, Promotion, Square } from "../core/types";

type View = DuelView<PublicChessPos, ChessMove>;
const NAMES: Record<PieceType, string> = { K: "Vua", Q: "Hậu", R: "Xe", B: "Tượng", N: "Mã", P: "Tốt" };
const COLOR = { w: "Trắng", b: "Đen" };
const img = (color: string, type: PieceType) => `/co-vua/pieces/${color}${type}.svg`;

// Lựa chọn đang dở chỉ sống ở client; có nước mới (số nước đổi) thì bỏ.
let selected: Square | null = null;
let promo: { from: Square; to: Square } | null = null;
let seenMoves = -1;

function renderBoard(host: HTMLElement, v: View, api: { move(m: ChessMove): void }): void {
  if (v.moves.length !== seenMoves) {
    seenMoves = v.moves.length;
    selected = null;
    promo = null;
  }
  const pos: ChessPos = { ...v.pos, keys: [] };
  const myTurn = v.me !== null && v.turn === v.me && !v.result;
  const legal = myTurn ? legalMoves(pos) : [];
  const targets = selected === null ? [] : legal.filter((m) => m.from === selected);
  const checked = inCheck(pos, pos.turn) ? kingSquare(pos.board, pos.turn) : -1;
  const flip = v.me === "b"; // K-82: Đen ở dưới
  const redraw = () => renderBoard(host, v, api);

  const board = el("div", "cv-board");
  for (let i = 0; i < 64; i++) {
    const row = Math.floor(i / 8);
    const col = i % 8;
    const sq = (flip ? row : 7 - row) * 8 + (flip ? 7 - col : col);
    const piece = pos.board[sq];
    const cell = el("button", `cv-sq ${(fileOf(sq) + rankOf(sq)) % 2 === 0 ? "cv-sq--dark" : "cv-sq--light"}`);
    cell.type = "button";
    cell.setAttribute("aria-label", `${squareName(sq)}${piece ? ` ${NAMES[piece.type]} ${COLOR[piece.color]}` : ""}`);
    if (v.pos.lastMove && (v.pos.lastMove.from === sq || v.pos.lastMove.to === sq)) cell.classList.add("cv-sq--last");
    if (sq === checked) cell.classList.add("cv-sq--check");
    if (sq === selected) cell.classList.add("cv-sq--sel");
    if (piece) {
      const pic = el("img", "cv-piece");
      pic.src = img(piece.color, piece.type);
      pic.alt = "";
      pic.draggable = false;
      cell.appendChild(pic);
    }
    if (targets.some((m) => m.to === sq)) cell.appendChild(el("span", piece ? "cv-ring" : "cv-dot"));
    if (col === 0) cell.appendChild(el("span", "cv-coord cv-coord--rank", String(rankOf(sq) + 1)));
    if (row === 7) cell.appendChild(el("span", "cv-coord cv-coord--file", "abcdefgh"[fileOf(sq)]));
    cell.addEventListener("click", () => {
      if (!myTurn || promo) return;
      const hits = targets.filter((m) => m.to === sq);
      if (hits.length > 1) promo = { from: selected!, to: sq }; // V-64: Tốt tới hàng cuối → hỏi quân
      else if (hits.length === 1) return api.move(hits[0]);
      else selected = piece?.color === v.me && legal.some((m) => m.from === sq) ? sq : null;
      redraw();
    });
    board.appendChild(cell);
  }
  host.replaceChildren(board);

  if (promo) {
    const p = promo;
    const box = el("div", "cv-promo");
    box.appendChild(el("span", "", "Phong cấp thành:"));
    for (const type of ["Q", "R", "B", "N"] as Promotion[]) {
      const b = button("", () => api.move({ from: p.from, to: p.to, promotion: type }), "duel-btn cv-promo__btn");
      b.setAttribute("aria-label", NAMES[type]);
      const pic = el("img");
      pic.src = img(v.me!, type);
      pic.alt = NAMES[type];
      b.appendChild(pic);
      box.appendChild(b);
    }
    add(box, button("Huỷ", () => ((promo = null), redraw()), "duel-btn duel-btn--ghost"));
    host.appendChild(box);
  }
}

export const coVua = duelClient<View, ChessMove>({
  id: "co-vua",
  title: "Cờ vua ♞︎",
  tagline: "2 người, mỗi người mở trên máy của mình và cùng nhập 1 mã phòng. Màu quân chia ngẫu nhiên.",
  rules: [
    "Trắng đi trước. Chiếu hết Vua đối phương là thắng.",
    "Chạm quân của mình → các ô đi được hiện chấm tròn → chạm ô muốn đi.",
    "Có nhập thành, bắt tốt qua đường, phong cấp (được chọn Hậu/Xe/Tượng/Mã).",
    "Hoà: hết nước đi mà không bị chiếu, lặp thế cờ 3 lần, 50 nước không ăn quân và không đi Tốt, hoặc không đủ quân chiếu hết — máy tự xử.",
    "Hết giờ là thua, trừ khi đối thủ chỉ còn Vua (hoặc Vua + 1 Tượng/Mã) thì hoà.",
  ],
  colorName: COLOR,
  reasons: {
    checkmate: "chiếu hết",
    stalemate: "hết nước đi",
    insufficient: "không bên nào đủ quân chiếu hết",
    repetition: "lặp thế cờ 3 lần",
    fifty: "50 nước không ăn quân, không đi Tốt",
  },
  renderBoard,
  moveLog: (v) => v.pos.san,
  notice(v) {
    if (v.result || !inCheck({ ...v.pos, keys: [] }, v.pos.turn)) return null;
    return v.pos.turn === v.me ? "♚ Vua của bạn đang bị chiếu!" : `♚ Vua ${COLOR[v.pos.turn]} đang bị chiếu.`;
  },
});
