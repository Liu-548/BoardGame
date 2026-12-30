# Cờ vua — luật cho Sảnh bài xóm

**§1 là luật chuẩn quốc tế (Luật cờ vua FIDE, bản hiệu lực từ 01/01/2023)**,
viết lại ngắn gọn cho đủ để code. **§2 là các lựa chọn bàn chơi cần chủ dự án
chốt** — đã ghi sẵn phương án đề xuất. Chỗ nào §2 đã chốt khác §1 thì **§2
thắng**.

Soạn 2026-12-03.

---

# §1. LUẬT CHUẨN

## 1.1 Bàn, quân, xếp cờ

- Bàn 8×8. Cột `a`–`h` (trái → phải theo góc nhìn Trắng), hàng `1`–`8`
  (dưới → trên). Ô `a1` là ô **tối**, ô `h1` là ô **sáng**.
- 2 người: **Trắng** và **Đen**. **Trắng đi trước.**
- Mỗi bên 16 quân:

| Tên Việt | Ký hiệu (SAN) | Số lượng | Vị trí Trắng | Vị trí Đen |
|---|---|---|---|---|
| Vua | K | 1 | e1 | e8 |
| Hậu | Q | 1 | d1 | d8 |
| Xe | R | 2 | a1, h1 | a8, h8 |
| Tượng | B | 2 | c1, f1 | c8, f8 |
| Mã | N | 2 | b1, g1 | b8, g8 |
| Tốt | (không ký hiệu) | 8 | hàng 2 | hàng 7 |

FEN khai cuộc: `rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1`

## 1.2 Cách đi của từng quân

Không quân nào được đi vào ô có quân **mình**. Đi vào ô có quân **đối phương**
= ăn quân đó (nhấc ra khỏi bàn). Trừ Mã, không quân nào được **nhảy qua** quân
khác.

| Quân | Đi |
|---|---|
| Vua | 1 ô theo 8 hướng (+ nhập thành, §1.3) |
| Hậu | Bao nhiêu ô cũng được theo hàng, cột hoặc đường chéo |
| Xe | Bao nhiêu ô cũng được theo hàng hoặc cột |
| Tượng | Bao nhiêu ô cũng được theo đường chéo |
| Mã | Hình chữ L: 2 ô thẳng + 1 ô ngang (8 ô đích). **Được nhảy qua quân khác** |
| Tốt | Tiến thẳng 1 ô nếu ô đó trống. Lần đầu (đang ở hàng xuất phát) được tiến 2 ô nếu **cả 2 ô** đều trống. **Ăn chéo** 1 ô phía trước. Không bao giờ đi lùi |

## 1.3 Ba nước đặc biệt

**Nhập thành** — Vua đi 2 ô về phía 1 Xe, rồi Xe đó nhảy qua Vua sang ô sát
bên kia. Tính là 1 nước của Vua.

| | Vua | Xe |
|---|---|---|
| Nhập thành ngắn (Trắng) | e1 → g1 | h1 → f1 |
| Nhập thành dài (Trắng) | e1 → c1 | a1 → d1 |
| (Đen tương tự ở hàng 8) | | |

Chỉ được nhập thành khi **đủ cả 5 điều kiện**:

1. Vua **chưa từng đi** trong ván.
2. Xe đó **chưa từng đi** trong ván.
3. Mọi ô **giữa** Vua và Xe đều trống (nhập thành dài: cả b1, c1, d1).
4. Vua **không đang bị chiếu**.
5. Vua không **đi qua** và không **đứng vào** ô bị đối phương khống chế
   (ngắn: f1, g1 · dài: d1, c1). Ô b1 bị khống chế **không sao**, Xe bị
   khống chế cũng **không sao**.

**Bắt tốt qua đường (en passant)** — Tốt đối phương vừa tiến 2 ô và dừng **ngay
cạnh** Tốt mình (cùng hàng) → Tốt mình được ăn nó **như thể nó chỉ tiến 1 ô**:
đi chéo vào ô nó vừa đi qua, nhấc Tốt đối phương ra. **Chỉ được làm ngay nước
kế tiếp**, để sau là mất quyền.

**Phong cấp** — Tốt đi tới hàng cuối (Trắng hàng 8, Đen hàng 1) **bắt buộc**
đổi ngay thành Hậu, Xe, Tượng hoặc Mã **cùng màu** (người chơi chọn, không phụ
thuộc quân nào đã mất). Đổi là một phần của chính nước đó.

## 1.4 Chiếu và nước hợp lệ

- Vua bị **chiếu** = đang nằm trong tầm ăn của ít nhất 1 quân đối phương.
- **Không được** đi nước nào khiến (hoặc để mặc) Vua mình bị chiếu sau nước đó.
  Hai Vua vì thế không bao giờ đứng sát nhau.

## 1.5 Kết thúc ván

| Tình huống | Kết quả |
|---|---|
| **Chiếu hết** (bị chiếu và không có nước hợp lệ nào) | Bên chiếu **thắng** |
| **Hết nước** (không bị chiếu nhưng không có nước hợp lệ nào) | **Hoà** |
| **Thế cờ chết** — không bên nào có thể chiếu hết bằng bất kỳ chuỗi nước hợp lệ nào | **Hoà ngay**, tự động |
| Cùng một thế cờ xuất hiện **lần thứ 3** | Hoà nếu người chơi **đòi hoà** |
| Cùng một thế cờ xuất hiện **lần thứ 5** | **Hoà tự động** |
| **50 nước** liền (của mỗi bên, = 100 lượt đi) không bên nào đi Tốt và không có quân bị ăn | Hoà nếu người chơi **đòi hoà** |
| Như trên nhưng **75 nước** | **Hoà tự động** (trừ khi nước thứ 75 là chiếu hết) |
| Hai bên **đồng ý hoà** | Hoà |
| Một bên **xin thua** | Bên kia thắng |
| **Hết giờ** | Bên hết giờ **thua** — trừ khi đối phương không thể chiếu hết bằng bất kỳ chuỗi nước hợp lệ nào thì **hoà** |

"**Cùng thế cờ**" = cùng loại quân trên cùng ô **và** cùng bên tới lượt **và**
cùng quyền nhập thành **và** cùng khả năng bắt tốt qua đường. Theo FIDE, quyền
bắt tốt qua đường chỉ tính khi nước bắt đó **thực sự đi được** (xem §3).

---

# §2. CẦN CHỐT (luật bàn chơi)

Đây là chỗ luật chuẩn để trống hoặc là thói quen riêng mỗi nhóm. Cột "Đề xuất"
là phương án dễ code và quen với người chơi online.

| # | Câu hỏi | Đề xuất | Phương án khác |
|---|---|---|---|
| 2.1 | Lặp 3 lần / 50 nước: hoà tự động hay phải bấm "Đòi hoà"? | **Tự động hoà** ở lần lặp thứ 3 / nước thứ 50 (bỏ luôn mốc 5 lần, 75 nước) | Giữ đúng FIDE: hiện nút "Đòi hoà" khi đủ điều kiện |
| 2.2 | Thế cờ chết: kiểm tra mức nào? | Chỉ các trường hợp chắc chắn: Vua–Vua, Vua+Tượng–Vua, Vua+Mã–Vua, Vua+Tượng–Vua+Tượng (2 Tượng cùng màu ô) | Kiểm tra đầy đủ (rất khó, gần như không ai cài) |
| 2.3 | Đồng hồ | Chủ phòng chọn: **Không giới hạn** / 5+3 / 10+5 / 15+10 (phút + giây cộng mỗi nước) | Chỉ có "không giới hạn" ở bản đầu |
| 2.4 | Chọn màu | **Ngẫu nhiên** (qua RNG có seed), ván sau **đổi màu** | Chủ phòng chọn |
| 2.5 | Xin đi lại | Được xin, **đối thủ phải đồng ý**, mỗi lần lùi 1 nước của mình | Cấm hẳn |
| 2.6 | Xin hoà | Có nút "Mời hoà"; lời mời tự huỷ khi người mời đi nước tiếp | — |
| 2.7 | Phong cấp | **Luôn hỏi** chọn quân (4 nút) | Tự động lên Hậu, có tuỳ chọn tắt |
| 2.8 | Ghi biên bản | **SAN quốc tế** (`Nf3`, `O-O`, `exd5`, `e8=Q+`) — giống mọi tài liệu cờ | Đổi chữ cái sang tiếng Việt (V H X T M) |
| 2.9 | Rớt mạng | Đồng hồ **vẫn chạy** (không giới hạn thì: chờ vô hạn, người kia được bấm "Xử thắng" sau 2 phút) | — |
| 2.10 | Người xem | Cho người thứ 3+ vào xem, không đi được | Chỉ 2 người |

---

# §3. BẪY KHI CODE

- **Sinh nước hợp lệ = sinh nước "giả hợp lệ" rồi loại nước để Vua mình bị
  chiếu.** Thử đi trên bản sao → kiểm tra Vua có bị khống chế không. Đừng cố
  viết riêng logic "ghim quân" — dễ sót.
- **Bắt tốt qua đường có thể làm lộ Vua theo HÀNG NGANG** — vì 2 Tốt cùng rời
  một hàng một lúc. Ví dụ kinh điển: Vua trắng a5, Tốt trắng b5, Xe đen h5,
  Đen đi c7–c5 → `bxc6` **không hợp lệ**. Cách "thử đi rồi kiểm tra" ở trên
  tự bắt được, cách tính ghim thủ công thì không.
- **Nhập thành**: kiểm tra ô Vua **đi qua** chứ không chỉ ô đến. Nhập thành dài
  chỉ cần b1 **trống**, không cần an toàn.
- **Mất quyền nhập thành** khi: Vua đi; Xe đó đi; **Xe đó bị ăn tại ô gốc**
  (hay sót cái này — Xe bị ăn ở h1 rồi quân khác về h1 vẫn không nhập thành
  được).
- **Ô bắt tốt qua đường** chỉ lưu đúng 1 nước. Trong khoá so sánh lặp thế cờ,
  **chỉ đưa ô này vào khi thật sự có Tốt bắt được hợp lệ** — nếu không, sau
  `e2–e4` thế cờ sẽ bị coi là "khác" dù không ai bắt được, lặp 3 lần bị đếm sai.
- **Phong cấp có thể đi kèm ăn quân** (`dxe8=Q`). Kiểu nước đi phải có trường
  `promotion` riêng; thiếu trường này khi Tốt tới hàng cuối → từ chối nước.
- **Đếm 50 nước**: bộ đếm "nửa nước" reset về 0 khi đi Tốt hoặc ăn quân; hoà
  khi đạt **100**, không phải 50.
- **Hết giờ do server quyết**, không tin client. Mỗi lượt đặt `ctx.storage.setAlarm()`
  đúng thời điểm người đang đi hết giờ (quy tắc 8 CLAUDE.md). `core/` không được
  gọi `Date.now()` (quy tắc 2) → thời điểm hiện tại truyền vào qua action
  (`{ type: "MOVE", ..., at: number }`).
- **Ăn hết giờ khi đối phương chỉ còn Vua (hoặc Vua + 1 Tượng/Mã)** → hoà, không
  phải thua. Dùng lại hàm của §2.2 cho **bên chưa hết giờ**.
- **Cờ là trò thông tin công khai**, nhưng vẫn đi qua `viewFor()` (quy tắc 6) —
  chỗ để sau này lọc lời mời hoà/xin đi lại theo người xem.
- **Bàn của bên Đen xoay 180°** (Đen ở dưới). Chỉ xoay toạ độ khi vẽ, **không
  xoay ảnh quân**.
- **Có nên dùng thư viện sinh nước (vd `chess.js`, giấy phép BSD-2)?** CLAUDE.md
  yêu cầu **hỏi trước khi thêm package**. Gợi ý: tự viết (~400 dòng, đúng mục
  tiêu "học") và dùng **perft** dưới đây làm test — khớp hết là gần như chắc
  chắn đúng luật.

### Perft — số nước đi hợp lệ đếm tới độ sâu N (đã chạy kiểm chứng 2026-12-03)

| Thế cờ | độ sâu 1 | 2 | 3 | 4 |
|---|---|---|---|---|
| Khai cuộc | 20 | 400 | 8 902 | 197 281 |
| "Kiwipete" `r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1` | 48 | 2 039 | 97 862 | — |

Kiwipete có đủ nhập thành, bắt tốt qua đường, phong cấp, ghim — rất hay bắt lỗi.

---

# §4. MÔ HÌNH DỮ LIỆU GỢI Ý

> **Đã thay bằng `02-THIET-KE.md`** (phần đồng hồ, hoà, xin đi lại, người chơi tách sang
> `src/shared/duel/` dùng chung 3 game). Giữ lại dưới đây chỉ để tham khảo.

```ts
type Color = "w" | "b";
type PieceType = "K" | "Q" | "R" | "B" | "N" | "P";
interface Piece { color: Color; type: PieceType }
type Square = number;             // 0..63, a1 = 0, b1 = 1, ..., h8 = 63

interface ChessMove {
  from: Square;
  to: Square;
  promotion?: "Q" | "R" | "B" | "N";
}

interface ChessState {
  board: (Piece | null)[];        // 64 ô — mảng thuần, không Map (quy tắc 3)
  turn: Color;
  castling: { wK: boolean; wQ: boolean; bK: boolean; bQ: boolean };
  epSquare: Square | null;        // ô Tốt vừa đi qua, chỉ sống 1 nước
  halfmoveClock: number;          // cho luật 50 nước (hoà ở 100)
  fullmove: number;
  history: string[];              // khoá thế cờ (FEN 4 trường đầu) để đếm lặp
  moves: ChessMove[];             // biên bản, phục vụ xin đi lại / xem lại
  players: { w: string; b: string };
  clock: { w: number; b: number; incrementMs: number; turnStartedAt: number } | null;
  drawOfferBy: Color | null;
  takebackRequestBy: Color | null;
  result: null | { winner: Color | null; reason: "checkmate" | "stalemate" | "repetition"
    | "fifty" | "insufficient" | "agreement" | "resign" | "timeout" | "timeout-insufficient" };
}
```

Mời hoà / xin đi lại chỉ là **1 trường** chứ không cần `pending` stack: người
kia trả lời bằng action `ACCEPT_DRAW` / `DECLINE_DRAW`, mọi nước đi đều tự xoá
lời mời.

---

# §5. ASSET

| File | Nội dung |
|---|---|
| `public/co-vua/pieces/{w,b}{K,Q,R,B,N,P}.svg` | 12 quân, viewBox 45×45, nền trong suốt. Tên file = màu + ký hiệu SAN → `\`/co-vua/pieces/${color}${type}.svg\`` |
| `public/co-vua/CREDITS.md` | Ghi công + giấy phép (**bắt buộc giữ**) |

- **Bộ quân "Cburnett"** — bộ quen thuộc nhất (Wikipedia, lichess). Tác giả
  Colin M.L. Burnett. Bản gốc trên Wikimedia Commons cấp 3 giấy phép
  GFDL / BSD / GPL (chọn 1). File lấy từ kho lichess-org/lila, nơi ghi
  **GPLv2+** — xem `CREDITS.md`.
- **Bàn cờ vẽ bằng code** (64 ô `div` hoặc 1 SVG), không cần ảnh. Màu gợi ý
  kiểu gỗ: ô sáng `#f0d9b5`, ô tối `#b58863`. Đánh dấu nước vừa đi: phủ vàng
  trong suốt `rgba(205, 210, 106, 0.5)`.
- Ảnh vuông → đặt `<img>` phủ kín ô, không méo.

---

# §6. THAM KHẢO

- [Luật cờ vua FIDE (hiệu lực 01/01/2023)](https://handbook.fide.com/chapter/E012023) — nguồn chuẩn của §1.
- [Perft Results — Chess Programming Wiki](https://www.chessprogramming.org/Perft_Results) — thêm thế cờ test.
- [Cờ vua — Wikipedia tiếng Việt](https://vi.wikipedia.org/wiki/C%E1%BB%9D_vua) — thuật ngữ tiếng Việt.
