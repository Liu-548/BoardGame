// Các quyết định THUẦN của khung phòng (không đụng Cloudflare) để test bằng Vitest (04 mục T-ROOM).

export const MAX_NAME_LENGTH = 20; // D-42

export type NormalizedName = { ok: true; display: string; key: string } | { ok: false; error: string };

// D-42: trim + NFC; khoá so khớp thêm không phân biệt hoa thường.
export function normalizeName(raw: string): NormalizedName {
  const display = (typeof raw === "string" ? raw : "").normalize("NFC").trim();
  if (display.length === 0) return { ok: false, error: "Tên không được để trống" };
  if (display.length > MAX_NAME_LENGTH) return { ok: false, error: `Tên tối đa ${MAX_NAME_LENGTH} ký tự` };
  return { ok: true, display, key: display.toLowerCase() };
}

export interface Seat {
  playerId: string; // id công khai, server tự sinh
  name: string;
  token: string; // BÍ MẬT — không bao giờ ra khỏi server (D-41)
  waiting: boolean;
  heldUntil?: number; // vừa đổi từ game khác sang: giữ chỗ tới lúc này để người ngoài không chen vào trước
}

/** Khoá số người: null = vừa đủ chỗ, còn lại là câu báo cho chủ phòng. */
export function tooManyPlayers(count: number, maxPlayers: number): string | null {
  return count > maxPlayers ? `Game này tối đa ${maxPlayers} người, phòng đang có ${count}` : null;
}

/** Ghế đang chiếm chỗ. Người đã thoát ở phòng chờ thì nhả chỗ, đang chơi dở mà rớt mạng thì vẫn giữ. */
export function takenSeats(seats: Seat[], connectedIds: ReadonlySet<string>, active: boolean, now: number): Set<string> {
  const taken = seats.filter((s) => connectedIds.has(s.playerId) || (active && !s.waiting) || now < (s.heldUntil ?? 0));
  return new Set(taken.map((s) => s.playerId));
}

export type JoinDecision =
  | { kind: "reclaim"; playerId: string }
  | { kind: "takeover"; playerId: string }
  | { kind: "new_seat"; display: string }
  | { kind: "wait_next_game"; display: string }
  | { kind: "reject"; reason: string };

// D-43. `connectedIds`: các playerId đang kết nối. `taken`: xem takenSeats().
export function decideJoin(
  seats: Seat[],
  connectedIds: ReadonlySet<string>,
  taken: ReadonlySet<string>,
  inGame: boolean,
  rawName: string,
  token: string,
  maxPlayers: number,
): JoinDecision {
  const name = normalizeName(rawName);
  if (!name.ok) return { kind: "reject", reason: name.error };
  const full = { kind: "reject", reason: `Phòng đã đầy (tối đa ${maxPlayers} người)` } as const;
  const isFull = taken.size >= maxPlayers;
  const seat = seats.find((s) => normalizeName(s.name).ok && (normalizeName(s.name) as { key: string }).key === name.key);
  if (seat) {
    if (isFull && !taken.has(seat.playerId)) return full; // đã thoát, chỗ có người khác ngồi
    if (seat.token === token) return { kind: "reclaim", playerId: seat.playerId }; // D-43.1
    if (connectedIds.has(seat.playerId)) return { kind: "reject", reason: "Tên đã có người dùng" }; // D-43.2
    return { kind: "takeover", playerId: seat.playerId }; // đổi máy
  }
  if (isFull) return full; // kể cả khi đang chơi: người chờ trận sau cũng tính
  if (inGame) return { kind: "wait_next_game", display: name.display }; // D-43.3
  return { kind: "new_seat", display: name.display };
}

/** Có nhận được nhóm `incoming` đang đổi từ game khác sang phòng này không. Trả lý do từ chối, null = nhận. */
export function rejectImport(seats: Seat[], connectedIds: ReadonlySet<string>, incoming: Seat[], maxPlayers: number): string | null {
  const tooMany = tooManyPlayers(incoming.length, maxPlayers);
  if (tooMany) return tooMany;
  const tokens = new Set(incoming.map((s) => s.token));
  const strangers = seats.some((s) => connectedIds.has(s.playerId) && !tokens.has(s.token));
  return strangers ? "Mã phòng này đang có nhóm khác dùng ở game đó" : null;
}

// D-30: băm FNV-1a 32-bit của JSON — chỉ để so "view có đổi không", không cần mật mã.
export function viewHash(view: unknown): string {
  const text = JSON.stringify(view);
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16);
}

// D-46: chủ phòng = người vào sớm nhất còn kết nối.
export function pickOwner(joinOrder: string[], connectedIds: ReadonlySet<string>): string | null {
  return joinOrder.find((id) => connectedIds.has(id)) ?? null;
}
