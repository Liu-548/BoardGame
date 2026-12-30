// Điểm vào của trang (index.html): vẽ Sảnh chọn game, rồi giao #game-root cho game
// được chọn. Mỗi game tự vẽ màn của mình và gọi lại showHub() khi người chơi thoát.
import "./shared/style.css"; // nạp TRƯỚC CSS của Sảnh/game để các game đè được lên phần chung
import { betaLinkInfo } from "./shared/beta-link";
import { renderHubScreen } from "./hub/ui";
import type { HubGameId } from "./hub/ui";
import { mountBang } from "./games/bang/client/main";
import { mountWerewolf, resumeWerewolf } from "./games/werewolf/client/main";
import { mountCauCa, resumeCauCa } from "./games/cau-ca/client/main";
import { mountTableGame, resumeTableGame } from "./shared/card-table/client";
import { toast } from "./shared/card-table/dom";
import { CARD_GAMES } from "./shared/card-table/games";
import type { CardGameId, NextGame } from "./shared/card-table/games";
import { pokerGame } from "./games/poker/client/main";
import { xiDachGame } from "./games/xi-dach/client/main";
import { tienLenGame } from "./games/tien-len/client/main";

const root = document.getElementById("game-root") as HTMLDivElement;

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

// F5 khi đang ở phòng Ma Sói → vào lại đúng phòng (xem resumeWerewolf()); không thì vẽ Sảnh.
if (
  !resumeWerewolf(root, showHub) &&
  !resumeCauCa(root, exitCardGame) &&
  !resumeTableGame(pokerGame, root, exitCardGame) &&
  !resumeTableGame(xiDachGame, root, exitCardGame) &&
  !resumeTableGame(tienLenGame, root, exitCardGame)
) {
  showHub();
}
