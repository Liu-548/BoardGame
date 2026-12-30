// Sảnh chọn game — màn hình ĐẦU TIÊN khi mở link, đứng trước màn "Chọn cách
// chơi" của Bang!. File này KHÔNG import gì từ src/games/bang/ (đặt ngang
// hàng src/games/, không phải bên trong) — sau này Mạt Chược/Coup có code
// thật thì màn này vẫn dùng lại y nguyên, chỉ cần đổi `locked: false` ở GAMES
// bên dưới.
//
// Mạt Chược/Coup CHƯA có code thật (chỉ để chỗ sẵn ở src/games/mahjong|coup/,
// xem README.md trong 2 thư mục đó) — thẻ của 2 game này bấm vào chỉ xổ ra 1
// dòng ghi chú ngay dưới thẻ, không dẫn đi đâu cả.

import "./style.css";
export type HubGameId = "bang" | "werewolf" | "cau-ca" | "poker" | "xi-dach" | "tien-len" | "co-vua" | "co-tuong" | "co-vay" | "mahjong" | "coup";

// Bản Beta song song (docs/roadmap/LO-TRINH.md) — trước đây chỉ có ở màn
// "Chọn cách chơi" riêng của Bang! (src/games/bang/client/ui.ts's
// renderHomeScreen()), chủ dự án phản hồi muốn thấy NGAY ở Sảnh (màn đầu
// tiên) cho dễ tìm — main.ts tính sẵn label/href (đọc location.hostname) rồi
// truyền vào đây, giống hệt cách renderHomeScreen() nhận. Định nghĩa RIÊNG
// interface này (không import BetaLinkInfo từ src/games/bang/) để giữ đúng
// nguyên tắc file này không đụng gì tới code của Bang! — cùng hình dạng nên
// main.ts truyền thẳng kết quả betaLinkInfo() vào được, không cần chuyển đổi.
export interface HubBetaLinkInfo {
  label: string;
  href: string;
}

export interface HubHandlers {
  onSelectGame(id: HubGameId): void;
  onToggleLockedNote(id: HubGameId): void;
}

interface HubGameEntry {
  id: HubGameId;
  title: string;
  posterGlyph: string;
  // Chữ trên poster viết kiểu "khắc gỗ" (font Rye, chỉ Bang! dùng — xem
  // .hub-card__poster-label--wordmark, style.css) thay vì 1 chữ cái thường.
  posterIsWordmark: boolean;
  description: string;
  playersHint: string;
  locked: boolean;
  group?: "bai-tay"; // có thì nằm trong mục riêng "Bài tây", không thì ở kệ chính
}

const GAMES: HubGameEntry[] = [
  {
    id: "bang",
    title: "Bang!",
    posterGlyph: "Bang!",
    posterIsWordmark: true,
    description: "Miền Tây hoang dã: cảnh sát, ngoài vòng pháp luật và phản diện so tài bằng bài lá và súng.",
    playersHint: "2–8 người",
    locked: false,
  },
  {
    id: "werewolf",
    title: "Ma Sói",
    posterGlyph: "🐺",
    posterIsWordmark: false,
    description: "Đêm xuống, Sói săn mồi; ban ngày cả làng tranh luận xem ai là Sói. Máy làm quản trò thay người.",
    playersHint: "6–20 người",
    locked: false,
  },
  {
    id: "cau-ca",
    title: "Câu cá",
    posterGlyph: "🎣",
    posterIsWordmark: false,
    description: "Bài Tây: câu lá trên bàn bằng cặp cộng 10, gom bài đỏ, ai nhiều điểm hơn mốc thì thắng.",
    playersHint: "3–4 người",
    locked: false,
    group: "bai-tay",
  },
  {
    id: "poker",
    title: "Poker",
    posterGlyph: "A♠ K♠",
    posterIsWordmark: false,
    description: "Texas Hold'em: 2 lá riêng, 5 lá chung, tố hay bỏ. Hết chip là bị loại, chơi tới người cuối.",
    playersHint: "2–8 người",
    locked: false,
    group: "bai-tay",
  },
  {
    id: "xi-dach",
    title: "Xì dách",
    posterGlyph: "A♥ J♣",
    posterIsWordmark: false,
    description: "Rút bài sao cho gần 21 mà không quắc, so với nhà cái. Xì bàng ăn 3, xì dách và ngũ linh ăn 2.",
    playersHint: "2–8 người",
    locked: false,
    group: "bai-tay",
  },
  {
    id: "tien-len",
    title: "Tiến lên",
    posterGlyph: "3♠ 2♥",
    posterIsWordmark: false,
    description: "Tiến lên miền Nam: đánh hết 13 lá trước là nhất. Có chặt heo, thối heo, cóng và tới trắng.",
    playersHint: "2–4 người",
    locked: false,
    group: "bai-tay",
  },
  {
    id: "co-vua",
    title: "Cờ vua",
    posterGlyph: "♞\uFE0E",
    posterIsWordmark: false,
    description: "Bàn 8×8 kinh điển: nhập thành, phong cấp, chiếu hết Vua đối phương. Có đồng hồ, mời hoà, xin đi lại.",
    playersHint: "2 người",
    locked: false,
  },
  {
    id: "co-tuong",
    title: "Cờ tướng",
    posterGlyph: "帥",
    posterIsWordmark: false,
    description: "Xe, Pháo, Mã giữa sông và cung: chiếu bí Tướng đối phương. Biên bản ghi kiểu Việt, cấm chiếu dai.",
    playersHint: "2 người",
    locked: false,
  },
  {
    id: "co-vay",
    title: "Cờ vây",
    posterGlyph: "碁",
    posterIsWordmark: false,
    description: "Đen – Trắng vây đất trên bàn 9×9, 13×13 hoặc 19×19. Tính điểm diện tích, có chấp quân.",
    playersHint: "2 người",
    locked: false,
  },
  {
    id: "mahjong",
    title: "Mạt Chược",
    posterGlyph: "麻",
    posterIsWordmark: false,
    description: "Xếp bộ, chờ ù, đấu trí quanh bàn gỗ 4 người.",
    playersHint: "4 người",
    locked: true,
  },
  {
    id: "coup",
    title: "Coup",
    posterGlyph: "C",
    posterIsWordmark: false,
    description: "Nói dối, tố cáo, lật bài — ai giữ được ảnh hưởng cuối cùng, người đó thắng.",
    playersHint: "2–6 người",
    locked: true,
  },
];

// ["A", "B", "C"] -> "A, B và C".
function joinVietnamese(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} và ${items[items.length - 1]}`;
}

const SVG_NS = "http://www.w3.org/2000/svg";

// Ngôi sao mờ trên poster Bang! — chỉ để trang trí, giống hệt bản xem trước
// đã duyệt (Artifact). Dựng qua DOM API (không dùng innerHTML) cho nhất quán
// với phần còn lại của dự án (xem quy tắc an toàn ở CLAUDE.md).
function createStarIcon(): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("class", "hub-star-icon");
  svg.setAttribute("viewBox", "0 0 24 24");
  const path = document.createElementNS(SVG_NS, "path");
  path.setAttribute("d", "M12 2l2.6 6.6L22 9l-5.3 4.6L18.2 21 12 17l-6.2 4 1.5-7.4L2 9l7.4-.4z");
  svg.appendChild(path);
  return svg;
}

export function renderHubScreen(
  container: HTMLElement,
  expandedLockedGame: HubGameId | null,
  betaLink: HubBetaLinkInfo,
  handlers: HubHandlers
): void {
  container.replaceChildren();

  const header = document.createElement("div");
  header.className = "hub-header";

  const eyebrow = document.createElement("p");
  eyebrow.className = "hub-eyebrow";
  eyebrow.textContent = "Chơi cùng nhóm bạn";

  const title = document.createElement("h1");
  title.className = "hub-title";
  title.textContent = "Sảnh Bài Xóm";

  const subtitle = document.createElement("p");
  subtitle.className = "hub-subtitle";
  subtitle.textContent = "Chọn một trò bên dưới để bắt đầu.";

  const titleBlock = document.createElement("div");
  titleBlock.appendChild(eyebrow);
  titleBlock.appendChild(title);
  titleBlock.appendChild(subtitle);

  const meta = document.createElement("p");
  meta.className = "hub-header__meta";
  // Đếm thẳng từ GAMES để thêm/mở khoá game mới là dòng này tự đúng (trước đây
  // viết cứng "Bang! và Ma Sói" nên quên cập nhật khi Câu cá ra mắt).
  const playable = GAMES.filter((g) => !g.locked).map((g) => g.title);
  const comingCount = GAMES.length - playable.length;
  meta.appendChild(document.createTextNode(`${joinVietnamese(playable)} chơi được ngay`));
  if (comingCount > 0) {
    meta.appendChild(document.createElement("br"));
    meta.appendChild(document.createTextNode(`${comingCount} trò nữa sắp có`));
  }

  // Cột phải gộp chung `meta` + link Bản Beta/Về bản chính, canh phải cả 2 —
  // tách khỏi `header` (flex `space-between` 2 cột) để không bị đếm nhầm
  // thành cột thứ 3.
  const metaCol = document.createElement("div");
  metaCol.className = "hub-header__meta-col";
  metaCol.appendChild(meta);
  metaCol.appendChild(betaLinkButton(betaLink));

  header.appendChild(titleBlock);
  header.appendChild(metaCol);
  container.appendChild(header);

  const renderShelf = (games: HubGameEntry[]) => {
    const shelf = document.createElement("div");
    shelf.className = "hub-shelf";
    for (const game of games) {
      shelf.appendChild(renderHubCard(game, expandedLockedGame === game.id, handlers));
    }
    container.appendChild(shelf);
  };
  renderShelf(GAMES.filter((g) => !g.group));

  const groupTitle = document.createElement("h2");
  groupTitle.className = "hub-group-title";
  groupTitle.textContent = "Bài tây ♠♥♣♦";
  container.appendChild(groupTitle);
  renderShelf(GAMES.filter((g) => g.group === "bai-tay"));
}

// Chỉ mở URL khác ở TAB MỚI, không có logic chuyển đổi runtime nào cả, nên
// là 1 thẻ `<a>` thường (trông giống button qua class `.link-button`, xem
// style.css) — mirror đúng `linkButton()` ở src/games/bang/client/ui.ts
// (không import thẳng, xem ghi chú HubBetaLinkInfo).
function betaLinkButton(betaLink: HubBetaLinkInfo): HTMLAnchorElement {
  const el = document.createElement("a");
  el.textContent = betaLink.label;
  el.href = betaLink.href;
  el.target = "_blank";
  el.rel = "noopener noreferrer";
  el.className = "link-button hub-header__beta-link";
  return el;
}

function renderHubCard(game: HubGameEntry, noteOpen: boolean, handlers: HubHandlers): HTMLElement {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "hub-card" + (game.locked ? " hub-card--locked" : "");
  card.setAttribute("aria-label", game.locked ? `${game.title} — sắp ra mắt` : `Chơi ${game.title}`);
  if (game.locked) card.setAttribute("aria-expanded", noteOpen ? "true" : "false");
  card.addEventListener("click", () => {
    if (game.locked) handlers.onToggleLockedNote(game.id);
    else handlers.onSelectGame(game.id);
  });

  const poster = document.createElement("div");
  poster.className = "hub-card__poster hub-card__poster--" + game.id;
  if (game.id === "bang") poster.appendChild(createStarIcon());
  const posterLabel = document.createElement("span");
  posterLabel.className = "hub-card__poster-label" + (game.posterIsWordmark ? " hub-card__poster-label--wordmark" : "");
  posterLabel.textContent = game.posterGlyph;
  poster.appendChild(posterLabel);
  card.appendChild(poster);

  const body = document.createElement("div");
  body.className = "hub-card__body";

  const titleEl = document.createElement("h2");
  titleEl.className = "hub-card__title";
  titleEl.textContent = game.title;

  const desc = document.createElement("p");
  desc.className = "hub-card__desc";
  desc.textContent = game.description;

  const foot = document.createElement("div");
  foot.className = "hub-card__foot";
  const players = document.createElement("span");
  players.className = "hub-card__players";
  players.textContent = game.playersHint;
  const pill = document.createElement("span");
  pill.className = "hub-pill " + (game.locked ? "hub-pill--soon" : "hub-pill--go");
  pill.textContent = game.locked ? "Sắp ra mắt" : "Chơi ngay →";
  foot.appendChild(players);
  foot.appendChild(pill);

  body.appendChild(titleEl);
  body.appendChild(desc);
  body.appendChild(foot);
  card.appendChild(body);

  if (game.locked) {
    const note = document.createElement("p");
    note.className = "hub-lock-note" + (noteOpen ? " hub-lock-note--open" : "");
    note.textContent = "Đang được chuẩn bị, chưa chơi được đâu. Trong lúc chờ, chơi thử Bang! nhé!";
    card.appendChild(note);
  }

  return card;
}
