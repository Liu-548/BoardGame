# Xì dách — luật dùng trong game

Chốt với chủ dự án 2026-12-30. Code: `src/games/xi-dach/core/`. Test: `test/xi-dach/core.test.ts`.
"Cái" = nhà cái, "con" = nhà con.

## 1. Trận đấu

- 2–8 người, mỗi người bắt đầu với **1.000 chip**. Chip chỉ là điểm, **được phép âm**, không ai bị loại.
- Chủ phòng chọn ở phòng chờ:

| Tuỳ chọn | Giá trị |
|---|---|
| Nhà cái | **Xoay vòng** (đổi cái sau 1, 2, 3 hoặc 5 ván) hoặc **Cố định** (chủ phòng làm cái suốt trận) |
| Số ván của trận | 10, 20, 30 hoặc 50, mặc định 20 |

- Hết số ván thì xếp hạng theo chip.

## 2. Tính điểm

- 2–9 theo số, 10/J/Q/K = 10.
- **A** tính 1, 10 hoặc 11 khi có 2–3 lá (máy tự chọn cách lợi nhất). **Từ 4 lá, A tính 1.**

| Bài (mạnh → yếu) | Điều kiện | Ăn |
|---|---|---|
| Xì bàng | 2 lá đầu là A-A | **x3** |
| Xì dách | 2 lá đầu là A + 10/J/Q/K | **x2** |
| Ngũ linh | 5 lá, không quá 21 | **x2** |
| Bài thường | so điểm | x1 |
| Quắc | trên 21 | thua |

Hệ số tính theo bài **người thắng**, áp dụng cả khi nhà cái thắng.
Hoà khi: cùng xì bàng, cùng xì dách, cùng ngũ linh, cùng điểm, hoặc **cùng quắc**.

## 3. Một ván

1. Mọi con đặt cược cùng lúc: 10, 20, 50 hoặc 100 (20 giây, hết giờ máy đặt lại mức ván trước).
2. Chia mỗi người 2 lá, bài úp.
   - Cái có xì bàng/xì dách → so ngay với cả bàn, hết ván.
   - Không thì con nào có xì bàng/xì dách được ăn ngay.
3. Từng con rút bài, theo thứ tự từ người ngồi sau nhà cái. **Đủ 16 điểm** (hoặc đủ 5 lá) mới được dừng. Tối đa 5 lá.
   - Con quắc thì **không bị lộ**: vẫn phải tự bấm Dừng, cái phải xét mới biết.
4. Nhà cái rút. **Đủ 15 điểm** (hoặc đủ 5 lá) mới được **xét từng người**; xét xong được rút thêm rồi xét tiếp.
   - Từ lần xét đầu tiên, bài cái lật ngửa cho cả bàn thấy.
   - Cái quắc hoặc đủ 5 lá → so luôn với mọi con chưa xét.

## 4. Hết giờ

- Mỗi lượt 30 giây. Hết giờ máy rút giúp tới khi đủ tuổi (con 16, cái 15), rồi dừng hoặc xét hết.
- Người vừa để hết giờ bị ghi "vắng": lượt sau chỉ chờ 8 giây, lúc đặt cược cả bàn không phải chờ. Bấm bất kỳ nút nào là hết "vắng".
- Cả ván không ai bấm gì thì trận tạm dừng, chờ có người bấm "Mở ván mới".

## 5. Chưa làm

Đền khi quắc quá 28 điểm, đổi cái khi có xì dách, tách đôi, nhà con xem bài nhau.
