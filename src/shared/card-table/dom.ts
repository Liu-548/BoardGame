// Hàm vẽ DOM nhỏ dùng chung cho các bàn bài tây.
import type { Card } from "../../games/cau-ca/core/types";
import { isRed } from "../../games/cau-ca/core/rules";

export function el<K extends keyof HTMLElementTagNameMap>(tag: K, className = "", text = ""): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

// Không dùng .append(): kiểu Cloudflare Workers đè kiểu DOM của nó (giống Ma Sói).
export function add<T extends HTMLElement>(parent: T, ...children: (Node | null)[]): T {
  for (const c of children) if (c) parent.appendChild(c);
  return parent;
}

export function button(text: string, onClick: () => void, className = ""): HTMLButtonElement {
  const b = el("button", `ct-btn ${className}`, text);
  b.type = "button";
  b.addEventListener("click", onClick);
  return b;
}

/** Nút phải bấm 2 lần khi `needSure()` đúng, tránh lỡ tay giữa trận. */
export function sureButton(text: string, action: () => void, needSure = () => true): HTMLButtonElement {
  const b = button(text, () => {
    if (b.dataset.sure || !needSure()) return action();
    b.dataset.sure = "1";
    b.textContent = "Bấm lần nữa để chắc chắn";
    setTimeout(() => {
      delete b.dataset.sure;
      b.textContent = text;
    }, 3000);
  }, "ct-btn--ghost");
  return b;
}

/** Hàng nút chọn 1 giá trị. `set` null = chỉ xem. */
export function choice<T>(label: string, options: [T, string][], current: T, set: ((value: T) => void) | null): HTMLElement {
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

export function toast(message: string): void {
  const note = el("div", "ct-toast", message);
  note.setAttribute("role", "alert");
  document.body.appendChild(note);
  setTimeout(() => note.remove(), 2500);
}

export const chips = (n: number) => n.toLocaleString("vi-VN");

const RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
const SUITS = { h: "♥", d: "♦", s: "♠", c: "♣" };
const SUIT_NAMES = { h: "cơ", d: "rô", s: "bích", c: "chuồn" };
// U+FE0E: ép vẽ chất bài dạng chữ, không thành emoji màu trên điện thoại.
const suitText = (c: Card) => `${SUITS[c.suit]}\uFE0E`;

/** Tên lá để đưa vào câu, vd "3♠". */
export const cardLabel = (c: Card) => RANKS[c.rank] + suitText(c);

/** Lá ngửa, hoặc lá úp nếu `card` là null. */
export function cardFace(card: Card | null, extra = ""): HTMLElement {
  const node = el("span", `ct-card ${card ? (isRed(card) ? "ct-card--red" : "") : "ct-card--back"} ${extra}`);
  node.setAttribute("role", "img");
  node.setAttribute("aria-label", card ? `${RANKS[card.rank]} ${SUIT_NAMES[card.suit]}` : "Lá úp");
  if (card) add(node, el("b", "", RANKS[card.rank]), el("span", "", suitText(card)));
  return node;
}

/** `count` lá: ngửa những lá đã biết, úp nếu bài bị giấu. */
export function cardRow(cards: Card[] | null, count: number, extra = ""): HTMLElement {
  const row = el("div", `ct-cards ${extra}`);
  for (let i = 0; i < count; i++) row.appendChild(cardFace(cards?.[i] ?? null));
  return row;
}
