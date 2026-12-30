# Cờ tướng — Thiết kế kỹ thuật v1 (02-THIET-KE)

Luật: `01-LUAT.md` (cùng thư mục). Phần chung 3 game cờ:
`docs/co-chung/02-THIET-KE.md` — đọc trước. File này chỉ có phần **riêng cờ
tướng**. Soạn 2026-12-08, **ĐÃ DUYỆT + ĐÃ LÀM** (2026-12-08).

## 0. File

```
src/games/co-tuong/
  core/
    types.ts     ← kiểu dữ liệu (mục 1)
    board.ts     ← toạ độ điểm, cung/sông theo từng bên, đọc/ghi FEN
    moves.ts     ← sinh nước, Tướng bị chiếu (kể cả lộ mặt tướng), nước hợp lệ, đi 1 nước
    end.ts       ← kết thúc: chiếu bí, hết nước (THUA), chiếu dai, lặp, 60 nước không ăn quân
    notation.ts  ← chữ biên bản kiểu Việt ("Pháo 2 bình 5")
    rules.ts     ← object `xiangqiRules: DuelRules`
  server/room.ts ← CoTuongRoom
  client/main.ts, ui.ts, style.css
test/co-tuong/   ← moves.test.ts (perft + từng quân), end.test.ts, notation.test.ts
```

## 1. Kiểu dữ liệu (`core/types.ts`)

```ts
export type Side = "red" | "black";
export type PieceType = "K" | "A" | "B" | "R" | "C" | "N" | "P";  // chữ FEN
export interface Piece { side: Side; type: PieceType }
export type Point = number;              // 0..89 = row * 9 + col; row 0 = phía Đen (trên), col 0 = trái (góc nhìn Đỏ)

export interface XiangqiMove { from: Point; to: Point }

export interface XiangqiPos {
  board: (Piece | null)[];               // 90 điểm
  turn: Side;
  noCapture: number;                     // nửa nước liền không ăn quân — hoà ở 120 (01-LUAT §2.3)
  history: { key: string; gaveCheck: boolean }[];  // sau mỗi nước: khoá thế cờ + nước đó có chiếu không
  notation: string[];                    // biên bản kiểu Việt, song song DuelState.moves
  lastMove: XiangqiMove | null;
}
```

- **T-10** Toạ độ trùng thứ tự FEN và trùng toạ độ ảnh `public/co-tuong/board/board.json`
  (`x = 42.5 + 53·col`, `y = 42.5 + 53·row`).
- **T-11** Bảng giới hạn theo bên (cung, đất Tượng, Tốt qua sông) lấy đúng bảng
  trong 01-LUAT §3 — viết thành 3 hàm `inPalace(side, p)`, `ownHalf(side, p)`,
  `crossedRiver(side, p)`.
- **T-12** `publicPos` bỏ `history` (nhưng gửi kèm `inCheck: boolean` để client
  tô đỏ Tướng — xem T-31).

## 2. Sinh nước (`core/moves.ts`)

```ts
export function pseudoMoves(pos: XiangqiPos): XiangqiMove[];
export function inCheck(pos: XiangqiPos, side: Side): boolean;   // kể cả lộ mặt tướng
export function legalMoves(pos: XiangqiPos): XiangqiMove[];
export function makeMove(pos: XiangqiPos, m: XiangqiMove): XiangqiPos;
```

- **T-20** `legalMoves` = `pseudoMoves` → `makeMove` → bỏ nếu `inCheck(người vừa đi)`.
- **T-21** `inCheck(side)` = **lộ mặt tướng** HOẶC có nước giả hợp lệ của địch
  (`pieceMoves`) ăn được Tướng. Cách này gọn và ít lỗi hơn tự "nhìn ngược" từng
  loại quân; perft độ sâu 3 (79 666) vẫn chạy dưới 1 giây. Danh sách dưới đây là
  các trường hợp test phải phủ:
  - Xe: tia thẳng tới quân đầu tiên.
  - Pháo: tia thẳng, bỏ qua **đúng 1** quân (ngòi), quân **tiếp theo** là Pháo địch.
  - Mã: 8 điểm, **chân cản nằm cạnh Mã chứ không cạnh Tướng** — kiểm điểm kề Mã
    theo hướng đi thẳng của Mã (01-LUAT §3 "đừng dùng quan hệ đối xứng").
  - Tốt địch: điểm phía trước Tướng (theo hướng Tốt địch tiến) và 2 bên ngang
    (Tốt địch nào đứng ngang cũng đã qua sông vì đã vào cung mình).
  - **Lộ mặt tướng**: tia dọc từ Tướng gặp quân đầu tiên là Tướng địch.
- **T-22** Đi nước: Tượng kiểm mắt + `ownHalf`; Sĩ, Tướng kiểm `inPalace`; Mã
  kiểm chân; Pháo phân biệt đi (không ngòi) / ăn (đúng 1 ngòi); Tốt kiểm
  `crossedRiver` mới được đi ngang.

## 3. Kết thúc ván (`core/end.ts`)

- **T-30 Khoá thế cờ** = chuỗi FEN phần quân + `turn`.
- **T-31** `play()` sau khi đi: tính `gaveCheck = inCheck(pos, bên kia)` rồi đẩy
  `{ key, gaveCheck }` vào `history`.
- **T-32** `outcome(pos)` theo thứ tự:
  1. `legalMoves` rỗng → bên vừa đi **thắng** (`"checkmate"` nếu đang bị chiếu,
     `"no-moves"` nếu không — **cả hai đều là thua**, 01-LUAT §1.5).
  2. Khoá cuối xuất hiện lần thứ 3 → **chiếu dai** (T-33).
  3. `noCapture >= 120` → hoà `"no-capture"`.
- **T-33 Chiếu dai**: lấy vị trí lần xuất hiện **thứ 2** của khoá cuối trong
  `history` tới hết mảng (1 chu kỳ lặp). Với mỗi bên, xét **các nước của bên
  đó** trong đoạn: `gaveCheck` ở **mọi** nước → bên đó "chiếu dai".
  - Đúng 1 bên chiếu dai → bên đó **thua** `"perpetual-check"`.
  - Không ai / cả hai → **hoà** `"repetition"`.
- **T-34** Cảnh báo ở lần lặp 2 (01-LUAT §2.1): `publicPos` gửi thêm
  `perpetualWarning: Side | null` — tính như T-33 nhưng ở lần xuất hiện **thứ
  2**. Client hiện băng vàng cho đúng bên đó.

## 4. Biên bản (`core/notation.ts`)

- **T-40** `notate(posBefore, move)` theo 01-LUAT §3 "Ghi biên bản kiểu Việt":
  tên quân tiếng Việt, cột 1–9 đếm từ **phải của người đi**, tiến/thoái/bình,
  số cuối là số bước (đi thẳng) hoặc cột đến (đi ngang, đi chéo). 2 quân cùng
  loại cùng cột → "trước/sau" thay số cột.
  - shortcut v1: 3 Tốt trở lên cùng cột (rất hiếm) ghi "trước/giữa/sau" chỉ đủ
    cho 3 quân — 4–5 Tốt cùng cột ghi theo số cột như thường.

## 5. `xiangqiRules`

| Trường | Giá trị |
|---|---|
| `colors` | `["red", "black"]` |
| `defaultGameConfig` / `sanitizeGameConfig` | `{}` |
| `start` | FEN khai cuộc 01-LUAT §1.2 |
| `play` | đúng lượt → nằm trong `legalMoves` → `notate` → `makeMove` → T-31 |
| `outcome` | T-32 |
| `allowsDraw` | `true` |
| `publicPos` | bỏ `history`, thêm `inCheck`, `perpetualWarning` |

## 6. Giao diện

- **T-60** Khung bàn giữ tỉ lệ 509:562 (`aspect-ratio`), nền `#e8c88f`, ảnh
  `/co-tuong/board/board.svg` phủ kín. Quân là `<img>` đặt `position: absolute`
  theo **phần trăm**: `left = (42.5 + 53·c) / 509`, `top = (42.5 + 53·r) / 562`,
  rộng `53·0.95 / 509`, căn tâm bằng `translate(-50%, -50%)` — co giãn theo màn
  hình mà không tính lại pixel.
- **T-61** Đen ở dưới: đổi `(c, r)` thành `(8 − c, 9 − r)` khi vẽ, **xoay ảnh
  bàn 180°** (bàn không có chữ), ảnh quân giữ nguyên.
- **T-62** 90 điểm chạm trong suốt phủ lên giao điểm (để chạm được cả điểm
  trống). Chọn quân → chấm tròn ở điểm đi được.
- **T-63** Tô nước vừa đi (vòng mờ ở điểm đi và điểm đến); `inCheck` → vòng đỏ
  quanh Tướng; `perpetualWarning` → băng vàng "Bạn đang chiếu dai — lặp tiếp sẽ
  bị xử thua".
- **T-64** Biên bản: danh sách 2 cột (Đỏ | Đen), chữ kiểu Việt.
- **T-65** Lý do kết thúc: chiếu bí · hết nước đi (thua) · chiếu dai (thua) ·
  lặp thế cờ (hoà) · 60 nước không ăn quân (hoà) · đồng ý hoà · xin thua · hết giờ.
