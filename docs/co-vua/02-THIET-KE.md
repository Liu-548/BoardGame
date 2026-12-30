# Cờ vua — Thiết kế kỹ thuật v1 (02-THIET-KE)

Luật: `01-LUAT.md` (cùng thư mục). Phần chung 3 game cờ (đồng hồ, hoà, xin
thua, đi lại, phòng, Sảnh): `docs/co-chung/02-THIET-KE.md` — đọc trước. File
này chỉ có phần **riêng cờ vua**. Soạn 2026-12-08, **ĐÃ DUYỆT + ĐÃ LÀM** (2026-12-08).

## 0. File

```
src/games/co-vua/
  core/
    types.ts     ← kiểu dữ liệu (mục 1)
    board.ts     ← toạ độ ô, đọc/ghi FEN (FEN chỉ để test và khởi tạo)
    moves.ts     ← sinh nước giả hợp lệ, ô bị khống chế, nước hợp lệ, đi 1 nước
    end.ts       ← kết thúc ván: chiếu hết, hết nước, lặp, 50 nước, thế cờ chết
    san.ts       ← chữ SAN cho biên bản (Nf3, O-O, exd5, e8=Q+)
    rules.ts     ← object `chessRules: DuelRules` ghép mọi thứ trên
  server/room.ts ← CoVuaRoom (khuôn mục 5 thiết kế chung)
  client/main.ts, ui.ts, style.css
test/co-vua/     ← moves.test.ts (perft), special.test.ts, end.test.ts, san.test.ts
```

## 1. Kiểu dữ liệu (`core/types.ts`)

```ts
export type Color = "w" | "b";
export type PieceType = "K" | "Q" | "R" | "B" | "N" | "P";
export interface Piece { color: Color; type: PieceType }
export type Square = number;                 // 0..63: a1 = 0, b1 = 1, …, h1 = 7, a2 = 8, …, h8 = 63

export interface ChessMove { from: Square; to: Square; promotion?: "Q" | "R" | "B" | "N" }

export interface ChessPos {
  board: (Piece | null)[];                   // 64 ô
  turn: Color;
  castling: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  ep: Square | null;                         // ô Tốt vừa đi qua (sống đúng 1 nước)
  halfmove: number;                          // nửa nước liền không đi Tốt, không ăn quân — hoà ở 100
  keys: string[];                            // khoá thế cờ sau mỗi nước (mục 3) — để đếm lặp
  san: string[];                             // biên bản SAN, song song với DuelState.moves
  lastMove: ChessMove | null;
}
```

- **V-10** `file(sq) = sq % 8`, `rank(sq) = Math.floor(sq / 8)`. Đi theo hướng
  bằng cặp `(df, dr)` rồi kiểm `0 ≤ file, rank ≤ 7` — **không** cộng thẳng số ô
  (cộng `+1` từ h-file sẽ "quấn" sang a-file hàng trên).
- **V-11** `publicPos` bỏ `keys` (chỉ server cần).

## 2. Sinh nước (`core/moves.ts`)

```ts
export function isAttacked(pos: ChessPos, sq: Square, by: Color): boolean;
export function pseudoMoves(pos: ChessPos): ChessMove[];        // chưa xét Vua bị chiếu
export function legalMoves(pos: ChessPos): ChessMove[];
export function makeMove(pos: ChessPos, m: ChessMove): ChessPos; // không kiểm hợp lệ, trả bản MỚI
export function inCheck(pos: ChessPos, color: Color): boolean;
```

- **V-20** `legalMoves` = `pseudoMoves` → `makeMove` trên bản sao → bỏ nước nếu
  Vua **người vừa đi** bị khống chế (`isAttacked`). Tự xử lý ghim, bắt tốt qua
  đường làm lộ Vua theo hàng ngang (01-LUAT §3), Vua đi vào ô bị khống chế.
- **V-21** `isAttacked(sq, by)` nhìn **ngược** từ `sq`: tia Xe/Hậu theo 4 hướng
  thẳng, tia Tượng/Hậu theo 4 hướng chéo, 8 ô Mã, 8 ô Vua, 2 ô Tốt chéo. Không
  sinh nước của đối phương — nhanh hơn và gọn hơn.
- **V-22** Nhập thành sinh trong `pseudoMoves` nhưng kiểm **đủ 5 điều kiện**
  (01-LUAT §1.3) ngay tại đó, kể cả "không đang bị chiếu" và "ô đi qua không bị
  khống chế" — vì V-20 chỉ kiểm ô đích.
- **V-23** Nước Tốt tới hàng cuối sinh **4 nước** (Q, R, B, N). Client gửi nước
  Tốt tới hàng cuối mà thiếu `promotion` → `play()` từ chối.
- **V-24** `makeMove` cập nhật: quân, ăn quân (kể cả Tốt bị bắt qua đường ở ô
  **khác** ô đích), Xe khi nhập thành, `castling` (Vua đi, Xe đi, **Xe bị ăn tại
  ô gốc**), `ep`, `halfmove`, `turn`.

## 3. Kết thúc ván (`core/end.ts`)

- **V-30 Khoá thế cờ** = vị trí quân + `turn` + `castling` + `ep` **chỉ khi**
  có nước bắt tốt qua đường hợp lệ thật (01-LUAT §3). Dạng chuỗi FEN 4 trường đầu.
- **V-31** `outcome(pos)` kiểm theo thứ tự:
  1. `legalMoves` rỗng: đang bị chiếu → bên vừa đi **thắng** `"checkmate"`; không
     → hoà `"stalemate"`.
  2. Thế cờ chết (V-32) → hoà `"insufficient"`.
  3. Khoá cuối trong `keys` xuất hiện ≥ 3 lần → hoà `"repetition"`.
  4. `halfmove >= 100` → hoà `"fifty"`.
- **V-32** Thế cờ chết = **chỉ** 4 trường hợp: K–K, K+B–K, K+N–K, K+B–K+B mà 2
  Tượng cùng màu ô (`(file + rank) % 2` bằng nhau).
- **V-33** `timeoutResult(pos, flagged)`: bên **không** hết giờ chỉ còn K, hoặc
  K + đúng 1 Tượng/Mã → `"draw"`, còn lại `"loss"`.

## 4. Biên bản (`core/san.ts`)

- **V-40** `san(posBefore, move)`: ký hiệu quân (Tốt không có), **phân biệt**
  khi 2 quân cùng loại cùng tới 1 ô (thêm cột, không được thì hàng, không được
  nữa thì cả hai), `x` khi ăn, `=Q` khi phong cấp, `O-O`/`O-O-O`, hậu tố `+`
  chiếu / `#` chiếu hết.
- **V-41** `play()` tính SAN **trước** khi đi và đẩy vào `pos.san` → client
  không phải tự tính.

## 5. `chessRules`

| Trường | Giá trị |
|---|---|
| `colors` | `["w", "b"]` |
| `defaultGameConfig` / `sanitizeGameConfig` | `{}` — cờ vua không có tuỳ chọn |
| `start` | Thế cờ khai cuộc, `keys = [khoá đầu]` |
| `turn` | `pos.turn` |
| `play` | đúng lượt → `move` phải nằm trong `legalMoves` (so `from`, `to`, `promotion`) → SAN → `makeMove` → đẩy khoá |
| `outcome` | V-31 |
| `timeoutResult` | V-33 |
| `allowsDraw` | `true` |
| `publicPos` | bỏ `keys` |

## 6. Giao diện

- **V-60** Bàn = lưới CSS 8×8 `div`, mỗi ô 1 `<img>` (`/co-vua/pieces/${color}${type}.svg`)
  hoặc rỗng. Ô sáng `#f0d9b5`, ô tối `#b58863`. Dựng 64 ô **1 lần**, mỗi lần
  nhận view chỉ đổi `src`/class.
- **V-61** Toạ độ `a–h`, `1–8` chữ nhỏ ở mép trong (đổi theo chiều xoay).
- **V-62** Đen: đảo thứ tự vẽ (ô 63 ở góc trên trái thành góc dưới phải) — K-82.
- **V-63** Chọn quân → chấm tròn ở ô đi được (ô có quân để ăn: vòng tròn rỗng).
  Tính bằng `legalMoves(view.pos)` lọc theo `from`.
- **V-64** Phong cấp: chạm ô đích → hộp 4 nút Hậu/Xe/Tượng/Mã (ảnh quân đúng
  màu), có nút huỷ.
- **V-65** Tô vàng mờ `rgba(205,210,106,.5)` 2 ô nước vừa đi; tô đỏ ô Vua bị chiếu.
- **V-66** Biên bản: bảng 2 cột (Trắng | Đen) theo số nước, cuộn tới nước mới nhất.
- **V-67** Lý do kết thúc (tiếng Việt): chiếu hết · hết nước đi (hoà) · không
  đủ quân chiếu hết (hoà) · lặp thế cờ 3 lần (hoà) · 50 nước không ăn quân /
  không đi Tốt (hoà) · hai bên đồng ý hoà · xin thua · hết giờ · hết giờ nhưng
  đối thủ không đủ quân chiếu hết (hoà).
