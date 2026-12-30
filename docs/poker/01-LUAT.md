# Poker — luật dùng trong game

Kiểu chơi: **Texas Hold'em, không giới hạn cược (no-limit)**, chốt với chủ dự án 2026-12-30.
Code: `src/games/poker/core/`. Test: `test/poker/core.test.ts`.

## 1. Trận đấu

- 2–8 người, mỗi người **1.000 chip**. Chip chỉ là điểm, không dính tới tiền thật.
- Một **trận** gồm nhiều **ván**. Hết chip là bị loại, chơi tới khi **còn 1 người**.
- Hai người cùng bị loại trong 1 ván: ai vào ván nhiều chip hơn thì hạng cao hơn.
- Mù (tiền cược bắt buộc) tăng sau mỗi **5 ván**:
  10/20 → 15/30 → 25/50 → 50/100 → 75/150 → 100/200 → 150/300 → 200/400 → 300/600 → 500/1.000 (giữ mức cuối).

## 2. Một ván

1. Nút chia bài (Ⓓ) chuyển sang người kế. Người bên trái nút đặt mù nhỏ, người kế nữa đặt mù lớn.
   Khi còn 2 người, người giữ nút đặt mù nhỏ và đi trước ở vòng đầu.
2. Mỗi người 2 lá riêng, cược vòng 1.
3. Lật 3 lá chung (Flop), 1 lá (Turn), 1 lá (River). Sau mỗi lần lật có 1 vòng cược.
4. So bài: lấy 5 lá mạnh nhất trong 7 lá (2 riêng + 5 chung).

## 3. Cược

| Nút | Khi nào |
|---|---|
| Xem bài | Không ai cược thêm |
| Theo | Có người cược. Không đủ chip thì theo bằng hết số chip còn lại |
| Tố | Thêm ít nhất bằng lần tố trước (tối thiểu = mù lớn). Tất tay thì được phép thiếu |
| Bỏ bài | Chỉ khi đang có cược (không cược mà bỏ là thiệt vô ích nên game không cho) |

- Có người **tất tay thiếu mức tố**: người đã đi trong vòng chỉ được theo hoặc bỏ, không được tố lại.
- Mỗi lượt **30 giây**. Hết giờ: máy tự xem bài, không xem được thì bỏ bài. Người vừa để hết giờ bị ghi "vắng",
  lượt sau chỉ chờ 8 giây; bấm bất kỳ nút nào là hết "vắng".
- Cả ván không ai bấm gì thì trận tạm dừng, chờ có người bấm "Chia ván mới".

## 4. Thứ tự bài (mạnh → yếu)

Thùng phá sảnh (cao nhất là sảnh rồng 10-J-Q-K-A) > tứ quý > cù lũ > thùng > sảnh > sám cô > hai đôi > đôi > mậu thầu.

- A-2-3-4-5 là sảnh nhỏ nhất. Q-K-A-2-3 **không** phải sảnh.
- Cùng loại thì so hạng lá, rồi tới lá lẻ. **Không so chất.** Bằng nhau hết thì chia đều hũ.

## 5. Hũ phụ

Người tất tay chỉ tranh phần hũ mình có góp. Phần vượt quá tách thành hũ phụ cho những người còn lại tranh.
Phần cược mà không ai theo thì trả lại. Chip lẻ không chia đều được thì về người ngồi gần bên trái nút nhất.

## 6. Chưa làm

Nạp lại chip khi hết, ante, tuỳ chỉnh mức mù, chọn giấu bài khi thua lúc so bài (hiện lật hết).
