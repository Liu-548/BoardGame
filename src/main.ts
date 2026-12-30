// Điểm vào của trang (index.html): vẽ Sảnh chọn game, rồi giao #game-root cho game
// được chọn. Mỗi game tự vẽ màn của mình và gọi lại showHub() khi người chơi thoát.
import "./shared/style.css"; // nạp TRƯỚC CSS của Sảnh/game để các game đè được lên phần chung
import { betaLinkInfo } from "./shared/beta-link";
import { renderHubScreen } from "./hub/ui";
import type { HubGameId } from "./hub/ui";
import { mountBang, resumeBang } from "./games/bang/client/main";
import { takeInviteFromUrl } from "./shared/invite";
import { mountWerewolf, resumeWerewolf } from "./games/werewolf/client/main";
import { mountCauCa, resumeCauCa } from "./games/cau-ca/client/main";
import { coVua } from "./games/co-vua/client/main";
import { coTuong } from "./games/co-tuong/client/main";
import { coVay } from "./games/co-vay/client/main";
import { mountTableGame, resumeTableGame } from "./shared/card-table/client";
import { toast } from "./shared/card-table/dom";
import { CARD_GAMES } from "./shared/card-table/games";
import type { CardGameId, NextGame } from "./shared/card-table/games";
import { pokerGame } from "./games/poker/client/main";
import { xiDachGame } from "./games/xi-dach/client/main";
import { tienLenGame } from "./games/tien-len/client/main";

const root = document.getElementById("game-root") as HTMLDivElement;

// 3 game cờ dùng chung khung client (src/shared/duel/client/shell.ts) nên mount/resume giống hệt nhau.
const BOARD_GAMES = { "co-vua": coVua, "co-tuong": coTuong, "co-vay": coVay };
const isBoardGame = (id: string | undefined): id is keyof typeof BOARD_GAMES => !!id && Object.hasOwn(BOARD_GAMES, id);

// Thẻ Mạt Chược/Coup (chưa có code thật) đang mở ghi chú hay không. null = không thẻ nào.
let expandedLockedGame: HubGameId | null = null;

function showHub(): void {
  // Sảnh tự vẽ tiêu đề riêng, không dùng tiêu đề "Bang!".
  const heading = document.getElementById("app-heading");
  if (heading) heading.hidden = true;
  document.body.classList.add("landing-bg");
  renderHubScreen(root, expandedLockedGame, betaLinkInfo(), { onSelectGame, onToggleLockedNote });
}

// Mạt Chược/Coup chưa có code thật: bấm vào chỉ mở/đóng ghi chú (onToggleLockedNote).
function onSelectGame(id: HubGameId): void {
  if (id === "bang") {
    mountBang(showHub);
  } else if (id === "werewolf") {
    document.body.classList.remove("landing-bg");
    mountWerewolf(root, showHub);
  } else if (isBoardGame(id)) {
    document.body.classList.remove("landing-bg");
    BOARD_GAMES[id].mount(root, showHub);
  } else if (id !== "mahjong" && id !== "coup") {
    openCardGame(id);
  }
}

function openCardGame(id: CardGameId, session?: NextGame["session"]): void {
  document.body.classList.remove("landing-bg");
  if (id === "cau-ca") mountCauCa(root, exitCardGame, session);
  else if (id === "poker") mountTableGame(pokerGame, root, exitCardGame, session);
  else if (id === "xi-dach") mountTableGame(xiDachGame, root, exitCardGame, session);
  else mountTableGame(tienLenGame, root, exitCardGame, session);
}

// Rời game bài tây: về Sảnh, hoặc sang thẳng game chủ phòng vừa đổi (`next`).
function exitCardGame(next?: NextGame): void {
  if (!next) return showHub();
  openCardGame(next.game, next.session);
  toast(`Phòng đã đổi sang ${CARD_GAMES.find((g) => g.id === next.game)?.title}`);
}

function onToggleLockedNote(id: HubGameId): void {
  expandedLockedGame = expandedLockedGame === id ? null : id;
  showHub();
}

// Mở bằng link mời (?vao=<game>&phong=<mã>) → vào thẳng form của game đó, ô mã điền sẵn.
// Không thì: F5 khi đang ở trong 1 phòng → vào lại đúng phòng đó; không nữa thì vẽ Sảnh.
const invite = takeInviteFromUrl();
if (invite?.game === "bang") {
  mountBang(showHub, invite.code);
} else if (invite?.game === "werewolf") {
  document.body.classList.remove("landing-bg");
  mountWerewolf(root, showHub, undefined, invite.code);
} else if (invite?.game === "cau-ca") {
  document.body.classList.remove("landing-bg");
  mountCauCa(root, exitCardGame, undefined, invite.code);
} else if (invite && isBoardGame(invite.game)) {
  document.body.classList.remove("landing-bg");
  BOARD_GAMES[invite.game].mount(root, showHub, undefined, invite.code);
} else if (
  !resumeWerewolf(root, showHub) &&
  !resumeCauCa(root, exitCardGame) &&
  !resumeTableGame(pokerGame, root, exitCardGame) &&
  !resumeTableGame(xiDachGame, root, exitCardGame) &&
  !resumeTableGame(tienLenGame, root, exitCardGame) &&
  !Object.values(BOARD_GAMES).some((g) => g.resume(root, showHub)) &&
  !resumeBang(showHub)
) {
  showHub();
}
