# Cờ vua · Cờ tướng · Cờ vây — Thiết kế chung (02-THIET-KE)

Tài liệu cho AI làm theo, cùng khuôn `docs/werewolf/02-THIET-KE.md`. Luật nằm
ở `docs/co-vua/01-LUAT.md`, `docs/co-tuong/01-LUAT.md`, `docs/co-vay/01-LUAT.md`.
Thiết kế riêng từng game: `docs/<game>/02-THIET-KE.md`. Kế hoạch làm:
`docs/co-chung/03-XAY-DUNG.md`.

Soạn 2026-12-08. **Trạng thái: ĐÃ DUYỆT** (chủ dự án giao AI tự duyệt mục 9, 10 — 2026-12-08) và **ĐÃ LÀM XONG** — xem `03-XAY-DUNG.md` mục "Kết quả".

---

## 0. Tổng quan

- **K-01** 3 game mới, mỗi game 1 thư mục như mọi game khác:
  `src/games/co-vua/`, `src/games/co-tuong/`, `src/games/co-vay/`, mỗi thư mục
  có `core/ server/ client/`. Id game (dùng ở Sảnh, link mời, đường dẫn phòng,
  `public/`, `docs/`) là đúng 3 tên thư mục đó.
- **K-02** **Server dùng lại khung phòng chung** `src/shared/room/` (`BaseRoom` +
  `GameAdapter`) y như Ma Sói và Câu cá — không viết server riêng. Đã có sẵn:
  phòng chờ, chủ phòng, giữ ghế khi rớt mạng, chống "socket ma", alarm hết giờ,
  chỉ gửi view khi đổi.
- **K-03** Phần **"trận đấu 2 người"** giống hệt nhau ở cả 3 game — đồng hồ,
  xin thua, mời hoà, xin đi lại, ghi kết quả, chia màu — viết **1 lần** ở
  `src/shared/duel/`. Mỗi game chỉ viết **luật cờ** (bàn cờ, nước đi, khi nào
  hết ván).
- **K-04** `src/shared/duel/` (trừ thư mục `client/` của nó) là **TS thuần**:
  không DOM, không mạng, không Cloudflare, không `Date.now()`/`Math.random()`.
  Nên `core/` của 3 game import được mà **không phạm quy tắc 1, 2** (xem mục 9).
- **K-05** Không thêm package nào. Sinh nước đi **tự viết**, kiểm bằng perft
  (đã có số liệu trong 01-LUAT).

```
src/shared/duel/
  types.ts     ← DuelState, DuelConfig, TIME_CONTROLS, DuelAction, DuelRules, DuelView
  reduce.ts    ← reduceDuel(): MOVE / COMMAND / RESIGN / hoà / đi lại / TIME_UP + tính giờ (remainingMs, duelDeadline)
  adapter.ts   ← makeDuelAdapter(rules) → GameAdapter cho BaseRoom (thuần)
  room.ts      ← duelRoom(rules) → class Durable Object (nạp BaseRoom — core/ KHÔNG import file này)
  client/      ← (DOM) shell.ts: form → phòng chờ → bàn, đồng hồ 2 bên, nút trận đấu, kết quả; style.css
src/games/co-vua/core/     ← CHỈ luật cờ vua, xuất 1 object `chessRules: DuelRules`
src/games/co-vua/server/room.ts  ← 1 dòng: class CoVuaRoom extends duelRoom(chessRules) {}
src/games/co-vua/client/   ← chỉ vẽ bàn cờ + chữ riêng game, giao cho shell (`duelClient(...)`)
```

## 1. Hợp đồng mỗi game phải cung cấp (`DuelRules`)

```ts
// P = thế cờ (JSON thuần, chứa luôn lượt đi + lịch sử cần cho luật lặp)
// M = 1 nước đi (cờ vây: đặt quân hoặc bỏ lượt)
// X = lệnh không phải nước đi (chỉ cờ vây: đánh dấu quân chết...) — game khác: never
// C = tuỳ chọn riêng của game (cờ vây: cỡ bàn, chấp quân) — game khác: {}
export interface DuelRules<P, M, X, C> {
  colors: readonly [string, string];  // [bên đi trước theo luật thường, bên kia]: ["w","b"] / ["red","black"] / ["b","w"]
  defaultGameConfig(): C;
  sanitizeGameConfig(raw: unknown): C | null;
  start(config: C): P;                // thế cờ đầu (cờ vây: đã đặt quân chấp)
  turn(pos: P): string | null;        // màu đang phải đi; null = không ai chạy đồng hồ (cờ vây đang tính điểm)
  play(pos: P, move: M, color: string): { pos: P } | { error: string };   // kiểm hợp lệ + đi
  command?(pos: P, cmd: X, color: string): { pos: P } | { error: string };
  outcome(pos: P): { winner: string | null; reason: string } | null;      // hết ván theo luật cờ
  timeoutResult?(pos: P, flagged: string): "loss" | "draw";               // cờ vua: hết giờ mà đối thủ không thể chiếu hết → hoà
  allowsDraw: boolean;                // cờ vây: false (komi ,5 — không bao giờ hoà)
  canTakeback?(pos: P): boolean;      // cờ vây: false khi đang tính điểm
  publicPos(pos: P): unknown;         // phần thế cờ gửi client — bỏ lịch sử nặng
}
```

- **K-10** `play()` tự kiểm **đúng lượt** (`color === turn(pos)`) và **nước hợp
  lệ**. Lỗi trả câu chung kiểu "Nước đi không hợp lệ".
- **K-11** `outcome()` gọi **sau mỗi** `play()`/`command()` thành công. Khác `null`
  → ván kết thúc.
- **K-12** Lịch sử thế cờ (đếm lặp, siêu cướp) nằm **trong `P`** do `play()` tự
  ghi. Nhờ vậy **đi lại = chơi lại từ đầu**: `start(config)` rồi `play()` lần
  lượt các nước còn giữ (mục 3, K-33). Không cần lưu bản sao thế cờ cũ.

## 2. State trận đấu (`DuelState`)

```ts
export type TimeControl = { kind: "none" } | { kind: "fischer"; baseMs: number; incMs: number };

export interface DuelConfig<C> {
  time: "none" | "5+3" | "10+5" | "15+10" | "30+20";  // phút + giây cộng mỗi nước (mục 10)
  game: C;
}

export interface DuelState<P, M, C> {
  config: DuelConfig<C>;
  players: { id: string; name: string; color: string }[];   // đúng 2 người
  pos: P;
  moves: { color: string; move: M }[];   // biên bản — dùng cho đi lại & xem lại
  clock: null | {                         // null = không giới hạn thời gian
    remainingMs: Record<string, number>;  // giờ còn lại mỗi màu TÍNH ĐẾN runningSince
    incMs: number;
    runningSince: number | null;          // mốc bắt đầu tính giờ lượt hiện tại; null = đang dừng
  };
  drawOfferBy: string | null;             // màu đang mời hoà
  takebackBy: string | null;              // màu đang xin đi lại
  result: null | { winner: string | null; reason: string };
}
```

- **K-20** JSON thuần (quy tắc 3). Không `Map`/`Set`/class.
- **K-21** Không có `pending` stack (mục 9): chỉ có 2 việc chờ (`drawOfferBy`,
  `takebackBy`), không bao giờ lồng nhau.

## 3. Hành động và `reduceDuel`

```ts
export type DuelAction<M, X> =
  | { type: "MOVE"; playerId: string; move: M; now: number }
  | { type: "COMMAND"; playerId: string; cmd: X; now: number }
  | { type: "RESIGN"; playerId: string; now: number }
  | { type: "OFFER_DRAW"; playerId: string; now: number }
  | { type: "ANSWER_DRAW"; playerId: string; accept: boolean; now: number }
  | { type: "REQUEST_TAKEBACK"; playerId: string; now: number }
  | { type: "ANSWER_TAKEBACK"; playerId: string; accept: boolean; now: number }
  | { type: "TIME_UP"; now: number };       // chỉ server gửi (alarm)

export function reduceDuel<P, M, X, C>(rules: DuelRules<P, M, X, C>, s: DuelState<P, M, C>, a: DuelAction<M, X>):
  { state: DuelState<P, M, C>; error?: string };
```

- **K-30** Ván đã có `result` → mọi action trả lỗi "Ván đã kết thúc".
- **K-31 MOVE**: (1) trừ giờ người đi (K-40), hết giờ thì xử lý như TIME_UP;
  (2) `rules.play()`; (3) cộng `incMs`, `runningSince = now` (hoặc `null` nếu
  `turn()` trả `null`); (4) ghi `moves`; (5) **xoá** `drawOfferBy` và
  `takebackBy` (đi 1 nước = từ chối mọi lời mời đang treo); (6) `rules.outcome()`.
- **K-32 COMMAND** (chỉ cờ vây): `rules.command()` → nếu `turn()` đổi từ `null`
  sang có màu (bấm "Đánh tiếp") thì `runningSince = now`. Không ghi `moves`,
  không đụng giờ của ai. Sau đó `rules.outcome()`.
- **K-33 Hoà / đi lại**: `OFFER_DRAW` chỉ khi `rules.allowsDraw` và chưa có lời mời
  của đối thủ (có rồi thì coi như đồng ý). `ANSWER_DRAW` chỉ người **kia** được
  trả lời. `REQUEST_TAKEBACK` chỉ khi người xin đã đi ít nhất 1 nước và
  `canTakeback(pos) !== false`. Đồng ý đi lại → bỏ các nước **từ nước cuối của
  người xin trở về sau** (1 hoặc 2 nước), dựng lại `pos` bằng
  `start(config)` + `play()` từng nước còn lại. Giờ còn lại **giữ nguyên**,
  `runningSince = now`.
- **K-34 RESIGN**: bất cứ lúc nào, kể cả không phải lượt mình. Người kia thắng.
- **K-35** Mọi kiểm tra "người gửi có trong ván không, màu gì" làm ở đây bằng
  `players.find(p => p.id === playerId)`. Người lạ → "Bạn không thể làm việc này lúc này".

## 4. Đồng hồ

Theo bài học của Ma Sói (02-THIET-KE Ma Sói mục 4): hạn giờ là **dữ liệu trong
state**, chỉ `reduceDuel` đổi.

- **K-40** Giờ còn lại thật của màu `c` lúc `now` =
  `remainingMs[c] - (turn === c && runningSince !== null ? now - runningSince : 0)`.
- **K-41** `deadline(state)` (cho `BaseRoom` đặt alarm) =
  `runningSince + remainingMs[turn]`, hoặc `null` nếu không giới hạn / đang dừng
  / ván đã xong.
- **K-42 TIME_UP**: nếu `now < deadline` → bỏ qua (alarm sớm, `BaseRoom` đã tự
  đặt lại). Ngược lại người đang tới lượt hết giờ → `rules.timeoutResult` (mặc
  định "loss") → ghi `result`.
- **K-43** Đồng hồ **bắt đầu chạy từ nước đầu tiên** (`runningSince` = mốc
  `setup`), giống mọi trang chơi cờ.
- **K-44** Client đếm ngược bằng `serverNow` kèm mỗi message (khuôn Ma Sói D-23),
  `setInterval` 250ms chỉ sửa chữ của 2 ô đồng hồ, không vẽ lại cả trang (D-65).

## 5. Adapter cho `BaseRoom`

```ts
export function makeDuelAdapter<P, M, X, C>(rules: DuelRules<P, M, X, C>):
  GameAdapter<DuelState<P, M, C>, DuelAction<M, X>, DuelView, DuelConfig<C>>;
```

| Trường `GameAdapter` | Làm gì |
|---|---|
| `minPlayers`, `maxPlayers` | 2, 2 — người thứ 3 bị từ chối "Phòng đã đầy" (khung phòng đã có sẵn) |
| `defaultConfig` | `{ time: "10+5", game: rules.defaultGameConfig() }` |
| `sanitizeConfig` | `time` phải nằm trong danh sách mục 10, `game` qua `rules.sanitizeGameConfig` |
| `validateConfig` | Đủ 2 người mới bắt đầu được |
| `setup(players, seed, config, now)` | Chia màu: `seed % 2` quyết người vào phòng trước cầm màu nào (seed server sinh ngẫu nhiên, core không gọi `Math.random` — quy tắc 2). `pos = rules.start(config.game)` |
| `reduce` | `reduceDuel(rules, …)` |
| `viewFor(state, playerId)` | mục 6 |
| `deadline` | K-41 |
| `timeUpAction` | `{ type: "TIME_UP", now }` |
| `isOver` | `state.result !== null` |

Server mỗi game chỉ còn:

```ts
const adapter = makeDuelAdapter(chessRules);
export class CoVuaRoom extends BaseRoom<…> {
  constructor(ctx: DurableObjectState, env: { DEV_TOOLS?: string }) { super(ctx, adapter, env.DEV_TOOLS === "1"); }
}
```

## 6. `viewFor` — ai thấy gì

Cờ là trò **thông tin công khai**: 2 người thấy y hệt nhau, chỉ khác `me`.

```ts
interface DuelView {
  me: string | null;                 // màu của người xem
  players: { id: string; name: string; color: string }[];
  pos: unknown;                      // rules.publicPos(pos) — bỏ lịch sử nặng (chuỗi bàn cờ vây...)
  moves: unknown[];                  // biên bản (cờ vua: kèm chữ SAN; cờ tướng: chữ kiểu Việt)
  clock: DuelState["clock"];
  drawOfferBy: string | null;
  takebackBy: string | null;
  result: DuelState["result"];
  config: DuelConfig<unknown>;
  allowsDraw: boolean;               // rules.allowsDraw — client ẩn nút "Mời hoà" (cờ vây)
  canTakeback: boolean;              // rules.canTakeback(pos) !== false
}
```

- **K-60** Vẫn đi qua `viewFor` (quy tắc 6) dù không có gì bí mật — chỗ để sau
  này thêm người xem, và để chặn lịch sử nặng không gửi qua mạng mỗi nước.

## 7. Nối vào dự án (file dùng chung — sửa nhỏ)

| File | Thêm |
|---|---|
| `src/server/index.ts` | 3 đường `/co-vua/room/<mã>`, `/co-tuong/room/<mã>`, `/co-vay/room/<mã>` → 3 Durable Object; `export` 3 class |
| `wrangler.jsonc` | 3 binding `CO_VUA_ROOM`/`CO_TUONG_ROOM`/`CO_VAY_ROOM` (cả gốc **lẫn** `env.beta` — wrangler không tự kế thừa), 3 migration `v4`/`v5`/`v6` `new_sqlite_classes`, `run_worker_first` thêm `"/co-vua/room/*"`, `"/co-tuong/room/*"`, `"/co-vay/room/*"` — **chỉ đường phòng**, không phải `"/co-vua/*"`: ảnh quân nằm ở `/co-vua/pieces/...`, để `/*` thì Worker chặn ảnh trả 404 (lỗi bắt được lúc chạy thử 2026-12-08) |
| `src/hub/ui.ts` | `HubGameId` thêm 3 id; 3 thẻ trong `GAMES` (poster: ♞ / 帥 / ⚫, "2 người") |
| `src/main.ts` | Bảng `BOARD_GAMES` (3 game cùng kiểu `{ mount, resume }`) dùng cho `onSelectGame`, link mời, `resume…` |
| `src/shared/invite.ts` | `InviteGame` + `INVITE_GAMES` thêm 3 id |
| `CLAUDE.md` | Mục "Cấu trúc thư mục" + "Trạng thái hiện tại" khi xong mỗi game |

- **K-70** Mỗi game **1 migration riêng** (v4 cờ vua, v5 cờ tướng, v6 cờ vây)
  theo thứ tự merge vào `main`. Đã deploy migration thì **không sửa/xoá** được
  — game nào merge trước lấy số nhỏ hơn.

## 8. Giao diện chung

- **K-80** Luồng màn hình y như Câu cá: **form** (tên + mã phòng / tạo phòng) →
  **phòng chờ** (chủ phòng chọn đồng hồ + tuỳ chọn game, nút link mời) → **ván**.
  Phiên lưu `sessionStorage` để F5 vào lại đúng phòng.
- **K-81** Bố cục ván (dọc):
  ```
  [đồng hồ + tên đối thủ]
  [      bàn cờ vuông      ]   ← chiếm hết bề ngang, tối đa ~min(100vw, 70vh)
  [đồng hồ + tên mình]
  [Xin thua] [Mời hoà] [Xin đi lại]   ← thanh nút trận đấu (shared/duel/client)
  [biên bản nước đi — thu gọn được]
  ```
  Ngang (`orientation: landscape`): bàn bên trái, cột phải chứa đồng hồ + nút +
  biên bản.
- **K-82** **Bên mình luôn ở dưới**: bàn xoay 180° cho Đen (cờ vua, cờ tướng) và
  cho Trắng (cờ vây). Chỉ đổi toạ độ khi vẽ, **không xoay ảnh quân**.
- **K-83** **Chạm – chạm**, không kéo thả (v1): chạm quân mình → các ô đi được
  hiện chấm tròn (client tự tính bằng chính hàm sinh nước của `core/` — client
  được import `core/`, như Câu cá đang làm) → chạm ô đích → gửi `MOVE`. Chạm
  quân mình khác = đổi lựa chọn, chạm chỗ trống = bỏ chọn. Server vẫn kiểm lại.
- **K-84** Tô nước vừa đi (2 ô), tô đỏ Vua/Tướng đang bị chiếu.
- **K-85** Lời mời hoà / xin đi lại: băng nhỏ trên bàn cho **người được hỏi**
  với 2 nút "Đồng ý" / "Không"; người hỏi thấy "Đang chờ đối thủ trả lời…".
- **K-86** Hết ván: băng kết quả ("Trắng thắng — chiếu hết") + nút "Về phòng
  chờ" (chủ phòng, `return_to_lobby` sẵn có) / "Ván mới" (`start_game` sẵn có).
- **K-87** Vẽ lại **chỉ khi nhận message** từ server hoặc khi người chơi chạm bàn
  (chọn quân) — dựng lại cả màn như Câu cá. Đồng hồ **không** gây vẽ lại (chỉ sửa
  chữ, K-44), nên không có lỗi "nhảy màn mỗi giây" của Bang!. Biên bản cuộn trong
  khung riêng, không kéo cả trang.
- **K-88** Vùng chạm ≥ 2,75rem trừ chính các ô bàn cờ (19×19 trên điện thoại
  nhỏ hơn — cờ vây dùng xác nhận 2 lần chạm, xem `docs/co-vay/02-THIET-KE.md`).

## 9. Điểm lệch so với CLAUDE.md — ĐÃ DUYỆT (2026-12-08)

| # | CLAUDE.md nói | 3 game cờ làm | Lý do |
|---|---|---|---|
| 1 | `reduce` trả `{ state, events }` | Trả `{ state, error? }` | Giống Ma Sói / Câu cá — khung phòng chung đã theo kiểu này |
| 2 | Stack `state.pending` (quy tắc 5) | 2 trường `drawOfferBy`, `takebackBy` | Không có phản ứng lồng nhau |
| 3 | `setupGame(playerIds, seed, options)` | `setup(players, seed, config, now)` | Chữ ký của `GameAdapter` (như Ma Sói) |
| 4 | `core/` không import gì ngoài thư mục game | `core/` import `src/shared/duel/` (chỉ phần **thuần**) | Không viết 3 lần đồng hồ/xin thua/hoà. Phần thuần không đụng DOM/mạng/Cloudflare nên giữ đúng tinh thần quy tắc 1 |
| 5 | Chỉ sửa trong thư mục game | Sửa nhỏ các file ở mục 7 | Sảnh + Worker entry dùng chung |

## 10. Chỗ AI tự quyết — ĐÃ DUYỆT (2026-12-08)

Các mục §2 "CẦN CHỐT" trong 3 file luật, chốt tạm theo cột "Đề xuất", trừ chỗ
ghi **(rút gọn v1)**:

| # | Áp dụng | Đã chọn tạm |
|---|---|---|
| 1 | Cả 3 | Đồng hồ: Không giới hạn / 5+3 / 10+5 / 15+10 / 30+20, mặc định 10+5 — **cùng 1 danh sách** cho 3 game |
| 2 | Cả 3 | Chia màu ngẫu nhiên mỗi ván. **(rút gọn v1)** chưa làm "ván sau đổi màu" |
| 3 | Cả 3 | Xin đi lại được, đối thủ phải đồng ý. Mời hoà (cờ vua, cờ tướng) |
| 4 | Cả 3 | Rớt mạng: ghế được giữ, đồng hồ vẫn chạy. **(rút gọn v1)** không có nút "Xử thắng" khi không giới hạn giờ |
| 5 | Cả 3 | **(rút gọn v1)** Không có người xem — phòng đúng 2 người |
| 6 | Cả 3 | Chạm–chạm, không kéo thả (K-83) |
| 7 | Cờ vua | Lặp 3 lần / 50 nước → **tự động hoà**. Thế cờ chết: 4 trường hợp chắc chắn. Phong cấp luôn hỏi. Biên bản SAN |
| 8 | Cờ tướng | Chiếu dai → bên chiếu dai thua ở lần lặp 3 (phương án A). Lặp khác → hoà. 60 nước mỗi bên không ăn quân → hoà. Biên bản kiểu Việt |
| 9 | Cờ vây | Tính điểm diện tích, komi 7,5, siêu cướp theo vị trí, cấm tự sát, bàn 9/13/19 mặc định 9×9, chấp 0/2–9 (9×9 tối đa 5) komi 0,5. **(rút gọn v1)** chỉ đồng hồ Fischer, byo-yomi để sau |
