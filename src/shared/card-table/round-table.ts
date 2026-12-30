// Xếp người chơi quanh bàn: mình luôn ở dưới cùng, những người còn lại theo chiều kim đồng hồ.
import { add, el } from "./dom";

// Chỗ ngồi (tên vùng lưới CSS trong style.css) theo số đối thủ, đi từ bên trái mình vòng qua trên sang phải.
const SEAT_AREAS: Record<number, string[]> = {
  1: ["top-mid"],
  2: ["top-left", "top-right"],
  3: ["left", "top-mid", "right"],
  4: ["left", "top-left", "top-right", "right"],
  5: ["left", "top-left", "top-mid", "top-right", "right"],
  6: ["low-left", "left", "top-left", "top-right", "right", "low-right"],
  7: ["low-left", "left", "top-left", "top-mid", "top-right", "right", "low-right"],
};

/** `seats` theo thứ tự ngồi, `info` = ô chữ nhỏ giữa bàn, `board` = bài chung và kết quả. */
export function roundTable(seats: HTMLElement[], myIndex: number, info: HTMLElement, board: HTMLElement): HTMLElement {
  const areas = ["me", ...SEAT_AREAS[seats.length - 1]];
  areas.forEach((area, i) => (seats[(myIndex + i) % seats.length].style.gridArea = area));
  info.classList.add("ct-info");
  board.classList.add("ct-board");
  return add(el("div", "ct-felt"), ...seats, info, board);
}
