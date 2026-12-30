# Tiến lên miền Nam — luật dùng trong game

Chốt với chủ dự án 2026-12-30. Code: `src/games/tien-len/core/`. Test: `test/tien-len/core.test.ts`.
Dòng có dấu (*) là chỗ Claude tự chọn vì chưa chốt cụ thể, muốn đổi thì sửa ở đúng mục đó.

## 1. Trận đấu

- 2–4 người, **luôn 13 lá mỗi người**. Thiếu người thì phần bài còn lại bỏ úp, không ai biết.
- Chủ phòng chọn số ván: 5, 10, 20 hoặc 30, mặc định 10 (*). Điểm cộng dồn, được phép âm, hết số ván thì xếp hạng.

## 2. Bộ bài

- Lá: 3 nhỏ nhất … K, A, 2 (**heo**) lớn nhất. Cùng số thì bích < chuồn < rô < cơ.
- Đánh được: lẻ, đôi, sám, sảnh từ 3 lá, đôi thông từ 3 đôi, tứ quý. Sảnh và đôi thông không có heo.
- Đè: cùng loại, cùng số lá, lá lớn nhất lớn hơn.

| Hàng | Chặt được |
|---|---|
| 3 đôi thông | 1 heo |
| Tứ quý | 1 heo, đôi heo, 3 đôi thông (*) |
| 4 đôi thông | 1 heo, đôi heo, 3 đôi thông, tứ quý |

- Bỏ lượt là nghỉ tới hết vòng. Riêng 4 đôi thông: đã bỏ lượt vẫn được chặt. Máy tự hỏi lại người đó khi có bộ chặt được, mỗi bộ hỏi 1 lần (*).

## 3. Một ván

1. Ván đầu: ai có lá nhỏ nhất trong số bài đã chia thì đi trước, nước đầu phải có lá đó. Ván sau: người về nhất đi trước.
2. Ai thắng vòng thì mở vòng mới. Người đó đã hết bài thì người ngồi sau được đi.
3. **Tới trắng**: sảnh rồng (3 tới A), tứ quý heo, 5 đôi thông, 6 đôi. Hết ván ngay. Nhiều người cùng có thì tính người gần lượt đi trước nhất (*).

## 4. Điểm

| | Điểm |
|---|---|
| Nhất / nhì / ba / bét | +2 / +1 / −1 / −2 |
| 3 người (*) | +2 / +1 / −2 (bỏ hạng ba) |
| 2 người | +2 / −2 |
| Cóng: chưa đánh được lá nào khi có người về nhất | −4, nghỉ luôn. Người còn lại cuối cùng chỉ tính hạng kế tiếp, không phải bét |
| Bị chặt heo | heo đen −1, heo đỏ −2 mỗi lá, người chặt được cộng đúng số đó (*) |
| Thối heo (bét hoặc cóng còn heo trên tay) | heo đen −1, heo đỏ −2 mỗi lá, không ai được cộng (*) |
| Tới trắng (*) | mỗi người còn lại −2, người thắng được cộng tổng số đó |

## 5. Hết giờ

- Mỗi lượt 30 giây. Hết giờ: bỏ lượt, hoặc đánh lá nhỏ nhất nếu đang phải mở vòng. Lượt sau của người đó chỉ chờ 8 giây tới khi bấm lại.
- Cả ván không ai bấm gì thì trận tạm dừng, chờ có người bấm "Mở ván mới".

## 6. Chưa làm

Chặt chồng (chặt đè lên hàng thì cộng dồn tiền phạt), thối hàng (tứ quý, đôi thông), cấm về bằng heo, đền bài.
