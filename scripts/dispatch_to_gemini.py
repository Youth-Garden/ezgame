import sys
import time
import subprocess
import urllib.request
from pathlib import Path
from playwright.sync_api import sync_playwright

CHROME_PATHS = [
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
]
AI_PROFILE_DIR = r"D:\learn\studio\gemini_isolated_profile"

def is_cdp_ready(url="http://127.0.0.1:9222/json/version") -> bool:
    try:
        with urllib.request.urlopen(url, timeout=1.5) as resp:
            return resp.status == 200
    except Exception:
        return False

def ensure_chrome_debug_running(port=9222):
    """
    Tự động kiểm tra xem Chrome Debug cổng 9222 đã chạy chưa.
    Nếu chưa, tự động bật Chrome với profile riêng biệt hoàn toàn.
    """
    if is_cdp_ready():
        print(f"[Dispatcher] Cổng CDP {port} đã sẵn sàng!")
        return True

    print(f"[Dispatcher] Chưa thấy Chrome Debug cổng {port}. Đang TỰ ĐỘNG KHỞI ĐỘNG...")
    
    chosen_exe = None
    for p in CHROME_PATHS:
        if Path(p).exists():
            chosen_exe = p
            break

    if not chosen_exe:
        print("[Dispatcher Error] Không tìm thấy Chrome hoặc Edge trên máy tính!")
        return False

    Path(AI_PROFILE_DIR).mkdir(parents=True, exist_ok=True)

    cmd = [
        chosen_exe,
        f"--remote-debugging-port={port}",
        f"--user-data-dir={AI_PROFILE_DIR}",
        "--no-first-run",
        "--no-default-browser-check",
        "https://gemini.google.com/app"
    ]

    subprocess.Popen(cmd)
    
    # Chờ tối đa 15 giây cho browser sẵn sàng
    print("[Dispatcher] Đang chờ Chrome khởi động...")
    for _ in range(15):
        time.sleep(1)
        if is_cdp_ready():
            print(f"[Dispatcher Success] Chrome Debug đã khởi động thành công trên cổng {port}!")
            return True

    print("[Dispatcher Warning] Đã khởi chạy trình duyệt. Đang thử kết nối...")
    return True

def dispatch_plan_to_gemini(
    plan_path: str,
    extra_instructions: str = "",
    cdp_url: str = "http://localhost:9222"
) -> bool:
    abs_plan = Path(plan_path).resolve()
    if not abs_plan.exists():
        print(f"[Dispatcher Error] File plan không tồn tại: {abs_plan}")
        return False

    # 1. Tự động kiểm tra và mở Chrome nếu chưa có
    ensure_chrome_debug_running(9222)

    prompt_text = (
        f"@AkiMCP Tôi đã chuẩn bị bản kế hoạch chi tiết tại file: {abs_plan}\n"
        f"Hãy đọc kỹ toàn bộ nội dung trong file plan trên, tự tìm các file component/code liên quan "
        f"và sử dụng các công cụ AkiMCP (aki__edit_file, aki__write_file) để thực thi các bước code trực tiếp trên đĩa.\n"
    )
    if extra_instructions:
        prompt_text += f"\nLưu ý bổ sung: {extra_instructions}\n"
    prompt_text += "\nHãy bắt tay vào thi công ngay và báo cáo tiến độ khi hoàn tất, không cần hỏi lại."

    print(f"[Dispatcher] Đang kết nối Chrome qua CDP: {cdp_url}...")
    with sync_playwright() as p:
        try:
            browser = p.chromium.connect_over_cdp(cdp_url)
        except Exception as e:
            print(f"[Dispatcher Error] Không thể kết nối Chrome cổng 9222! Chi tiết: {e}")
            return False

        contexts = browser.contexts
        if not contexts:
            print("[Dispatcher Error] Không tìm thấy browser context nào.")
            return False

        context = contexts[0]
        page = None
        for p_tab in context.pages:
            if "gemini.google.com" in p_tab.url:
                page = p_tab
                break

        if not page:
            print("[Dispatcher] Chưa có tab Gemini, đang mở tab mới...")
            page = context.new_page()
            page.goto("https://gemini.google.com/app", wait_until="domcontentloaded")
            time.sleep(3)
        else:
            print(f"[Dispatcher] Đã tìm thấy tab Gemini: {page.url}")
            page.bring_to_front()

        input_selectors = [
            "div.ql-editor[contenteditable='true']",
            "rich-textarea p",
            "rich-textarea",
            "textarea",
            "div[contenteditable='true']"
        ]

        editor = None
        for sel in input_selectors:
            loc = page.locator(sel).first
            if loc.is_visible():
                editor = loc
                break

        if not editor:
            print("[Dispatcher Error] Không tìm thấy ô nhập tin nhắn trên trang Gemini! (Có thể cần bạn đăng nhập tài khoản Google trước).")
            return False

        print(f"[Dispatcher] Đang điền prompt và gửi sang Gemini Web...")
        editor.click()
        editor.fill(prompt_text)
        time.sleep(0.5)
        page.keyboard.press("Enter")
        print(f"[Dispatcher Success] Đã bắn thành công nhiệm vụ từ file {abs_plan.name} sang Gemini Web!")
        return True

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Sử dụng: python dispatch_to_gemini.py <đường_dẫn_file_plan> [lưu_ý_bổ_sung]")
        sys.exit(1)
    
    plan_file = sys.argv[1]
    note = sys.argv[2] if len(sys.argv) > 2 else ""
    success = dispatch_plan_to_gemini(plan_file, note)
    sys.exit(0 if success else 1)
