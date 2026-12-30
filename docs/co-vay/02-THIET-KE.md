# Cờ vây — Thiết kế kỹ thuật v1 (02-THIET-KE)

Luật: `01-LUAT.md` (cùng thư mục). Phần chung 3 game cờ:
`docs/co-chung/02-THIET-KE.md` — đọc trước. File này chỉ có phần **riêng cờ
vây**. Soạn 2026-12-08, **ĐÃ DUYỆT + ĐÃ LÀM** (2026-12-08).

Cờ vây khác 2 game kia ở 3 chỗ: có **bỏ lượt**, có **giai đoạn tính điểm**
(cả 2 người cùng thao tác, không ai chạy đồng hồ), và **không có hoà**.

## 0. File

```
src/games/co-vay/
  core/
    types.ts     ← kiểu dữ liệu (mục 1)
    board.ts     ← nhóm + khí (BFS), chuỗi bàn, toạ độ hiển thị A–T
    play.ts      ← đặt quân / bỏ lượt: bắt quân, tự sát, siêu cướp
    score.ts     ← tính điểm diện tích, đánh dấu quân chết
    handicap.ts  ← điểm hoa thị + vị trí quân chấp
    rules.ts     ← object `goRules: DuelRules`
  server/room.ts ← CoVayRoom
  client/main.ts, ui.ts, style.css
test/co-vay/     ← play.test.ts, ko.test.ts, score.test.ts, handicap.test.ts
```

## 1. Kiểu dữ liệu (`core/types.ts`)

```ts
export type Stone = "b" | "w";
export type Size = 9 | 13 | 19;
export interface GoConfig { size: Size; handicap: 0 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 }

export type GoMove = { point: number } | { pass: true };      // point = y * size + x, y = 0 ở trên
export type GoCommand =
  | { type: "TOGGLE_DEAD"; point: number }                    // chạm 1 quân → cả nhóm
  | { type: "ACCEPT_SCORE" }
  | { type: "RESUME" };                                       // "Đánh tiếp"

export interface GoPos {
  size: Size;
  board: (Stone | null)[];
  turn: Stone;
  phase: "play" | "scoring" | "done";
  passes: number;                       // số lần bỏ lượt liên tiếp
  lastPasser: Stone | null;
  positions: string[];                  // chuỗi bàn mọi thế cờ đã qua (siêu cướp) — không gửi client
  captures: { b: number; w: number };   // chỉ để hiển thị
  komi: number;                         // 7.5, ván chấp 0.5
  dead: number[];                       // điểm có quân bị đánh dấu chết (giai đoạn tính điểm)
  accepted: { b: boolean; w: boolean };
  score: null | { b: number; w: number };   // có khi cả 2 đồng ý
  lastMove: GoMove | null;
}
```

- **G-10** `boardString(board)` = 1 ký tự/giao điểm (`.`, `b`, `w`). Siêu cướp =
  `positions.includes(chuỗi mới)`. Lưu thẳng chuỗi, không băm (01-LUAT §3).
- **G-11** `publicPos` bỏ `positions`. Đất và điểm tạm tính trong giai đoạn tính
  điểm do **client tự tính** bằng chính hàm của `core/score.ts` (chỉ để hiển
  thị; điểm chính thức vẫn do server tính ở G-31).

## 2. Đặt quân (`core/play.ts`)

```ts
export function group(board, size, point): { stones: number[]; liberties: number };  // BFS, KHÔNG đệ quy
export function tryPlace(pos: GoPos, point: number): { pos: GoPos } | { error: string };
```

- **G-20** `tryPlace` đúng thứ tự 01-LUAT §1.2: điểm phải trống → đặt quân →
  bắt mọi nhóm **địch kề bên** hết khí → nhóm mình hết khí thì `"Tự sát không
  được phép"` → chuỗi bàn mới đã có trong `positions` thì `"Cướp — không được
  lặp lại thế cờ cũ"` → đẩy chuỗi, đổi lượt, `passes = 0`.
- **G-21** Bỏ lượt: `passes += 1`, `lastPasser = turn`, đổi lượt, **không** đẩy
  chuỗi bàn. `passes === 2` → `phase = "scoring"` (lúc này `turn()` trả `null` →
  đồng hồ dừng, K-32 thiết kế chung).
- **G-22** Chỉ nhận `MOVE` khi `phase === "play"`.

## 3. Tính điểm (`core/score.ts`)

- **G-30** `TOGGLE_DEAD(point)`: điểm phải có quân; lấy cả nhóm (G-20 `group`);
  nhóm đang trong `dead` → bỏ ra, không thì thêm vào. **Mọi** lần đổi → cả 2
  `accepted = false`. Ai trong 2 người cũng bấm được.
- **G-31** `ACCEPT_SCORE`: đặt `accepted[color] = true`. Cả 2 cùng `true` →
  tính `score` (G-32), `phase = "done"`.
- **G-32** Điểm: bỏ quân trong `dead` khỏi bản sao bàn → mỗi vùng trống (BFS)
  chỉ giáp 1 màu → đất của màu đó → điểm = quân trên bàn + đất; Trắng `+ komi`.
- **G-33** `RESUME`: `phase = "play"`, `dead = []`, `accepted` về `false`,
  `passes = 0`, `turn` = màu **khác** `lastPasser` (01-LUAT §1.5 bước 4).
- **G-34** `outcome(pos)`: `phase === "done"` → `{ winner: điểm cao hơn, reason: "score" }`
  (kèm cách biệt trong chữ hiển thị, vd "Trắng thắng 3,5 điểm"). Không có hoà.

## 4. Quân chấp (`core/handicap.ts`)

- **G-40** Bảng điểm hoa thị + thứ tự đặt quân chấp: đúng 2 bảng trong 01-LUAT
  §1.7. `start({ size, handicap })`: đặt N quân Đen, `turn = "w"`, `komi = 0.5`;
  không chấp → `turn = "b"`, `komi = 7.5`. Thế cờ đầu (đã có quân chấp) là phần
  tử đầu tiên của `positions`.
- **G-41** `sanitizeGameConfig`: `size ∈ {9, 13, 19}`, `handicap ∈ {0, 2…9}`,
  bàn 9×9 thì `handicap ≤ 5`. Sai → `null` (khung phòng từ chối).

## 5. `goRules`

| Trường | Giá trị |
|---|---|
| `colors` | `["b", "w"]` (Đen đi trước) |
| `defaultGameConfig` | `{ size: 9, handicap: 0 }` |
| `start` | G-40 |
| `turn` | `phase === "play" ? pos.turn : null` |
| `play` | đúng lượt, `{pass}` → G-21, `{point}` → G-20 |
| `command` | G-30, G-31, G-33 — chỉ khi `phase === "scoring"` |
| `outcome` | G-34 |
| `allowsDraw` | `false` |
| `canTakeback` | `phase === "play"` |
| `publicPos` | G-11 |

**Đi lại** (K-33 thiết kế chung): dựng lại bằng `start` + `play` từng nước —
`positions`, `captures` tự đúng lại, không cần xử lý riêng.

## 6. Giao diện

- **G-60** Bàn = 1 SVG `viewBox` theo cỡ bàn: nền `#dcb35c`, `size` đường ngang +
  `size` đường dọc, chấm hoa thị (01-LUAT §1.7: 19×19 đủ 9, 13×13 và 9×9 chỉ 4
  góc + tâm). Quân là `<image href="/co-vay/stones/black.svg">` rộng 0,96 ô.
- **G-61** Trắng ở dưới (K-82): đảo `(x, y)` khi vẽ.
- **G-62** **Chạm 2 lần** (01-LUAT §2.9): chạm điểm trống hợp lệ → quân mờ hiện
  ở đó; chạm lại **đúng điểm đó** → gửi `MOVE`; chạm điểm khác → dời quân mờ.
  Client chạy `tryPlace` trên `view.pos` để biết điểm có hợp lệ (cấm tự sát) —
  riêng siêu cướp client không có `positions` nên để server báo lỗi.
- **G-63** Nước vừa đi: chấm tròn nhỏ màu ngược trên quân. Toạ độ A–T (bỏ I),
  1–19 từ dưới lên ở mép bàn.
- **G-64** Nút riêng cờ vây: **"Bỏ lượt"** (trong thanh nút trận đấu, chỉ hiện
  ở `phase === "play"`). Nút "Mời hoà" **ẩn** (`allowsDraw = false`).
- **G-65** Giai đoạn tính điểm: quân chết mờ 40%, ô vuông nhỏ màu chủ đất trên
  mỗi điểm đất, điểm tạm tính 2 bên (G-11), nút **"Đồng ý kết quả"** (có
  dấu ✓ nếu mình/đối thủ đã đồng ý) và **"Đánh tiếp"**. Chạm 1 quân = đánh dấu/
  bỏ đánh dấu cả nhóm.
- **G-66** Hiện số quân đã bắt của mỗi bên cạnh đồng hồ (chỉ để xem).
