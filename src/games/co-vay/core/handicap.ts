// Điểm hoa thị + quân chấp (docs/co-vay/01-LUAT.md §1.7, 02-THIET-KE G-40).
import type { Size } from "./types";

// Vị trí theo cỡ bàn: cạnh gần (lo), cạnh xa (hi), giữa (mid). (cột, hàng), hàng 0 ở trên.
const LINES: Record<Size, [number, number, number]> = { 19: [3, 15, 9], 13: [3, 9, 6], 9: [2, 6, 4] };

// Thứ tự đặt theo góc nhìn Đen (Đen ở dưới): trên-phải, dưới-trái, dưới-phải, trên-trái, …
export function handicapPoints(size: Size, n: number): number[] {
  const [lo, hi, mid] = LINES[size];
  const p = (x: number, y: number) => y * size + x;
  const corners = [p(hi, lo), p(lo, hi), p(hi, hi), p(lo, lo)];
  const center = p(mid, mid);
  const leftRight = [p(lo, mid), p(hi, mid)];
  const topBottom = [p(mid, lo), p(mid, hi)];
  switch (n) {
    case 2:
    case 3:
    case 4:
      return corners.slice(0, n);
    case 5:
      return [...corners, center];
    case 6:
      return [...corners, ...leftRight];
    case 7:
      return [...corners, ...leftRight, center];
    case 8:
      return [...corners, ...leftRight, ...topBottom];
    case 9:
      return [...corners, ...leftRight, ...topBottom, center];
    default:
      return [];
  }
}

// Chấm hoa thị vẽ trên bàn: 19×19 đủ 9 điểm, 13×13 và 9×9 chỉ 4 góc + tâm.
export const starPoints = (size: Size) => handicapPoints(size, size === 19 ? 9 : 5);
