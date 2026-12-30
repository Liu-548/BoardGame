# Kiểm tay tự động bằng trình duyệt thật (docs/co-chung/03-XAY-DUNG.md mục "Kết quả"):
# An (máy tính 1280×800) và Bình (điện thoại 390×844, cảm ứng) chơi 3 game cờ qua wrangler dev.
# Ghi ảnh chụp + lỗi console. Chạy: npx vite build && npx wrangler dev --port 8787 --persist-to <ngoài dự án>
# rồi: python test/co-chung/ui-browser.py   (cần: pip install playwright && playwright install chromium)
import os, sys, tempfile, time
from playwright.sync_api import sync_playwright

BASE = os.environ.get("UI_BASE", "http://localhost:8787/")
OUT = os.environ.get("UI_SHOTS", os.path.join(tempfile.gettempdir(), "sanhbaixom-ui-shots")) + os.sep
os.makedirs(OUT, exist_ok=True)
errors = []
checks = []

def ok(cond, msg):
    checks.append(("OK  " if cond else "FAIL") + " " + msg)
    print(checks[-1], flush=True)

def watch(page, who):
    # "Failed to load resource" bỏ qua ở đây: lỗi tải thật đã bắt qua "response" bên dưới; riêng favicon.ico
    # (trang chưa có favicon, có từ trước) Chromium không báo qua "response".
    page.on("console", lambda m: m.type == "error" and not m.text.startswith("Failed to load resource") and errors.append(f"{who}: {m.text}"))
    page.on("pageerror", lambda e: errors.append(f"{who}: {e}"))
    page.on("response", lambda r: r.status >= 400 and errors.append(f"{who}: HTTP {r.status} {r.url}"))

def tap(page, locator):
    loc = page.locator(locator) if isinstance(locator, str) else locator
    if page.context._mobile:
        loc.tap()
    else:
        loc.click()

def my_color(page):
    return page.locator(".duel-player").nth(1).locator(".duel-muted").inner_text()

def wait_text(page, sel, pattern, timeout=8000):
    page.wait_for_function("([s, p]) => [...document.querySelectorAll(s)].some(e => new RegExp(p).test(e.textContent))", arg=[sel, pattern], timeout=timeout)

def create_and_join(a, b, title, game_id):
    a.goto(BASE)
    a.wait_for_selector(".hub-card")
    tap(a, a.locator(".hub-card", has_text=title))
    a.wait_for_selector("text=Mã phòng")
    a.fill("input[placeholder^='Tên']", "An")
    tap(a, a.get_by_role("button", name="Tạo mã mới"))
    code = a.input_value("input[placeholder='Mã phòng']")
    tap(a, a.get_by_role("button", name="Vào phòng"))
    a.wait_for_selector("text=phòng chờ")
    # Bình vào bằng link mời (?vao=<game>&phong=<mã>).
    b.goto(f"{BASE}?vao={game_id}&phong={code}")
    b.wait_for_selector("input[placeholder^='Tên']")
    ok(b.input_value("input[placeholder='Mã phòng']") == code, f"{title}: link mời điền sẵn mã phòng")
    b.fill("input[placeholder^='Tên']", "Bình")
    tap(b, b.get_by_role("button", name="Vào phòng"))
    wait_text(a, ".duel-list li", "Bình")
    return code

def start(a, b, title):
    tap(a, a.get_by_role("button", name="Bắt đầu"))
    a.wait_for_selector(".duel-board-host")
    b.wait_for_selector(".duel-board-host")
    ok(True, f"{title}: cả 2 máy vào bàn")

with sync_playwright() as p:
    chrome = os.environ.get("CHROME")  # để trống = Chromium của playwright
    browser = p.chromium.launch(executable_path=chrome, args=["--no-sandbox"]) if chrome else p.chromium.launch()
    def ctx(mobile):
        c = browser.new_context(viewport={"width": 390, "height": 844} if mobile else {"width": 1280, "height": 800},
                                is_mobile=mobile, has_touch=mobile, device_scale_factor=2 if mobile else 1)
        c._mobile = mobile
        return c
    ca, cb = ctx(False), ctx(True)
    a, b = ca.new_page(), cb.new_page()
    watch(a, "An"); watch(b, "Bình")

    # ---------- Sảnh ----------
    a.goto(BASE); a.wait_for_selector(".hub-card")
    titles = a.locator(".hub-card__title").all_inner_texts()
    ok(all(t in titles for t in ["Cờ vua", "Cờ tướng", "Cờ vây"]), f"Sảnh có đủ 3 thẻ cờ: {titles}")
    a.screenshot(path=OUT + "00-sanh.png", full_page=True)
    b.goto(BASE); b.wait_for_selector(".hub-card"); b.screenshot(path=OUT + "00-sanh-dien-thoai.png", full_page=True)

    # ---------- Cờ vua ----------
    create_and_join(a, b, "Cờ vua", "co-vua")
    a.select_option("select", "5+3")
    wait_text(b, "select option:checked", "5 phút")
    ok(b.locator("select").is_disabled(), "Cờ vua: người không phải chủ phòng không sửa được đồng hồ")
    a.screenshot(path=OUT + "10-vua-phong-cho.png", full_page=True)
    start(a, b, "Cờ vua")
    white, black = (a, b) if my_color(a) == "Trắng" else (b, a)
    ok(my_color(black) == "Đen", "Cờ vua: 2 máy khác màu")
    def chess(page, frm, to):
        tap(page, f".cv-sq[aria-label^='{frm}']")
        page.wait_for_selector(".cv-dot, .cv-ring")
        tap(page, f".cv-sq[aria-label^='{to}']")
    # bàn của Đen phải xoay: ô góc trên-trái là h1
    ok(black.locator(".cv-sq").first.get_attribute("aria-label").startswith("h1"), "Cờ vua: bàn của Đen xoay ngược (h1 ở góc trên trái)")
    ok(white.locator(".cv-sq").first.get_attribute("aria-label").startswith("a8"), "Cờ vua: bàn của Trắng a8 ở góc trên trái")
    chess(white, "f2", "f3"); wait_text(black, ".duel-log li", "f3")
    # Đen mời hoà → Trắng từ chối
    tap(black, black.get_by_role("button", name="Mời hoà")); white.wait_for_selector("text=Đối thủ mời hoà")
    white.screenshot(path=OUT + "11-vua-moi-hoa.png", full_page=True)
    tap(white, white.locator(".duel-ask").get_by_role("button", name="Không"))
    chess(black, "e7", "e5"); wait_text(white, ".duel-log li", "e5")
    # Trắng xin đi lại → Đen đồng ý → về 1 nước của Trắng bị bỏ cùng nước Đen
    tap(white, white.get_by_role("button", name="Xin đi lại")); black.wait_for_selector("text=Đối thủ xin đi lại")
    tap(black, black.locator(".duel-ask").get_by_role("button", name="Đồng ý"))
    wait_text(white, ".duel-log summary", r"\(0 nước\)")
    ok(True, "Cờ vua: mời hoà / từ chối, xin đi lại / đồng ý chạy qua giao diện")
    for i, (page, frm, to) in enumerate([(white, "f2", "f3"), (black, "e7", "e5"), (white, "g2", "g4")]):
        chess(page, frm, to)
        wait_text(black if page is white else white, ".duel-log summary", rf"\({i + 1} nước\)")
    black.screenshot(path=OUT + "12-vua-dien-thoai-truoc-chieu-het.png", full_page=True)
    chess(black, "d8", "h4")
    wait_text(white, ".duel-status", "chiếu hết")
    ok("Đen" in white.locator(".duel-status").inner_text() and "thắng" in white.locator(".duel-status").inner_text(), "Cờ vua: Fool's mate → Đen thắng, chiếu hết")
    ok(white.locator(".cv-sq--check").count() == 1, "Cờ vua: Vua bị chiếu hết được tô đỏ")
    ok(white.locator(".duel-log ol").inner_text().strip().endswith("Qh4#"), "Cờ vua: biên bản SAN kết thúc bằng Qh4#")
    white.screenshot(path=OUT + "13-vua-chieu-het.png", full_page=True)
    black.screenshot(path=OUT + "14-vua-chieu-het-dien-thoai.png", full_page=True)
    # F5 giữa phòng: vào lại đúng chỗ
    black.reload(); black.wait_for_selector(".duel-status"); wait_text(black, ".duel-status", "chiếu hết")
    ok(True, "Cờ vua: F5 trên điện thoại vào lại đúng ván")
    for pg in (a, b):
        tap(pg, pg.get_by_role("button", name="Rời phòng"))
        pg.wait_for_selector(".hub-card")

    # ---------- Cờ tướng ----------
    create_and_join(a, b, "Cờ tướng", "co-tuong")
    start(a, b, "Cờ tướng")
    red, blk = (a, b) if my_color(a) == "Đỏ" else (b, a)
    def spot(page, pnt):  # điểm theo toạ độ trong (thứ tự DOM = chỉ số điểm)
        return page.locator(".tuong-spot").nth(pnt)
    P = lambda c, r: r * 9 + c
    def xq(page, frm, to):
        tap(page, spot(page, frm)); page.wait_for_selector(".tuong-dot, .tuong-ring"); tap(page, spot(page, to))
    # Quân nằm đúng giao điểm: tâm ảnh quân trùng tâm điểm chạm
    box = spot(red, P(4, 9)).bounding_box(); img = spot(red, P(4, 9)).locator("img").bounding_box()
    ok(abs((box["x"] + box["width"] / 2) - (img["x"] + img["width"] / 2)) < 2, "Cờ tướng: ảnh quân căn đúng giữa giao điểm")
    # Đen ở dưới: Tướng Đen (4,0) phải nằm dưới Tướng Đỏ (4,9) trên màn của Đen
    ok(spot(blk, P(4, 0)).bounding_box()["y"] > spot(blk, P(4, 9)).bounding_box()["y"], "Cờ tướng: bàn của Đen xoay, Đen ở dưới")
    xq(red, P(7, 7), P(4, 7)); wait_text(blk, ".duel-log li", "Pháo 2 bình 5")
    xq(blk, P(6, 0), P(4, 2)); wait_text(red, ".duel-log li", "Tượng 7 tiến 5")
    xq(red, P(4, 7), P(4, 3)); wait_text(blk, ".duel-log li", "Pháo 5 tiến 4")  # Pháo ăn Tốt đầu, Tượng thành ngòi → chiếu Tướng
    wait_text(blk, ".duel-notice", "bị chiếu")
    ok(blk.locator(".tuong-spot--check").count() == 1, "Cờ tướng: Tướng bị chiếu có vòng đỏ")
    red.screenshot(path=OUT + "20-tuong-may-tinh.png", full_page=True)
    blk.screenshot(path=OUT + "21-tuong-dien-thoai.png", full_page=True)
    # Đen xin thua (bấm 2 lần)
    tap(blk, blk.get_by_role("button", name="Xin thua")); tap(blk, blk.get_by_role("button", name="Bấm lần nữa để thua"))
    wait_text(red, ".duel-status", "xin thua")
    ok("Đỏ" in red.locator(".duel-status").inner_text(), "Cờ tướng: xin thua → Đỏ thắng")
    red.screenshot(path=OUT + "22-tuong-xin-thua.png", full_page=True)
    for pg in (a, b):
        tap(pg, pg.get_by_role("button", name="Rời phòng")); pg.wait_for_selector(".hub-card")

    # ---------- Cờ vây ----------
    create_and_join(a, b, "Cờ vây", "co-vay")
    sels = a.locator("select")
    sels.nth(0).select_option("none"); time.sleep(0.3)
    sels.nth(1).select_option("9"); time.sleep(0.3)
    ok(a.locator("select").nth(2).locator("option").count() == 5, "Cờ vây: bàn 9×9 chỉ cho chấp tối đa 5 (0, 2–5)")
    a.locator("select").nth(1).select_option("19"); time.sleep(0.3)
    a.locator("select").nth(2).select_option("4"); time.sleep(0.3)
    wait_text(b, "select option:checked", "Chấp 4")
    a.screenshot(path=OUT + "30-vay-phong-cho.png", full_page=True)
    start(a, b, "Cờ vây")
    ok(a.locator(".cg-board image").count() == 4, "Cờ vây: 19×19 chấp 4 → 4 quân Đen đặt sẵn")
    wb, bb = (a, b) if my_color(a) == "Trắng" else (b, a)
    def go(page, pnt):
        hit = page.locator(f".cg-hit[data-point='{pnt}']")
        tap(page, hit); page.wait_for_selector(".cg-hint"); tap(page, hit)
    go(wb, 3 * 19 + 9)  # Trắng đi trước khi chấp
    wait_text(bb, ".duel-log li", "K16")
    bb.screenshot(path=OUT + "31-vay-19-dien-thoai.png", full_page=True)
    go(bb, 10 * 19 + 10)
    wait_text(wb, ".duel-log summary", r"\(2 nước\)")
    tap(wb, wb.get_by_role("button", name="Bỏ lượt")); wait_text(bb, ".duel-notice", "bỏ lượt")
    tap(bb, bb.get_by_role("button", name="Bỏ lượt"))
    wait_text(wb, ".duel-notice", "Tính điểm")
    # đánh dấu nhóm Trắng chết từ máy Đen, rồi cả 2 đồng ý
    tap(bb, bb.locator(f".cg-hit[data-point='{3 * 19 + 9}']"))
    wait_text(wb, ".duel-notice", "Tạm tính")
    tap(wb, wb.get_by_role("button", name="Đồng ý kết quả")); wait_text(bb, ".duel-notice", "Trắng ✓")
    wb.screenshot(path=OUT + "32-vay-tinh-diem.png", full_page=True)
    tap(bb, bb.get_by_role("button", name="Đồng ý kết quả"))
    wait_text(wb, ".duel-status", "đếm điểm")
    ok("Đen" in wb.locator(".duel-status").inner_text(), "Cờ vây: Trắng bị đánh dấu chết hết → Đen thắng khi đếm điểm")
    wb.screenshot(path=OUT + "33-vay-ket-qua.png", full_page=True)
    bb.screenshot(path=OUT + "34-vay-ket-qua-dien-thoai.png", full_page=True)

    # Màn ngang điện thoại (844×390) — bố cục bàn trái / cột phải
    cc = browser.new_context(viewport={"width": 844, "height": 390}, is_mobile=True, has_touch=True, device_scale_factor=2); cc._mobile = True
    c = cc.new_page(); watch(c, "Ngang")
    c.goto(BASE); c.wait_for_selector(".hub-card"); c.screenshot(path=OUT + "40-ngang-sanh.png")
    browser.close()

print("\n".join(checks))
print("Ảnh chụp:", OUT)
print("CONSOLE ERRORS:", errors if errors else "không có")
sys.exit(1 if any(c.startswith("FAIL") for c in checks) or errors else 0)
