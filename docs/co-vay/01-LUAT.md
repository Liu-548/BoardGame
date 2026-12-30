# Cờ vây — luật cho Sảnh bài xóm

Cờ vây có **nhiều bộ luật** (Nhật, Trung Quốc, Hàn, AGA, New Zealand…). Cách
đặt quân và bắt quân giống hệt nhau; chỗ khác nhau là **cách tính điểm, luật
cướp (ko), có cho tự sát không, komi bao nhiêu**. **§1 viết theo hướng luật
Trung Quốc (tính điểm theo diện tích)** vì dễ code và ít tranh cãi nhất khi
chơi online. **§2 là các lựa chọn cần chủ dự án chốt.** Chỗ nào §2 đã chốt khác
§1 thì **§2 thắng**.

Soạn 2026-12-03.

---

# §1. LUẬT (đề xuất mặc định)

## 1.1 Bàn, quân, lượt

- Bàn **19×19** giao điểm (thêm 9×9 và 13×13 cho ván nhanh — §2.3).
- 2 người: **Đen** và **Trắng**. **Đen đi trước** (trừ ván chấp, §1.7).
- Mỗi lượt chọn 1 trong 2:
  - **Đặt** 1 quân của mình lên 1 giao điểm **trống**. Quân đã đặt **không
    bao giờ di chuyển**, chỉ có thể bị bắt.
  - **Bỏ lượt** (pass).

## 1.2 Nhóm, khí, bắt quân

- **Nhóm** = các quân cùng màu nối nhau theo **ngang/dọc** (chéo không tính).
- **Khí** của nhóm = các giao điểm **trống** kề ngang/dọc với nhóm.
- Đặt 1 quân xong, xử lý **đúng thứ tự**:
  1. Mọi nhóm **đối phương** hết khí → **bị bắt**, nhấc khỏi bàn.
  2. Sau đó nếu nhóm của **chính quân vừa đặt** hết khí → nước **tự sát** →
     **không hợp lệ** (§1.3).

Vì bước 1 đi trước, một nước "trông như tự sát" mà bắt được quân đối phương
(tạo ra khí mới) là **hợp lệ**.

## 1.3 Nước không hợp lệ

1. Đặt vào giao điểm đã có quân.
2. **Tự sát**: sau bước 1 ở §1.2, nhóm của quân vừa đặt vẫn hết khí.
3. **Cướp (ko) — luật siêu cướp theo vị trí**: không được đặt quân khiến **toàn
   bộ bàn cờ** (sau khi bắt quân) **giống hệt một thế đã từng xuất hiện** trong
   ván. Luật này bao hàm luật cướp thường (không được bắt lại ngay 1 quân vừa
   bắt mình) và chặn luôn các vòng lặp dài (cướp ba, cướp bốn…).

## 1.4 Kết thúc ván

- **2 lần bỏ lượt liên tiếp** (của 2 người) → dừng đặt quân, sang **giai đoạn
  đánh dấu quân chết** (§1.5).
- Hoặc: một bên **xin thua**, hoặc **hết giờ** → bên kia thắng ngay.

## 1.5 Đánh dấu quân chết

1. Cả hai người cùng thấy bàn cờ. Ai cũng được bấm vào một nhóm để **đánh dấu
   chết / bỏ đánh dấu**.
2. Mỗi khi có thay đổi đánh dấu, **cả hai** phải bấm lại "Đồng ý".
3. Cả hai cùng "Đồng ý" → quân chết được nhấc khỏi bàn (tính là tù binh của bên
   kia — luật diện tích không cần đếm tù binh, xem §1.6) → tính điểm.
4. Không thống nhất được → một trong hai bấm **"Đánh tiếp"** → quay lại đặt quân,
   lượt thuộc về người **không** bỏ lượt cuối cùng. Phải bỏ lượt 2 lần liên tiếp
   lại từ đầu mới kết thúc lần nữa.

> Với cách tính diện tích, đánh tiếp để bắt hẳn quân chết **không làm mất điểm
> của ai** — nên bất đồng thì cứ đánh tiếp cho tới khi rõ ràng.

## 1.6 Tính điểm (theo diện tích)

```
Điểm mỗi bên = số quân của mình còn trên bàn (sau khi nhấc quân chết)
             + số giao điểm trống chỉ tiếp giáp quân của mình
Trắng được cộng thêm komi = 7,5
```

- Một vùng trống (các giao điểm trống nối nhau ngang/dọc) tính cho bên nào nếu
  **mọi** quân bao quanh vùng đó **cùng màu** bên ấy. Vùng giáp cả 2 màu = **của
  chung** (không ai được).
- Komi có **0,5** → **không bao giờ hoà**.
- Bên nhiều điểm hơn thắng. Hiện kết quả kiểu "Trắng thắng 3,5 điểm".

## 1.7 Chấp quân

- Chênh trình → Đen được đặt sẵn **N quân** (N = 2…9) lên các điểm **hoa thị**
  theo bảng dưới, rồi **Trắng đi trước**.
- Ván chấp: komi = **0,5** (§2.5).

Toạ độ `(cột, hàng)` đếm từ 0 ở góc trên-trái màn hình (hàng 0 ở trên):

| Cỡ bàn | Góc | Giữa cạnh (trái/phải, trên/dưới) | Thiên nguyên (tâm) |
|---|---|---|---|
| 19×19 | (3,3) (15,3) (3,15) (15,15) | (3,9) (15,9) · (9,3) (9,15) | (9,9) |
| 13×13 | (3,3) (9,3) (3,9) (9,9) | (3,6) (9,6) · (6,3) (6,9) | (6,6) |
| 9×9 | (2,2) (6,2) (2,6) (6,6) | (2,4) (6,4) · (4,2) (4,6) | (4,4) |

Thứ tự đặt quân chấp (góc nhìn Đen, Đen ở dưới):

| N | Vị trí |
|---|---|
| 2 | trên-phải, dưới-trái |
| 3 | + dưới-phải |
| 4 | + trên-trái (đủ 4 góc) |
| 5 | 4 góc + tâm |
| 6 | 4 góc + giữa cạnh trái, giữa cạnh phải |
| 7 | như 6 + tâm |
| 8 | 4 góc + 4 giữa cạnh |
| 9 | như 8 + tâm |

Hoa thị (chấm đậm vẽ trên bàn): 19×19 vẽ đủ 9 điểm trong bảng; 13×13 và 9×9
thường chỉ vẽ **4 góc + tâm** (điểm giữa cạnh vẫn dùng để đặt quân chấp).

---

# §2. CẦN CHỐT

| # | Câu hỏi | Đề xuất | Phương án khác |
|---|---|---|---|
| **2.1** | Cách tính điểm | **Diện tích** (luật Trung Quốc) — như §1.6 | **Lãnh thổ** (luật Nhật/Hàn): đất trống + tù binh, quân sống trên bàn không tính. Quen với người học qua sách Nhật/Hàn, nhưng code khó hơn (phải đếm tù binh, xử lý seki riêng, đánh tiếp trong đất mình bị mất điểm) |
| **2.2** | Komi | **7,5** | 6,5 (đi kèm luật Nhật/Hàn) |
| 2.3 | Cỡ bàn | Chủ phòng chọn **9×9 / 13×13 / 19×19**, mặc định **9×9** (ván 10–15 phút, vừa màn hình điện thoại) | Chỉ 19×19 |
| 2.4 | Luật cướp | **Siêu cướp theo vị trí** (§1.3) | Chỉ cướp thường + giới hạn số nước để chặn vòng lặp |
| 2.5 | Chấp quân | Cho chọn 0 / 2…9 quân (9×9 tối đa 5), vị trí **cố định** theo §1.7, komi 0,5 | Đặt tự do · Thêm bù điểm cho Trắng theo số quân chấp |
| 2.6 | Tự sát | **Cấm** | Cho phép tự sát nhiều quân (luật New Zealand) — hiếm ai muốn |
| 2.7 | Đồng hồ | Chủ phòng chọn: **Không giới hạn** / **Byo-yomi** (thời gian chính + N lần × T giây, vd 10 phút + 3×30 giây) / Fischer (vd 10+5) | — |
| 2.8 | Xin đi lại | Được xin, **đối thủ đồng ý**, lùi 1 nước | Cấm |
| 2.9 | Xác nhận đặt quân trên điện thoại | **Chạm 1 lần hiện quân mờ, chạm lần 2 cùng chỗ mới đặt** (19×19 trên điện thoại rất dễ chạm nhầm) | Chạm 1 lần đặt luôn, có tuỳ chọn bật xác nhận |
| 2.10 | Gợi ý quân chết khi tính điểm | **Không** — người chơi tự đánh dấu (§1.5) | Tự đoán bằng thuật toán (khó, hay sai) |

---

# §3. BẪY KHI CODE

- **Thứ tự bắt quân**: luôn bắt quân **đối phương trước**, rồi mới kiểm tra tự
  sát (§1.2). Làm ngược → một số nước bắt quân hợp lệ bị báo là tự sát.
- **Tìm nhóm và đếm khí bằng vòng lặp + mảng hàng đợi**, không đệ quy — nhóm
  trên bàn 19×19 có thể tới hàng trăm quân.
- **Siêu cướp**: cần lịch sử **mọi** thế cờ đã qua. Lưu thẳng **chuỗi bàn cờ**
  (1 ký tự/giao điểm: `.`, `b`, `w`) cho mỗi nước — 19×19 × 300 nước ≈ 110 KB,
  vẫn dư so với giới hạn 2 MB/giá trị của Durable Object loại SQLite (loại dự
  án đang dùng, `new_sqlite_classes` trong `wrangler.jsonc`). So sánh chuỗi là
  chính xác tuyệt đối, khỏi lo mã băm trùng. **Không** gửi danh sách này cho
  client (`viewFor` bỏ đi).
- **Bỏ lượt không tạo thế cờ mới** — không đưa vào lịch sử siêu cướp, nhưng phải
  reset bộ đếm "bỏ lượt liên tiếp" khi có người đặt quân.
- **Tính điểm**: duyệt từng vùng trống (BFS), ghi lại tập màu bao quanh. Đúng 1
  màu → đất của màu đó. Seki tự xử lý đúng theo cách này (luật diện tích).
- **Đánh dấu quân chết**: bấm 1 quân → đánh dấu **cả nhóm**. Lưu danh sách nhóm
  bị đánh dấu trong state + 2 cờ `acceptedBy`. **Mọi** thay đổi đánh dấu → xoá
  cả 2 cờ đồng ý.
- **"Đánh tiếp" sau tính điểm**: xoá đánh dấu, xoá cờ đồng ý, `consecutivePasses
  = 0`, lượt về người không bỏ lượt cuối.
- **Ván chấp**: quân chấp đặt lúc `setupGame`, **Trắng đi trước**. Các quân này
  phải nằm trong lịch sử siêu cướp như thế cờ khởi đầu.
- **Byo-yomi** cần 2 trạng thái đồng hồ: còn thời gian chính / đang ở các kỳ
  byo-yomi (còn bao nhiêu kỳ). Đi xong trong 1 kỳ → kỳ đó reset về đủ T giây.
  Hết giờ vẫn do server quyết qua `setAlarm()`.
- **Toạ độ hiển thị kiểu cờ vây**: cột chữ `A`–`T` **bỏ chữ I**, hàng `1`–`19`
  **tính từ dưới lên**. Toạ độ nội bộ thì cứ `y * size + x`.
- **Thông tin công khai** nhưng vẫn qua `viewFor()` (quy tắc 6).

### Test tối thiểu nên có

- Bắt 1 quân ở góc, ở cạnh, giữa bàn; bắt nhóm lớn; bắt 2 nhóm cùng lúc.
- Tự sát 1 quân và tự sát nhóm → bị từ chối.
- "Tự sát nhưng bắt được quân" → hợp lệ.
- Cướp thường: bắt lại ngay → bị từ chối; đi chỗ khác 1 nước rồi bắt lại → hợp lệ.
- Tính điểm một bàn 9×9 kết thúc sẵn, có 1 vùng seki, đối chiếu tay.

---

# §4. MÔ HÌNH DỮ LIỆU GỢI Ý

> **Đã thay bằng `02-THIET-KE.md`** (phần đồng hồ, hoà, xin đi lại, người chơi tách sang
> `src/shared/duel/` dùng chung 3 game). Giữ lại dưới đây chỉ để tham khảo.

```ts
type Stone = "b" | "w";
type Size = 9 | 13 | 19;

type GoAction =
  | { type: "PLAY"; point: number; at: number }   // point = y * size + x
  | { type: "PASS"; at: number }
  | { type: "RESIGN"; at: number }
  | { type: "TOGGLE_DEAD"; point: number }        // bấm 1 quân → cả nhóm
  | { type: "ACCEPT_SCORE" }
  | { type: "RESUME" };

interface GoState {
  size: Size;
  board: (Stone | null)[];         // size * size
  turn: Stone;
  phase: "play" | "scoring" | "ended";
  consecutivePasses: number;
  positions: string[];             // siêu cướp — chuỗi bàn của mọi thế cờ đã qua (không gửi client)
  moves: ({ point: number } | { pass: true })[];
  captures: { b: number; w: number };  // chỉ để hiển thị (luật diện tích không dùng)
  komi: number;                    // 7.5 · ván chấp 0.5
  handicap: number;
  dead: number[];                  // các điểm có quân bị đánh dấu chết
  acceptedBy: { b: boolean; w: boolean };
  players: { b: string; w: string };
  clock: null | { /* xem §3 byo-yomi */ };
  result: null | { winner: Stone; reason: "score" | "resign" | "timeout"; margin?: number };
}
```

---

# §5. ASSET

| File | Nội dung |
|---|---|
| `public/co-vay/stones/black.svg`, `white.svg` | 2 quân, viewBox 100×100, tâm (50,50), có đổ bóng sáng nhẹ bằng gradient. **Tự vẽ cho dự án — không vướng bản quyền** |
| `public/co-vay/CREDITS.md` | Ghi chú nguồn |

- **Bàn vẽ bằng code** (1 SVG: `size` đường ngang + `size` đường dọc + chấm hoa
  thị bán kính ~4% ô). Cỡ bàn đổi được nên không dùng ảnh tĩnh.
- Màu gợi ý: nền `#dcb35c`, đường kẻ `#000` dày 1px.
- Quân: `<img>` rộng ~96% một ô, căn tâm vào giao điểm.
- Đánh dấu nước vừa đi: vòng tròn nhỏ màu ngược trên quân. Quân chết khi tính
  điểm: giảm `opacity` còn 0,4. Đất: ô vuông nhỏ màu của bên sở hữu.

---

# §6. THAM KHẢO

- [Tromp–Taylor Rules](https://tromp.github.io/go.html) — bộ luật diện tích tối giản, chuẩn cho máy tính; §1 gần như theo đó (thêm giai đoạn đánh dấu quân chết cho người chơi).
- [Chinese rules — Sensei's Library](https://senseis.xmp.net/?ChineseRules) — luật Trung Quốc và cách tính diện tích.
- [Cờ vây — Wikipedia tiếng Việt](https://vi.wikipedia.org/wiki/C%E1%BB%9D_v%C3%A2y) — thuật ngữ tiếng Việt.
