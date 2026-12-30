# Cờ tướng — luật cho Sảnh bài xóm

**§1 là luật cơ bản chung** (cách đi, chiếu, thắng/thua) — giống nhau ở mọi
nơi. **Luật lặp nước (chiếu dai, bắt dai…)** thì mỗi nơi một kiểu và bản quốc
tế rất phức tạp → **§2 đề xuất luật nhà đơn giản, cần chủ dự án chốt**. Chỗ nào
§2 đã chốt thì **§2 thắng**.

Soạn 2026-12-03.

---

# §1. LUẬT CƠ BẢN

## 1.1 Bàn cờ

- Quân đặt trên **giao điểm**, không đặt trong ô: **9 cột × 10 hàng** giao điểm.
- **Sông** chia đôi bàn, giữa hàng thứ 5 và thứ 6 (đếm từ mỗi phía).
- **Cung** mỗi bên: 3×3 giao điểm ở giữa 3 hàng sát mép, có 2 đường chéo.
- 2 người: **Đỏ** (ở dưới) và **Đen**. **Đỏ đi trước.**

## 1.2 Quân và xếp cờ

| Tên Việt | Chữ Hán — Đỏ | Chữ Hán — Đen | FEN | Số lượng | File ảnh |
|---|---|---|---|---|---|
| Tướng | 帥 | 將 | K | 1 | `king` |
| Sĩ | 仕 | 士 | A | 2 | `advisor` |
| Tượng | 相 | 象 | B | 2 | `elephant` |
| Xe | 俥 | 車 | R | 2 | `chariot` |
| Pháo | 炮 | 砲 | C | 2 | `cannon` |
| Mã | 傌 | 馬 | N | 2 | `horse` |
| Tốt (Binh) | 兵 | 卒 | P | 5 | `pawn` |

FEN khai cuộc (hàng đầu là phía Đen, chữ hoa = Đỏ):
`rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1`

Hàng sát mép: Xe–Mã–Tượng–Sĩ–Tướng–Sĩ–Tượng–Mã–Xe. Pháo ở hàng thứ 3 (cột 2 và
8). 5 Tốt ở hàng thứ 4, các cột 1-3-5-7-9.

## 1.3 Cách đi

Không được đi vào giao điểm có quân mình. Đi vào giao điểm có quân đối phương =
ăn quân đó.

| Quân | Đi | Bị chặn / giới hạn |
|---|---|---|
| **Tướng** | 1 bước ngang hoặc dọc | **Không ra khỏi cung** |
| **Sĩ** | 1 bước chéo | **Không ra khỏi cung** (chỉ 5 điểm đứng được) |
| **Tượng** | Đúng 2 bước chéo (đi hình chữ "điền" 田) | **Không qua sông** · bị **cản** nếu điểm giữa ("mắt tượng") có quân bất kỳ |
| **Xe** | Ngang hoặc dọc bao nhiêu bước cũng được | Không nhảy qua quân |
| **Pháo** | **Đi** như Xe (không nhảy) | **Ăn** thì phải nhảy qua **đúng 1** quân bất kỳ màu ("ngòi") rồi ăn quân đối phương đầu tiên phía sau |
| **Mã** | 1 bước thẳng rồi 1 bước chéo ra xa (chữ "nhật" 日, tối đa 8 điểm) | Bị **cản** nếu điểm thẳng kề đầu tiên có quân bất kỳ ("cản chân mã") |
| **Tốt** | **Chưa qua sông**: chỉ tiến 1 bước. **Đã qua sông**: tiến hoặc sang ngang 1 bước | **Không bao giờ lùi**. **Không phong cấp** — tới hàng cuối thì chỉ đi ngang |

## 1.4 Chiếu, lộ mặt tướng, nước hợp lệ

- Tướng bị **chiếu** = nằm trong tầm ăn của quân đối phương.
- **Lộ mặt tướng**: 2 Tướng **không được** đứng cùng cột mà giữa chúng không có
  quân nào. Nước đi tạo ra tình huống đó là **không hợp lệ** (coi như Tướng
  đang "chiếu" nhau theo cột).
- **Không được** đi nước nào để Tướng mình bị chiếu hoặc lộ mặt tướng sau nước
  đó.

## 1.5 Kết thúc ván

| Tình huống | Kết quả |
|---|---|
| **Chiếu bí** (bị chiếu, không có nước hợp lệ) | Bên chiếu **thắng** |
| **Hết nước** (không bị chiếu nhưng không có nước hợp lệ nào) | Bên hết nước **THUA** — **khác cờ vua** (cờ vua là hoà) |
| Một bên **xin thua** | Bên kia thắng |
| Hai bên **đồng ý hoà** | Hoà |
| **Hết giờ** | Bên hết giờ **thua** |
| Lặp nước, không ăn quân quá lâu | Xem §2.1, §2.2 |

---

# §2. CẦN CHỐT (luật nhà)

| # | Câu hỏi | Đề xuất | Phương án khác |
|---|---|---|---|
| **2.1** | **Chiếu dai** (một bên chiếu liên tục làm thế cờ lặp lại) | **Cấm chiếu dai:** khi cùng thế cờ xuất hiện **lần thứ 3**, nếu trong chu kỳ lặp đó **mọi nước** của một bên đều là nước chiếu còn bên kia thì không → bên chiếu dai **thua**. Ở lần lặp thứ 2 hiện cảnh báo "Bạn đang chiếu dai — lặp tiếp sẽ bị xử thua" | (B) Không xử thua mà **chặn nước đó**, buộc đổi nước khác; hết nước khác thì thua · (C) Bỏ qua, mọi lặp 3 lần đều hoà |
| **2.2** | Lặp nước kiểu khác (không ai chiếu dai, hoặc **cả hai** cùng chiếu dai) | **Hoà** khi cùng thế cờ xuất hiện lần thứ 3 | Cài luật "bắt dai/đuổi dai" kiểu Á châu — **rất khó, không đề xuất** cho bản đầu |
| **2.3** | Bao lâu không ăn quân thì hoà? | **60 nước mỗi bên** (120 lượt đi) liền không có quân bị ăn → hoà | Không có luật này (dễ thành ván vô tận) |
| 2.4 | Đồng hồ | Chủ phòng chọn: **Không giới hạn** / 10+5 / 15+10 / 20+0 (phút + giây cộng mỗi nước) | — |
| 2.5 | Chọn màu | **Ngẫu nhiên** (RNG có seed), ván sau **đổi màu** (người thua cầm Đỏ là lệ hay gặp — tuỳ chọn) | Chủ phòng chọn |
| 2.6 | Xin đi lại / mời hoà | Giống cờ vua: xin được, **đối thủ phải đồng ý** | Cấm xin đi lại |
| 2.7 | Ghi biên bản | **Kiểu Việt**: `Pháo 2 bình 5`, `Mã 8 tiến 7` (§3, mục cuối) | Toạ độ quốc tế `h2e2` |
| 2.8 | Chữ trên quân | **Phồn thể** (bộ ảnh hiện có, quen với người Việt) | Giản thể / ký hiệu hình — cần bộ ảnh khác |
| 2.9 | Rớt mạng | Như cờ vua | — |

> Đề xuất 2.1 là cách gần với lệ "chiếu dai phải đổi nước, không đổi thì xử
> thua" mà vẫn code được gọn: chỉ cần lịch sử thế cờ + cờ hiệu "nước này có
> chiếu không". Mốc 60 nước ở 2.3 là đề xuất cho bàn nhà, không lấy từ văn bản
> luật nào — chủ dự án đổi số tuỳ ý.

---

# §3. BẪY KHI CODE

- **Sinh nước hợp lệ** = sinh nước giả hợp lệ → thử đi → loại nước khiến Tướng
  mình bị chiếu **hoặc lộ mặt tướng**. Cài "lộ mặt tướng" gọn nhất bằng cách
  coi Tướng tấn công dọc cột như 1 Xe **chỉ nhắm Tướng kia**.
- **Pháo**: ngòi là quân **bất kỳ màu**; phải đúng **1** quân ở giữa. 0 quân =
  không ăn được (chỉ đi), 2 quân trở lên = không ăn được quân đó.
- **Pháo chiếu qua ngòi**: khi kiểm tra "Tướng có bị chiếu không", nhớ Pháo đối
  phương chiếu được **nhờ ngòi là quân của chính mình** — chặn chiếu Pháo bằng
  cách **rút ngòi** cũng là một cách hợp lệ (và ngược lại, chèn thêm quân).
- **Mã cản chân**: kiểm tra điểm **thẳng kề**, không phải điểm chéo. Mã đi được
  sang A không có nghĩa Mã ở A về được chỗ cũ (đường cản khác nhau) — đừng dùng
  quan hệ đối xứng khi tính "ô bị khống chế".
- **Tượng**: kiểm tra cả "mắt tượng" lẫn "không qua sông". **Sĩ, Tướng**: giới
  hạn cung **theo từng bên**.
- **Giới hạn theo toạ độ §4** (hàng 0 ở trên = phía Đen):

  | | Đỏ | Đen |
  |---|---|---|
  | Cung (Tướng, Sĩ) | hàng 7–9, cột 3–5 | hàng 0–2, cột 3–5 |
  | Tượng đứng được | hàng 5–9 | hàng 0–4 |
  | Tốt **đã qua sông** | hàng ≤ 4 | hàng ≥ 5 |
- **Hết nước = THUA** — copy logic cờ vua sẽ sai thành hoà.
- **Chiếu dai (§2.1)**: lưu cho mỗi nước 1 cờ hiệu `gaveCheck`. Khi phát hiện
  lặp lần 3, xét các nước **từ lần xuất hiện trước đó tới giờ**: bên nào
  `gaveCheck` ở **mọi** nước của mình trong đoạn đó. Một bên → bên đó thua; cả
  hai → hoà; không ai → hoà.
- **Khoá thế cờ** để đếm lặp = vị trí quân + bên tới lượt (cờ tướng không có
  quyền nhập thành / bắt tốt qua đường nên đơn giản hơn cờ vua).
- **Đồng hồ**: như cờ vua — server đặt `setAlarm()`, `core/` nhận thời điểm
  qua action.
- **Bàn bên Đen xoay 180°**: ảnh bàn `board.svg` **không có chữ** nên xoay được;
  ảnh quân **không xoay** (chữ phải luôn đứng thẳng).

### Perft — số nước đi hợp lệ đếm tới độ sâu N (đã chạy kiểm chứng 2026-12-03)

| Thế cờ | độ sâu 1 | 2 | 3 |
|---|---|---|---|
| Khai cuộc | 44 | 1 920 | 79 666 |

### Ghi biên bản kiểu Việt

Mẫu: `<Quân> <cột đi> <tiến|thoái|bình> <số>`

- **Cột** đánh số **1–9 từ PHẢI sang TRÁI theo góc nhìn của chính người đi**
  (Đỏ đếm từ phải của Đỏ, Đen đếm từ phải của Đen — tức 2 bên ngược nhau).
- **tiến** = đi về phía đối phương · **thoái** = lùi · **bình** = đi ngang.
- **Số cuối**:
  - Quân đi **thẳng** (Xe, Pháo, Tốt, Tướng) tiến/thoái → **số bước**.
  - Đi **ngang** (bình) → **cột đến**.
  - Quân đi **chéo** (Mã, Tượng, Sĩ) → luôn là **cột đến**.
- 2 quân cùng loại **cùng cột** → thay số cột bằng **trước / sau** (vd `Xe
  trước tiến 2`).

Ví dụ: `Pháo 2 bình 5` (Pháo đầu), `Mã 2 tiến 3`, `Xe 1 tiến 1`, `Tượng 3 tiến 5`.

---

# §4. MÔ HÌNH DỮ LIỆU GỢI Ý

> **Đã thay bằng `02-THIET-KE.md`** (phần đồng hồ, hoà, xin đi lại, người chơi tách sang
> `src/shared/duel/` dùng chung 3 game). Giữ lại dưới đây chỉ để tham khảo.

```ts
type Side = "red" | "black";
type PieceType = "K" | "A" | "B" | "R" | "C" | "N" | "P"; // theo chữ FEN
interface Piece { side: Side; type: PieceType }
type Point = number;              // 0..89 = row * 9 + col; row 0 = phía Đen (trên), col 0 = trái (góc nhìn Đỏ)

interface XiangqiMove { from: Point; to: Point }

interface XiangqiState {
  board: (Piece | null)[];        // 90 điểm
  turn: Side;
  noCaptureCount: number;         // lượt đi (ply) liền không ăn quân — hoà ở 120 nếu chốt 2.3
  history: { key: string; gaveCheck: boolean }[]; // mỗi nước: khoá thế cờ SAU nước + nước đó có chiếu không
  moves: XiangqiMove[];
  players: { red: string; black: string };
  clock: { red: number; black: number; incrementMs: number; turnStartedAt: number } | null;
  drawOfferBy: Side | null;
  takebackRequestBy: Side | null;
  result: null | { winner: Side | null; reason: "checkmate" | "no-moves" | "perpetual-check"
    | "repetition" | "no-capture" | "agreement" | "resign" | "timeout" };
}
```

Toạ độ trùng thứ tự FEN (hàng trên trước, trái sang phải) → đọc/ghi FEN dễ,
và khớp toạ độ ảnh bàn (`board.json`, §5).

---

# §5. ASSET

| File | Nội dung |
|---|---|
| `public/co-tuong/pieces/{red,black}_{king,advisor,elephant,chariot,cannon,horse,pawn}.svg` | 14 quân, viewBox 82×92. Tâm quân ở **(41, 46)**, đường kính ~78; phần dưới là bóng đổ |
| `public/co-tuong/board/board.svg` | Bàn không chữ, **nền trong suốt** (tô màu gỗ bằng CSS sau lưng). viewBox 509×562 |
| `public/co-tuong/board/board.json` | Toạ độ lưới: giao điểm (cột c, hàng r) ở `x = 42.5 + 53·c`, `y = 42.5 + 53·r` |
| `public/co-tuong/CREDITS.md` | Ghi công + giấy phép |

- **Quân "PlayOK 2014"** và **bàn "clean_alpha"** lấy từ kho
  [hartwork/xiangqi-setup](https://github.com/hartwork/xiangqi-setup), đều
  **CC0** (miễn phí, không bắt buộc ghi công — vẫn ghi cho đàng hoàng). Chữ là
  **đường vẽ (path)**, không phụ thuộc font máy.
- Đã sửa 2 chỗ so với bản gốc: thêm `viewBox` cho 14 quân (bản gốc thiếu nên
  co giãn trong `<img>` bị lệch); bỏ hình chữ nhật nền trắng của bàn.
- Đặt quân: `<img>` rộng ~95% một ô (`53·0.95` đơn vị viewBox), cao theo tỉ lệ
  82:92, căn tâm ảnh vào giao điểm.
- Màu nền gỗ gợi ý: `#e8c88f`.

---

# §6. THAM KHẢO

- [Cờ tướng — Wikipedia tiếng Việt](https://vi.wikipedia.org/wiki/C%E1%BB%9D_t%C6%B0%E1%BB%9Bng) — thuật ngữ, cách ghi biên bản.
- [Xiangqi — Wikipedia tiếng Anh](https://en.wikipedia.org/wiki/Xiangqi) — có phần so sánh luật lặp nước giữa các liên đoàn.
- [hartwork/xiangqi-setup](https://github.com/hartwork/xiangqi-setup) — nguồn asset, còn nhiều bộ quân/bàn CC0 khác để đổi.
