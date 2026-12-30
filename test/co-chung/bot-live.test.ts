// Kiểm thử thực tế 3 game cờ: 2 bot nối WebSocket vào server THẬT, đánh tới hết ván bằng nước ngẫu nhiên hợp lệ.
// Mặc định bị bỏ qua. Chạy:
//   npx vite build && npx wrangler dev --port 8787 --persist-to <thư mục ngoài dự án>
//   BOT_SERVER=localhost:8787 npx vitest run test/co-chung/bot-live.test.ts
import { describe, expect, it } from "vitest";
import { legalMoves as chessMoves } from "../../src/games/co-vua/core/moves";
import { legalMoves as xiangqiMoves } from "../../src/games/co-tuong/core/moves";
import { tryPlace } from "../../src/games/co-vay/core/play";
import { territory } from "../../src/games/co-vay/core/score";
import type { GoPos } from "../../src/games/co-vay/core/types";
import type { ChessPos } from "../../src/games/co-vua/core/types";
import type { XiangqiPos } from "../../src/games/co-tuong/core/types";
import type { ServerMessage } from "../../src/shared/room/protocol";
import type { DuelView } from "../../src/shared/duel/types";

const SERVER = process.env.BOT_SERVER;
type Msg = ServerMessage;
type View = DuelView<Record<string, unknown> & { board: unknown[] }, unknown>;

// RNG có seed để ván lặp lại được khi cần soi lỗi.
function rng(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (Math.imul(s ^ (s >>> 15), 0x2c1b3c6d) + 0x6d2b79f5) >>> 0) / 2 ** 32);
}

class Bot {
  ws!: WebSocket;
  msgs: Msg[] = [];
  id: string | null = null;
  view: View | null = null;
  lobby: Extract<Msg, { type: "lobby" }> | null = null;
  constructor(readonly game: string, readonly room: string, readonly name: string, readonly token = `tok-${name}-${room}`) {}
  open(): Promise<void> {
    this.ws = new WebSocket(`ws://${SERVER}/${this.game}/room/${this.room}`);
    this.ws.onmessage = (e) => {
      const m = JSON.parse(e.data as string) as Msg;
      this.msgs.push(m);
      if (m.type === "joined") this.id = m.playerId;
      if (m.type === "state") this.view = m.view as View;
      if (m.type === "lobby") this.lobby = m;
    };
    return new Promise((res, rej) => {
      this.ws.onopen = () => {
        this.send({ type: "join", name: this.name, token: this.token });
        res();
      };
      this.ws.onerror = () => rej(new Error("không nối được " + SERVER));
    });
  }
  send(m: unknown) {
    this.ws.send(JSON.stringify(m));
  }
  act(action: Record<string, unknown>) {
    this.send({ type: "action", action: { ...action, playerId: this.id } });
  }
  async waitFor<T extends Msg>(pred: (m: Msg) => m is T, from?: number, ms?: number): Promise<T>;
  async waitFor(pred: (m: Msg) => boolean, from?: number, ms?: number): Promise<Msg>;
  async waitFor(pred: (m: Msg) => boolean, from = 0, ms = 5000): Promise<Msg> {
    const end = Date.now() + ms;
    while (Date.now() < end) {
      const hit = this.msgs.slice(from).find(pred);
      if (hit) return hit;
      await new Promise((r) => setTimeout(r, 5));
    }
    throw new Error(`${this.name}: hết giờ chờ message`);
  }
  // Gửi 1 action rồi chờ: state mới (trả view) hoặc lỗi (trả câu lỗi).
  async request(action: Record<string, unknown>): Promise<View | string> {
    const from = this.msgs.length;
    this.act(action);
    const m = await this.waitFor((x) => x.type === "state" || x.type === "error", from);
    return m.type === "state" ? (m.view as View) : (m as { message: string }).message;
  }
  close() {
    this.ws.close();
  }
}

async function setupRoom(game: string, config: Record<string, unknown>) {
  const room = `BOT${Date.now().toString(36)}${Math.floor(Math.random() * 1e6)}`;
  const a = new Bot(game, room, "BotA");
  await a.open();
  await a.waitFor((m) => m.type === "lobby");
  const b = new Bot(game, room, "BotB");
  await b.open();
  await b.waitFor((m) => m.type === "joined");
  await a.waitFor((m) => m.type === "lobby" && m.players.length === 2);
  // Người thứ 3 bị từ chối (phòng đúng 2 người).
  const c = new Bot(game, room, "BotC");
  await c.open();
  const rejected = await c.waitFor((m) => m.type === "join_rejected");
  expect((rejected as { reason: string }).reason).toBe("Phòng đã đầy (tối đa 2 người)");
  c.close();
  expect(a.lobby!.ownerId).toBe(a.id);
  // Người không phải chủ phòng không sửa cấu hình được; chủ phòng sửa được, cấu hình sai bị từ chối.
  const before = b.msgs.length;
  b.send({ type: "set_config", config });
  await b.waitFor((m) => m.type === "error", before);
  let from = a.msgs.length;
  a.send({ type: "set_config", config: { ...config, time: "99+0" } });
  await a.waitFor((m) => m.type === "error", from);
  from = b.msgs.length;
  a.send({ type: "set_config", config });
  await b.waitFor((m) => m.type === "lobby" && JSON.stringify(m.config) === JSON.stringify(config), from);
  a.send({ type: "start_game" });
  await a.waitFor((m) => m.type === "state");
  await b.waitFor((m) => m.type === "state");
  const colors = [a.view!.me, b.view!.me];
  expect(new Set(colors).size).toBe(2);
  // Thông tin công khai: 2 view giống hệt nhau trừ `me`.
  expect({ ...a.view!, me: null }).toEqual({ ...b.view!, me: null });
  return { a, b, room };
}

const mover = (a: Bot, b: Bot) => (a.view!.turn === a.view!.me ? a : b);
const sameExceptMe = (a: Bot, b: Bot) => expect({ ...a.view!, me: null }).toEqual({ ...b.view!, me: null });

// Đánh ngẫu nhiên tới khi hết ván hoặc quá `maxPlies` (trả về số nửa nước đã đi).
async function playRandom(a: Bot, b: Bot, pick: (v: View, rand: () => number) => unknown, maxPlies: number, seed: number) {
  const rand = rng(seed);
  let plies = 0;
  while (!a.view!.result && plies < maxPlies && a.view!.turn !== null) {
    const p = mover(a, b);
    const other = p === a ? b : a;
    const before = p.view!.moves.length;
    const otherFrom = other.msgs.length; // chỉ xét message MỚI — ván trước có thể có message cùng số nước
    let r = await p.request({ type: "MOVE", move: pick(p.view!, rand) });
    // Siêu cướp cần lịch sử chỉ server có (G-62) → client không lọc trước được; chọn nước khác.
    for (let i = 0; typeof r === "string" && r.startsWith("Cướp") && i < 20; i++) r = await p.request({ type: "MOVE", move: pick(p.view!, rand) });
    if (typeof r === "string") {
      const brief = (x: Bot) => `${x.name} me=${x.view!.me} turn=${x.view!.turn} moves=${x.view!.moves.length} result=${JSON.stringify(x.view!.result)}`;
      throw new Error(`nước hợp lệ ở client bị server từ chối: ${r} | plies=${plies} | ${brief(a)} | ${brief(b)}`);
    }
    expect(r.moves.length).toBe(before + 1);
    await other.waitFor((m) => m.type === "state" && (m.view as View).moves.length === before + 1, otherFrom);
    plies++;
  }
  sameExceptMe(a, b);
  return plies;
}

const choice = <T>(xs: T[], rand: () => number) => xs[Math.floor(rand() * xs.length)];

describe.skipIf(!SERVER)("Bot đánh thật qua server (cờ vua)", () => {
  it("luật đi, chống gian lận, hoà/đi lại, rớt mạng, rồi đánh hết 3 ván", async () => {
    const { a, b, room } = await setupRoom("co-vua", { time: "5+3", game: {} });
    const turn = mover(a, b);
    const waiter = turn === a ? b : a;
    expect(await waiter.request({ type: "MOVE", move: { from: 52, to: 36 } })).toBe("Chưa tới lượt bạn");
    expect(await turn.request({ type: "MOVE", move: { from: 0, to: 63 } })).toBe("Nước đi không hợp lệ");
    expect(await turn.request({ type: "MOVE", move: "e2e4" })).toBe("Nước đi không hợp lệ");
    let from = turn.msgs.length;
    turn.send({ type: "action", action: { type: "MOVE", playerId: waiter.id, move: { from: 12, to: 28 } } }); // giả mạo người kia
    expect(await turn.waitFor((m) => m.type === "error", from)).toMatchObject({ message: "Bạn không thể làm việc này lúc này" });
    from = turn.msgs.length;
    turn.send({ type: "action", action: { type: "TIME_UP", now: Date.now() + 1e9 } }); // TIME_UP từ client bị chặn
    expect(await turn.waitFor((m) => m.type === "error", from)).toBeTruthy();

    // Đi 2 nước, kiểm đồng hồ: người vừa đi được cộng 3 giây, không quá 5 phút + 3 giây.
    await playRandom(a, b, (v, r) => choice(chessMoves({ ...(v.pos as unknown as ChessPos), keys: [] }), r), 2, 1);
    const w = a.view!.players.find((p) => p.color === "w")!;
    expect(a.view!.clock!.remainingMs.w).toBeLessThanOrEqual(5 * 60_000 + 3000);
    expect(a.view!.clock!.remainingMs.w).toBeGreaterThan(5 * 60_000 - 5000);
    expect(w).toBeTruthy();

    // Mời hoà → từ chối; xin đi lại → đồng ý (lùi về đúng 0 nước của Trắng = cả 2 nước).
    const offer = mover(a, b) === a ? b : a; // người KHÔNG tới lượt mời hoà (đi lúc nào cũng được)
    const other = offer === a ? b : a;
    expect(await offer.request({ type: "OFFER_DRAW" })).toMatchObject({ drawOfferBy: offer.view!.me });
    expect(await other.request({ type: "ANSWER_DRAW", accept: false })).toMatchObject({ drawOfferBy: null });
    const white = a.view!.me === "w" ? a : b;
    const black = white === a ? b : a;
    expect(await white.request({ type: "REQUEST_TAKEBACK" })).toMatchObject({ takebackBy: "w" });
    const back = await black.request({ type: "ANSWER_TAKEBACK", accept: true });
    expect(back).toMatchObject({ moves: [], takebackBy: null });

    // Rớt mạng: BotB đóng socket, nối lại cùng token → nhận lại đúng ván.
    await playRandom(a, b, (v, r) => choice(chessMoves({ ...(v.pos as unknown as ChessPos), keys: [] }), r), 3, 2);
    const moves = b.view!.moves.length;
    b.close();
    const b2 = new Bot("co-vua", room, "BotB");
    await b2.open();
    await b2.waitFor((m) => m.type === "state");
    expect(b2.view!.moves.length).toBe(moves);
    expect(b2.view!.me).toBe(b.view!.me);

    // Đánh hết ván rồi chủ phòng mở ván mới, 3 ván với 3 seed khác nhau.
    const reasons: string[] = [];
    for (const seed of [11, 12, 13]) {
      const plies = await playRandom(a, b2, (v, r) => choice(chessMoves({ ...(v.pos as unknown as ChessPos), keys: [] }), r), 800, seed);
      if (!a.view!.result) {
        await a.request({ type: "RESIGN" });
        await b2.waitFor((m) => m.type === "state" && !!(m.view as View).result);
      }
      expect(a.view!.result).toEqual(b2.view!.result);
      expect(a.view!.clock?.runningSince ?? null).toBeNull();
      reasons.push(`${a.view!.result!.reason} sau ${plies} nửa nước`);
      expect(await a.request({ type: "RESIGN" })).toBe("Ván đã kết thúc");
      const n = b2.msgs.length;
      const na = a.msgs.length;
      a.send({ type: "start_game" });
      await b2.waitFor((m) => m.type === "state" && (m.view as View).moves.length === 0 && !(m.view as View).result, n);
      await a.waitFor((m) => m.type === "state" && (m.view as View).moves.length === 0 && !(m.view as View).result, na);
    }
    console.log("cờ vua:", reasons.join(" · "));
    a.close();
    b2.close();
  }, 120_000);
});

describe.skipIf(!SERVER)("Bot đánh thật qua server (cờ tướng)", () => {
  it("nước sai bị từ chối, đánh hết 3 ván, xin thua", async () => {
    const { a, b } = await setupRoom("co-tuong", { time: "10+5", game: {} });
    const red = a.view!.me === "red" ? a : b;
    expect(await red.request({ type: "MOVE", move: { from: 64, to: 10 } })).toBe("Nước đi không hợp lệ"); // Pháo không bay được
    const reasons: string[] = [];
    for (const seed of [21, 22, 23]) {
      const plies = await playRandom(a, b, (v, r) => choice(xiangqiMoves({ ...(v.pos as unknown as XiangqiPos), history: [] }), r), 600, seed);
      if (!a.view!.result) {
        const loser = mover(a, b);
        await loser.request({ type: "RESIGN" });
        await (loser === a ? b : a).waitFor((m) => m.type === "state" && !!(m.view as View).result);
        expect(a.view!.result!.reason).toBe("resign");
        expect(a.view!.result!.winner).not.toBe(loser.view!.me);
      }
      expect(a.view!.result).toEqual(b.view!.result);
      reasons.push(`${a.view!.result!.reason} sau ${plies} nửa nước`);
      const n = b.msgs.length;
      const na = a.msgs.length;
      a.send({ type: "start_game" });
      await b.waitFor((m) => m.type === "state" && (m.view as View).moves.length === 0 && !(m.view as View).result, n);
      await a.waitFor((m) => m.type === "state" && (m.view as View).moves.length === 0 && !(m.view as View).result, na);
    }
    console.log("cờ tướng:", reasons.join(" · "));
    a.close();
    b.close();
  }, 120_000);
});

describe.skipIf(!SERVER)("Bot đánh thật qua server (cờ vây)", () => {
  // Chọn điểm ngẫu nhiên hợp lệ ở client; đi đủ `limit` nước rồi bỏ lượt. Không lấp mắt của chính mình cho ván ra dáng.
  function goPick(limit: number) {
    return (v: View, rand: () => number) => {
      const pos = { ...(v.pos as unknown as GoPos), positions: [] };
      if (v.moves.length >= limit) return { pass: true };
      const me = v.me as "b" | "w";
      const n = pos.size;
      const ok: number[] = [];
      for (let p = 0; p < n * n; p++) {
        if (pos.board[p]) continue;
        const x = p % n;
        const y = Math.floor(p / n);
        const around = [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]].filter(([i, j]) => i >= 0 && j >= 0 && i < n && j < n);
        if (around.every(([i, j]) => pos.board[j * n + i] === me)) continue; // mắt của mình
        if (!("error" in tryPlace(pos, p))) ok.push(p);
      }
      return ok.length ? { point: choice(ok, rand) } : { pass: true };
    };
  }

  it("9×9 có chấp: đánh, 2 lần bỏ lượt, đánh dấu quân chết, Đánh tiếp, đồng ý điểm", async () => {
    const { a, b } = await setupRoom("co-vay", { time: "5+3", game: { size: 9, handicap: 2 } });
    expect(a.view!.turn).toBe("w"); // ván chấp: Trắng đi trước
    expect((a.view!.pos as unknown as GoPos).board.filter((s) => s === "b")).toHaveLength(2);
    expect(await mover(a, b).request({ type: "OFFER_DRAW" })).toBe("Trò này không có hoà");
    await playRandom(a, b, goPick(50), 400, 31);
    expect(a.view!.turn).toBeNull(); // 2 lần bỏ lượt → tính điểm
    expect(a.view!.clock!.runningSince).toBeNull();
    expect(a.view!.canTakeback).toBe(false);

    // Đánh tiếp rồi lại bỏ lượt 2 lần.
    expect(await b.request({ type: "COMMAND", cmd: { type: "RESUME" } })).toMatchObject({ pos: { phase: "play" } });
    await a.waitFor((m) => m.type === "state" && (m.view as View).turn !== null);
    expect(a.view!.clock!.runningSince).not.toBeNull();
    await playRandom(a, b, goPick(0), 10, 32);
    expect(a.view!.turn).toBeNull();

    // Đánh dấu 1 nhóm chết ở máy B → máy A thấy ngay, dấu đồng ý của A bị xoá.
    const pos = a.view!.pos as unknown as GoPos;
    const stone = pos.board.findIndex((s) => s !== null);
    await a.request({ type: "COMMAND", cmd: { type: "ACCEPT_SCORE" } });
    await b.request({ type: "COMMAND", cmd: { type: "TOGGLE_DEAD", point: stone } });
    await a.waitFor((m) => m.type === "state" && ((m.view as View).pos as unknown as GoPos).dead.includes(stone));
    expect((a.view!.pos as unknown as GoPos).accepted).toEqual({ b: false, w: false });
    const expected = territory(a.view!.pos as unknown as GoPos).score;
    await a.request({ type: "COMMAND", cmd: { type: "ACCEPT_SCORE" } });
    await b.request({ type: "COMMAND", cmd: { type: "ACCEPT_SCORE" } });
    await a.waitFor((m) => m.type === "state" && !!(m.view as View).result);
    const result = a.view!.result!;
    expect(result.reason).toBe("score");
    expect(result.winner).toBe(expected.b > expected.w ? "b" : "w");
    expect(result.margin).toBe(Math.abs(expected.b - expected.w));
    expect(b.view!.result).toEqual(result);
    console.log("cờ vây 9×9 chấp 2:", JSON.stringify(expected), "→", result.winner, "hơn", result.margin);
    a.close();
    b.close();
  }, 120_000);

  it("19×19 không chấp: đánh 120 nước ngẫu nhiên rồi tính điểm", async () => {
    const { a, b } = await setupRoom("co-vay", { time: "none", game: { size: 19, handicap: 0 } });
    expect(a.view!.clock).toBeNull();
    expect(a.view!.turn).toBe("b");
    await playRandom(a, b, goPick(120), 400, 41);
    await a.request({ type: "COMMAND", cmd: { type: "ACCEPT_SCORE" } });
    await b.request({ type: "COMMAND", cmd: { type: "ACCEPT_SCORE" } });
    await a.waitFor((m) => m.type === "state" && !!(m.view as View).result);
    expect(a.view!.result!.reason).toBe("score");
    console.log("cờ vây 19×19:", JSON.stringify(a.view!.result));
    a.close();
    b.close();
  }, 120_000);
});
