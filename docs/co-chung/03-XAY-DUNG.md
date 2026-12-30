# Cờ vua · Cờ tướng · Cờ vây — Kế hoạch xây dựng v1 (03-XAY-DUNG)

> **Dành cho AI đọc.** Làm **đúng thứ tự**, **mỗi lần 1 việc** (CLAUDE.md). Xong
> 1 việc → báo chủ dự án, chờ "tiếp" rồi mới sang việc sau.
> Luật: `docs/<game>/01-LUAT.md`. Thiết kế: `docs/co-chung/02-THIET-KE.md` (K-xx)
> + `docs/<game>/02-THIET-KE.md` (V-xx cờ vua, T-xx cờ tướng, G-xx cờ vây).
> **Trạng thái: C1–C3, V1–V5, T1–T5, G1–G6 ĐÃ XONG (2026-12-08)**, chủ dự án giao AI tự duyệt. Còn lại: V6/T6/G7 = chủ dự án tự chơi thử rồi đồng ý merge (CLAUDE.md quy trình nhánh 3).

## Quy ước chung cho mọi việc

1. Luật + thiết kế đã duyệt coi như "cách tiếp cận đã được đồng ý" cho `core/`.
   Chỉ cần nêu 2–3 dòng sẽ làm gì. **Phải dừng và hỏi** nếu: gặp tình huống luật
   không ghi, muốn lệch khỏi 02, hoặc muốn thêm package.
2. **Nhánh** (CLAUDE.md "Quy trình nhánh git"): C1–C3 trên `feature/co-chung`;
   mỗi game trên `feature/co-vua` / `feature/co-tuong` / `feature/co-vay`, tạo từ
   `main` **sau khi** `feature/co-chung` đã merge. Kiểm tra đang ở nhánh nào
   trước khi bắt đầu.
3. **Xong** = `npm run typecheck` + `npm test` đều pass, test của việc đó đã viết
   và pass, test game cũ không đỏ.
4. Comment tiếng Việt, tên biến tiếng Anh, dẫn mã trong comment ở chỗ cài luật
   (vd `// V-22: nhập thành kiểm đủ 5 điều kiện`).
5. Cuối mỗi việc: 1 mục `CHANGELOG.md`, cập nhật dòng của game đó trong "Trạng
   thái hiện tại" của `CLAUDE.md`. **Không** tự commit/deploy trừ khi chủ dự án bảo.
   Commit **không** ghi công AI (CLAUDE.md quy tắc nhánh 5).

## Danh sách việc

| Việc | Nội dung | File chính | Phụ thuộc | Test phải pass |
|---|---|---|---|---|
| **C1** | Kiểu chung, đồng hồ, `reduceDuel` | `src/shared/duel/types.ts`, `clock.ts`, `reduce.ts` | — | T-DUEL |
| **C2** | `makeDuelAdapter` | `src/shared/duel/adapter.ts` | C1 | T-ADAPT |
| **C3** | Client chung: đồng hồ, thanh nút trận đấu, băng kết quả | `src/shared/duel/client/*` | C2 | (kiểm cùng V5) |
| **V1** | Cờ vua: kiểu, FEN, sinh nước | `co-vua/core/types.ts`, `board.ts`, `moves.ts` | C1 | T-VUA-PERFT, T-VUA-SPECIAL |
| **V2** | Cờ vua: kết thúc ván, SAN, `chessRules` | `core/end.ts`, `san.ts`, `rules.ts` | V1 | T-VUA-END, T-VUA-SAN, T-VUA-DUEL |
| **V3** | Cờ vua: server + định tuyến + wrangler (migration **v4**) | `co-vua/server/room.ts`, `server/index.ts`, `wrangler.jsonc` | V2, C2 | M-ROOM |
| **V4** | Cờ vua: client — form, phòng chờ, bàn cờ, phong cấp | `co-vua/client/*` | V3, C3 | M-VUA |
| **V5** | Cờ vua: thẻ Sảnh, `main.ts`, link mời | `hub/ui.ts`, `main.ts`, `shared/invite.ts` | V4 | M-HUB |
| **V6** | Cờ vua: chạy đủ kịch bản tay, sửa lỗi, xin merge | — | V5 | Tất cả M-* cờ vua |
| **T1** | Cờ tướng: kiểu, FEN, sinh nước | `co-tuong/core/types.ts`, `board.ts`, `moves.ts` | C1 | T-TUONG-PERFT, T-TUONG-PIECE |
| **T2** | Cờ tướng: kết thúc (hết nước thua, chiếu dai), biên bản Việt, `xiangqiRules` | `core/end.ts`, `notation.ts`, `rules.ts` | T1 | T-TUONG-END, T-TUONG-NOTE |
| **T3** | Cờ tướng: server + định tuyến + wrangler (migration **v5**) | như V3 | T2, C2 | M-ROOM |
| **T4** | Cờ tướng: client (ảnh bàn + quân theo phần trăm) | `co-tuong/client/*` | T3, C3 | M-TUONG |
| **T5** | Cờ tướng: thẻ Sảnh, `main.ts`, link mời | như V5 | T4 | M-HUB |
| **T6** | Cờ tướng: kịch bản tay, xin merge | — | T5 | Tất cả M-* cờ tướng |
| **G1** | Cờ vây: kiểu, nhóm/khí, đặt quân, bỏ lượt, siêu cướp | `co-vay/core/types.ts`, `board.ts`, `play.ts` | C1 | T-VAY-PLAY, T-VAY-KO |
| **G2** | Cờ vây: đánh dấu quân chết, tính điểm, quân chấp, `goRules` | `core/score.ts`, `handicap.ts`, `rules.ts` | G1 | T-VAY-SCORE, T-VAY-HANDI, T-VAY-DUEL |
| **G3** | Cờ vây: server + định tuyến + wrangler (migration **v6**) | như V3 | G2, C2 | M-ROOM |
| **G4** | Cờ vây: client — bàn SVG, chạm 2 lần, tuỳ chọn cỡ bàn/chấp ở phòng chờ | `co-vay/client/*` | G3, C3 | M-VAY |
| **G5** | Cờ vây: giao diện giai đoạn tính điểm | `co-vay/client/ui.ts` | G4 | M-VAY-SCORE |
| **G6** | Cờ vây: thẻ Sảnh, `main.ts`, link mời | như V5 | G5 | M-HUB |
| **G7** | Cờ vây: kịch bản tay, xin merge | — | G6 | Tất cả M-* cờ vây |

Thứ tự 3 game: **cờ vua → cờ tướng → cờ vây** (cờ vua có số perft chuẩn nhất
để kiểm khung chung; cờ vây có giai đoạn tính điểm khác 2 game kia nên làm
cuối). Số migration theo đúng thứ tự merge vào `main` (K-70) — đổi thứ tự game
thì đổi số.

## Chi tiết từng việc

### C1 — Kiểu chung, đồng hồ, `reduceDuel`
- Đúng kiểu ở 02 chung mục 1–3. `reduceDuel` **không sửa** state truyền vào
  (sao chép nông các trường bị đổi).
- Test dùng 1 **game giả** trong file test (`test/duel/fake-rules.ts`): bàn là 1
  số, nước đi là `+1`, đủ 5 nước thì bên vừa đi thắng — đủ để kiểm đồng hồ, hoà,
  đi lại mà không phụ thuộc game thật.

### C2 — `makeDuelAdapter`
- Đúng bảng 02 chung mục 5. Chia màu bằng `seed % 2`.
- `sanitizeConfig` từ chối mọi `time` ngoài danh sách 02 chung mục 10.

### C3 — Client chung
- `renderClocks(view, serverNow)`: trả 2 phần tử đồng hồ + hàm `tick()` chỉ sửa
  `textContent` (K-44). Dưới 10 giây hiện thêm 1/10 giây và đổi màu đỏ.
- `renderDuelBar(view, send)`: Xin thua (hỏi xác nhận 1 lần), Mời hoà (ẩn nếu
  `allowsDraw` false — lấy từ view), Xin đi lại, băng hỏi/đáp K-85, băng kết
  quả K-86. CSS dùng biến màu của `src/shared/style.css`.

### V1–V2, T1–T2, G1–G2 — `core/`
- Làm đúng các mục V-/T-/G- của 02 game đó. Mỗi hàm xuất ra có test.
- Cờ vua/tướng: viết **perft trước**, rồi mới viết sinh nước cho tới khi khớp.

### V3, T3, G3 — Server
- `server/room.ts` khuôn 02 chung mục 5. Sửa `server/index.ts`, `wrangler.jsonc`
  đúng 02 chung mục 7 (nhớ khai **cả** `env.beta`).
- Kiểm bằng `wrangler dev` + 2 tab: vào phòng, bắt đầu, đi 1 nước, thấy ở tab kia.

### V4, T4, G4 — Client
- Chép khuôn `src/games/cau-ca/client/main.ts` (form → phòng chờ → ván, phiên
  `sessionStorage`, khoá riêng: `cv:`/`ct:`/`cvay:`). Bàn cờ theo mục 6 của 02 game.

### V5, T5, G5/G6 — Sảnh
- Đúng 02 chung mục 7: `HubGameId`, thẻ `GAMES`, `onSelectGame`, link mời,
  `resume…`. Thẻ để `locked: false` chỉ khi game đó đã qua kịch bản tay.

## Kiểm thử tự động (Vitest)

| Mã | Nội dung |
|---|---|
| **T-DUEL** | Đi đúng/sai lượt · người lạ bị từ chối · giờ trừ đúng + cộng `incMs` · TIME_UP sớm bị bỏ qua · TIME_UP đúng hạn → thua · `timeoutResult` "draw" → hoà · đi 1 nước xoá lời mời hoà/đi lại · mời hoà khi đối thủ đang mời = đồng ý · chỉ người kia trả lời được · đi lại 1 nước (đối thủ chưa đi) và 2 nước (đối thủ đã đi) → thế cờ = chơi lại từ đầu · `canTakeback` false → từ chối · xin thua ngoài lượt · ván xong thì mọi action lỗi · `reduceDuel` không sửa state đầu vào |
| **T-ADAPT** | `sanitizeConfig` từ chối `time` lạ · `setup` với 2 seed chẵn/lẻ chia màu khác nhau · `deadline` = null khi không giới hạn / đang dừng / hết ván · `viewFor` không chứa lịch sử nặng |
| **T-VUA-PERFT** | Khai cuộc độ sâu 1–4: 20 / 400 / 8 902 / 197 281. Kiwipete độ sâu 1–3: 48 / 2 039 / 97 862 (01-LUAT §3) |
| **T-VUA-SPECIAL** | Nhập thành bị chặn khi: đang chiếu, ô đi qua bị khống chế, Xe đã đi, Xe bị ăn ở ô gốc · nhập thành dài khi b1 bị khống chế vẫn được · bắt tốt qua đường đúng 1 nước · bắt tốt qua đường làm lộ Vua theo hàng → cấm · phong cấp đủ 4 quân, thiếu `promotion` → từ chối |
| **T-VUA-END** | Chiếu hết (Fool's mate) · hết nước (hoà) · 4 thế cờ chết + 1 thế "gần giống" nhưng không chết (K+2N–K) · lặp 3 lần → hoà, và sau `e2-e4` lặp không bị đếm sai vì ô bắt tốt (V-30) · 100 nửa nước → hoà · hết giờ khi đối thủ chỉ còn K+N → hoà |
| **T-VUA-SAN** | `Nf3`, `exd5`, `O-O`, `O-O-O`, `e8=Q+`, phân biệt `Nbd2`/`R1e2`, `#` |
| **T-VUA-DUEL** | Chơi 1 ván ngắn qua `reduceDuel` + `chessRules`, đi lại 2 nước giữa ván rồi đi tiếp |
| **T-TUONG-PERFT** | Khai cuộc độ sâu 1–3: 44 / 1 920 / 79 666 |
| **T-TUONG-PIECE** | Mỗi quân: đi đúng, bị cản (Mã chân, Tượng mắt), không qua sông (Tượng), không ra khỏi cung (Sĩ, Tướng), Tốt qua sông mới đi ngang, Pháo ăn qua đúng 1 ngòi · lộ mặt tướng → cấm · chặn chiếu Pháo bằng cách rút ngòi |
| **T-TUONG-END** | Chiếu bí · **hết nước mà không bị chiếu → thua** · chiếu dai 1 bên → bên đó thua · cả 2 cùng chiếu dai → hoà · lặp không chiếu → hoà · cảnh báo ở lần lặp 2 · 120 nửa nước không ăn quân → hoà |
| **T-TUONG-NOTE** | `Pháo 2 bình 5`, `Mã 2 tiến 3`, `Xe 1 tiến 1`, `Tượng 3 tiến 5`, nước của Đen đếm cột từ phải của Đen, `Xe trước tiến 2` |
| **T-VAY-PLAY** | Bắt 1 quân ở góc/cạnh/giữa · bắt nhóm lớn · bắt 2 nhóm cùng lúc · tự sát 1 quân và nhóm → từ chối · "tự sát nhưng bắt được" → hợp lệ · đặt vào điểm có quân → từ chối · 2 lần bỏ lượt → tính điểm, `turn()` null |
| **T-VAY-KO** | Bắt lại ngay trong cướp → từ chối · đi chỗ khác 1 nước rồi bắt lại → được · 1 thế lặp dài hơn (siêu cướp) → từ chối |
| **T-VAY-SCORE** | Bàn 9×9 kết thúc sẵn, đối chiếu tay · có 1 vùng seki · đánh dấu 1 quân → cả nhóm · đổi đánh dấu xoá cả 2 đồng ý · Đánh tiếp → lượt đúng người, cần 2 lần bỏ lượt mới · Trắng thắng ,5 điểm nhờ komi |
| **T-VAY-HANDI** | Đúng vị trí N = 2…9 trên 19×19, N = 2…5 trên 9×9 · Trắng đi trước, komi 0,5 · 9×9 chấp 6 → `sanitizeGameConfig` null |
| **T-VAY-DUEL** | Ván 9×9 ngắn qua `reduceDuel` + `goRules`: đồng hồ dừng khi tính điểm, chạy lại khi Đánh tiếp · không xin đi lại được khi đang tính điểm · không có nút hoà |

## Kiểm thử tay (trình duyệt thật — máy tính **và** điện thoại)

| Mã | Kịch bản |
|---|---|
| **M-ROOM** | 2 tab: tạo phòng, vào bằng mã, chủ phòng đổi đồng hồ → tab kia thấy · người thứ 3 bị "Phòng đã đầy" · F5 giữa ván vào lại đúng chỗ, đồng hồ đúng · tắt mạng 30 giây rồi bật lại → tiếp tục được |
| **M-HUB** | Thẻ ở Sảnh mở đúng game · link mời mở thẳng form có sẵn mã · Bang!, Ma Sói, Câu cá vẫn vào được như cũ |
| **M-VUA** | Đen thấy bàn xoay ngược · chấm nước đi đúng · nhập thành 2 phía · phong cấp chọn Mã · chiếu → Vua tô đỏ · chiếu hết → băng kết quả · hết giờ 5+3 · mời hoà / từ chối / đồng ý · xin đi lại · điện thoại dọc: bàn vừa màn hình, chạm đúng ô |
| **M-TUONG** | Đen thấy bàn xoay, chữ trên quân vẫn đứng thẳng · quân nằm đúng giao điểm ở mọi cỡ màn hình · cản Mã, mắt Tượng · lộ mặt tướng bị cấm · chiếu dai → cảnh báo vàng rồi xử thua · biên bản kiểu Việt đúng |
| **M-VAY** | 9×9, 13×13, 19×19 vẽ đúng hoa thị · chạm 2 lần mới đặt (điện thoại 19×19) · bắt quân, cướp bị chặn · chấp 4 quân trên 19×19 → Trắng đi trước · nút Bỏ lượt, không có nút hoà |
| **M-VAY-SCORE** | 2 lần bỏ lượt → đồng hồ dừng · đánh dấu nhóm chết ở 1 tab, tab kia thấy ngay · đổi đánh dấu → mất dấu đồng ý · Đánh tiếp → chơi tiếp đúng lượt · cả 2 đồng ý → "Trắng thắng x,5 điểm" |

## Kết quả (2026-12-08)

| Hạng mục | Kết quả |
|---|---|
| `npm run typecheck` | sạch |
| `npm test` | 998 test pass (938 cũ + 60 mới: `test/duel` 14, `test/co-vua` 17, `test/co-tuong` 15, `test/co-vay` 14) |
| Perft | cờ vua 20/400/8 902/197 281 + Kiwipete 48/2 039/97 862; cờ tướng 44/1 920/79 666 — khớp |
| Bot qua server thật (`test/co-chung/bot-live.test.ts`) | 2 bot WebSocket vào `wrangler dev`, đánh nước ngẫu nhiên hợp lệ tới hết ván: cờ vua 3 ván, cờ tướng 3 ván, cờ vây 9×9 chấp 2 (có Đánh tiếp, đánh dấu quân chết) + 19×19. Kiểm luôn: người thứ 3 bị từ chối, người không phải chủ không sửa cấu hình, cấu hình sai bị từ chối, đi sai lượt / nước sai / giả mạo người khác / gửi TIME_UP đều bị chặn, mời hoà – từ chối, xin đi lại – đồng ý, rớt mạng nối lại đúng ghế, ván mới sau khi hết ván, 2 máy luôn thấy y hệt nhau |
| Trình duyệt thật (`test/co-chung/ui-browser.py`) | Máy tính 1280×800 + điện thoại 390×844 (cảm ứng) + điện thoại ngang 844×390, chạm trên giao diện thật: Sảnh có 3 thẻ, link mời, phòng chờ, bàn xoay cho bên dưới, chấm nước đi, mời hoà / xin đi lại, chiếu hết (Fool's mate), F5 vào lại đúng ván, cờ tướng chiếu có vòng đỏ + xin thua, cờ vây 19×19 chấp 4 + chạm 2 lần + bỏ lượt + tính điểm. Không lỗi JavaScript (chỉ 1 lỗi 404 `favicon.ico` có từ trước, trang chưa có favicon) |

Chạy lại:

```
npx vite build
npx wrangler dev --port 8787 --persist-to <thư mục NGOÀI dự án>
# cửa sổ khác:
BOT_SERVER=localhost:8787 npx vitest run test/co-chung/bot-live.test.ts     # bot (PowerShell: $env:BOT_SERVER="localhost:8787"; npx vitest run ...)
python test/co-chung/ui-browser.py                                           # cần: pip install playwright && playwright install chromium
```

Chưa kiểm được: **hết giờ thật qua alarm** (mốc ngắn nhất 5 phút — logic hết giờ đã có test trong `test/duel`), **bàn phím/kéo thả** (thiết kế chỉ chạm–chạm).
