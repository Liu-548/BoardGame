// Cờ tướng client: ảnh bàn + quân đặt theo phần trăm (docs/co-tuong/02-THIET-KE.md mục 6). Khung chung: shared/duel/client/shell.ts.
import "./style.css";
import { duelClient, el } from "../../../shared/duel/client/shell";
import type { DuelView } from "../../../shared/duel/types";
import { colOf, rowOf } from "../core/board";
import { legalMoves } from "../core/moves";
import { PIECE_NAME } from "../core/notation";
import type { PublicXiangqiPos } from "../core/rules";
import type { PieceType, Point, XiangqiMove, XiangqiPos } from "../core/types";

type View = DuelView<PublicXiangqiPos, XiangqiMove>;
const COLOR = { red: "Đỏ", black: "Đen" };
const FILE: Record<PieceType, string> = { K: "king", A: "advisor", B: "elephant", R: "chariot", C: "cannon", N: "horse", P: "pawn" };
// Lưới trong board.svg (public/co-tuong/board/board.json): giao điểm (c, r) ở (42.5 + 53c, 42.5 + 53r) trên khung 509×562.
const W = 509;
const H = 562;
const pct = (v: number, total: number) => `${(v / total) * 100}%`;

let selected: Point | null = null;
let seenMoves = -1;

function renderBoard(host: HTMLElement, v: View, api: { move(m: XiangqiMove): void }): void {
  if (v.moves.length !== seenMoves) {
    seenMoves = v.moves.length;
    selected = null;
  }
  const pos: XiangqiPos = { ...v.pos, history: [] };
  const myTurn = v.me !== null && v.turn === v.me && !v.result;
  const legal = myTurn ? legalMoves(pos) : [];
  const targets = selected === null ? [] : legal.filter((m) => m.from === selected).map((m) => m.to);
  const flip = v.me === "black"; // T-61: Đen ở dưới
  const king = v.pos.inCheck ? pos.board.findIndex((p) => p?.side === pos.turn && p.type === "K") : -1;

  const board = el("div", "tuong-board");
  const bg = el("img", `tuong-bg ${flip ? "tuong-bg--flip" : ""}`);
  bg.src = "/co-tuong/board/board.svg";
  bg.alt = "";
  bg.draggable = false;
  board.appendChild(bg);
  for (let p = 0; p < 90; p++) {
    const c = flip ? 8 - colOf(p) : colOf(p);
    const r = flip ? 9 - rowOf(p) : rowOf(p);
    const piece = pos.board[p];
    const spot = el("button", "tuong-spot");
    spot.type = "button";
    spot.style.left = pct(42.5 + 53 * c, W);
    spot.style.top = pct(42.5 + 53 * r, H);
    spot.setAttribute("aria-label", piece ? `${PIECE_NAME[piece.type]} ${COLOR[piece.side]}` : `điểm ${colOf(p) + 1}-${rowOf(p) + 1}`);
    if (v.pos.lastMove && (v.pos.lastMove.from === p || v.pos.lastMove.to === p)) spot.classList.add("tuong-spot--last");
    if (p === selected) spot.classList.add("tuong-spot--sel");
    if (p === king) spot.classList.add("tuong-spot--check");
    if (piece) {
      const pic = el("img", "tuong-piece");
      pic.src = `/co-tuong/pieces/${piece.side}_${FILE[piece.type]}.svg`;
      pic.alt = "";
      pic.draggable = false;
      spot.appendChild(pic);
    }
    if (targets.includes(p)) spot.appendChild(el("span", piece ? "tuong-ring" : "tuong-dot"));
    spot.addEventListener("click", () => {
      if (!myTurn) return;
      if (selected !== null && targets.includes(p)) return api.move({ from: selected, to: p });
      selected = piece?.side === v.me && legal.some((m) => m.from === p) ? p : null;
      renderBoard(host, v, api);
    });
    board.appendChild(spot);
  }
  host.replaceChildren(board);
}

export const coTuong = duelClient<View, XiangqiMove>({
  id: "co-tuong",
  title: "Cờ tướng 帥",
  tagline: "2 người, mỗi người mở trên máy của mình và cùng nhập 1 mã phòng. Màu quân chia ngẫu nhiên, Đỏ đi trước.",
  rules: [
    "Chiếu bí Tướng đối phương là thắng. Hết nước đi (kể cả khi không bị chiếu) là THUA.",
    "Chạm quân của mình → các điểm đi được hiện chấm tròn → chạm điểm muốn đi.",
    "Mã bị cản chân, Tượng bị cản mắt và không qua sông, Sĩ – Tướng không ra khỏi cung, Pháo ăn phải nhảy qua đúng 1 quân, Tốt qua sông mới đi ngang.",
    "Hai Tướng không được nhìn mặt nhau trên cùng cột trống.",
    "Cấm chiếu dai: lặp thế cờ lần 3 mà một bên chiếu liên tục thì bên đó thua (lần 2 có cảnh báo). Lặp kiểu khác → hoà.",
    "60 nước mỗi bên liền không ăn quân → hoà.",
  ],
  colorName: COLOR,
  reasons: {
    checkmate: "chiếu bí",
    "no-moves": "đối thủ hết nước đi",
    "perpetual-check": "đối thủ chiếu dai",
    repetition: "lặp thế cờ 3 lần",
    "no-capture": "60 nước mỗi bên không ăn quân",
  },
  renderBoard,
  moveLog: (v) => v.pos.notation,
  notice(v) {
    if (v.result) return null;
    if (v.pos.perpetualWarning) {
      return v.pos.perpetualWarning === v.me ? "⚠ Bạn đang chiếu dai — lặp tiếp sẽ bị xử thua." : "⚠ Đối thủ đang chiếu dai — lặp tiếp sẽ bị xử thua.";
    }
    if (v.pos.inCheck) return v.pos.turn === v.me ? "Tướng của bạn đang bị chiếu!" : `Tướng ${COLOR[v.pos.turn]} đang bị chiếu.`;
    return null;
  },
});
