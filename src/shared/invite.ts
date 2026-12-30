// Link mời vào phòng + chép chữ vào bộ nhớ tạm — dùng chung cho Sảnh và mọi game.
//
// Link mời có dạng  https://<trang>/?vao=<game>&phong=<MÃ>
// Bạn bè bấm link là mở thẳng màn nhập tên của đúng game, ô mã phòng đã điền sẵn
// (chỉ còn gõ tên rồi bấm "Vào phòng") — khỏi phải đọc mã qua điện thoại.

export type InviteGame = "bang" | "werewolf" | "cau-ca" | "co-vua" | "co-tuong" | "co-vay";

const GAME_PARAM = "vao";
const CODE_PARAM = "phong";
const INVITE_GAMES: InviteGame[] = ["bang", "werewolf", "cau-ca", "co-vua", "co-tuong", "co-vay"];

export function inviteUrl(game: InviteGame, code: string): string {
  const url = new URL(location.href);
  // Giữ lại ?server=... (lúc chạy thử cục bộ) — bỏ mọi tham số khác.
  const server = url.searchParams.get("server");
  url.search = "";
  url.hash = "";
  if (server) url.searchParams.set("server", server);
  url.searchParams.set(GAME_PARAM, game);
  url.searchParams.set(CODE_PARAM, code);
  return url.toString();
}

// Đọc link mời trên thanh địa chỉ (nếu có) rồi xoá 2 tham số đó đi, để F5/quay lại
// Sảnh sau này không bị mở lại form lần nữa.
export function takeInviteFromUrl(): { game: InviteGame; code: string } | null {
  const url = new URL(location.href);
  const game = url.searchParams.get(GAME_PARAM);
  const code = (url.searchParams.get(CODE_PARAM) ?? "").trim().toUpperCase();
  if (!game && !code) return null;
  url.searchParams.delete(GAME_PARAM);
  url.searchParams.delete(CODE_PARAM);
  history.replaceState(null, "", url.toString());
  if (!INVITE_GAMES.includes(game as InviteGame) || !/^[A-Z0-9]{1,12}$/.test(code)) return null;
  return { game: game as InviteGame, code };
}

// Chép chữ vào bộ nhớ tạm. navigator.clipboard chỉ có trên https/localhost và có
// thể bị từ chối — khi đó thử cách cũ (bôi đen 1 ô chữ ẩn rồi "copy").
export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // rơi xuống cách cũ bên dưới
  }
  try {
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    area.remove();
    return ok;
  } catch {
    return false;
  }
}

// Gắn hành vi "bấm để chép" cho 1 nút: đổi chữ nút thành "Đã chép!" (hoặc báo lỗi)
// trong chốc lát rồi trả về chữ cũ. `getText` gọi lúc bấm.
export function makeCopyButton(button: HTMLButtonElement, getText: () => string): void {
  const label = button.textContent ?? "";
  let timer: ReturnType<typeof setTimeout> | null = null;
  button.addEventListener("click", () => {
    void copyText(getText()).then((ok) => {
      button.textContent = ok ? "Đã chép!" : "Không chép được";
      button.toggleAttribute("data-copied", ok);
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        button.textContent = label;
        button.removeAttribute("data-copied");
      }, 1800);
    });
  });
}
