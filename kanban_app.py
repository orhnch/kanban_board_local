"""Yerel Kanban masaüstü uygulaması.

Sunucuyu arka planda başlatır ve panoyu kendi penceresinde (Windows'taki
WebView2 ile) açar. Pencere kapanınca sunucu da kapanır. PyInstaller ile
Kanban.exe olarak paketlenir; bkz. build_exe.bat.

Kullanım (geliştirirken):
    python kanban_app.py
    python kanban_app.py --data-dir D:\\kanban
"""

from __future__ import annotations

import argparse
import ctypes
import os
import sys
import threading
import time
import webbrowser
from datetime import datetime
from pathlib import Path

import webview

import server as core

APP_TITLE = "Kanban"
CLOSE_FLUSH_TIMEOUT_S = 3


def app_support_dir() -> Path:
    """Pencerenin tarayıcı profili ve günlük dosyası için klasör (OneDrive dışında)."""
    base = os.environ.get("LOCALAPPDATA") or str(Path.home())
    path = Path(base) / "YerelKanban"
    path.mkdir(parents=True, exist_ok=True)
    return path


def redirect_output_to_log() -> None:
    """Konsolsuz exe'de çıktıları ve hataları bir günlük dosyasına yönlendirir."""
    if not core.FROZEN:
        return
    log_path = app_support_dir() / "kanban.log"
    try:
        if log_path.exists() and log_path.stat().st_size > 1_000_000:
            log_path.unlink()
        log_file = open(log_path, "a", encoding="utf-8", buffering=1)  # noqa: SIM115 - süreç boyunca açık
    except OSError:
        return
    sys.stdout = sys.stderr = log_file


def log(message: str) -> None:
    print(f"{datetime.now():%Y-%m-%d %H:%M:%S} {message}", file=sys.stderr)


def message_box(text: str, error: bool = True) -> None:
    if os.name == "nt":
        flags = 0x10 if error else 0x40  # MB_ICONERROR / MB_ICONINFORMATION
        ctypes.windll.user32.MessageBoxW(None, text, APP_TITLE, flags)
    else:
        print(text, file=sys.stderr)


def ask_unsaved_card(kind: str) -> str:
    """Kapanışta, açık kart penceresinde kaydedilmemiş bir şey varsa Evet / Hayır / İptal sorar.

    Dönüş: "save" (kaydet ve kapat), "discard" (kaydetmeden kapat) ya da "cancel" (açık kal).
    """
    if os.name != "nt":
        return "save"
    from ctypes import wintypes

    first = "Yeni kart henüz eklenmedi." if kind == "new" else "Açık karttaki değişiklikler kaydedilmedi."
    text = f"{first}\n\nKapatmadan önce kaydedilsin mi?"
    user32 = ctypes.windll.user32
    user32.MessageBoxW.argtypes = [wintypes.HWND, wintypes.LPCWSTR, wintypes.LPCWSTR, wintypes.UINT]
    mb_yesnocancel, mb_iconwarning = 0x03, 0x30
    answer = user32.MessageBoxW(find_own_window(), text, APP_TITLE, mb_yesnocancel | mb_iconwarning)
    return {6: "save", 7: "discard"}.get(answer, "cancel")  # IDYES=6, IDNO=7


def system_prefers_dark() -> bool:
    if os.name != "nt":
        return False
    try:
        import winreg

        key = winreg.OpenKey(winreg.HKEY_CURRENT_USER, r"Software\Microsoft\Windows\CurrentVersion\Themes\Personalize")
        value, _ = winreg.QueryValueEx(key, "AppsUseLightTheme")
        return value == 0
    except OSError:
        return False


def find_own_window() -> int | None:
    """Bu sürece ait, başlığı APP_TITLE olan görünür pencerenin tanıtıcısı."""
    from ctypes import wintypes

    user32 = ctypes.windll.user32
    user32.GetWindowThreadProcessId.argtypes = [wintypes.HWND, ctypes.POINTER(wintypes.DWORD)]
    user32.IsWindowVisible.argtypes = [wintypes.HWND]
    user32.GetWindowTextW.argtypes = [wintypes.HWND, wintypes.LPWSTR, ctypes.c_int]
    pid = os.getpid()
    found: list[int] = []

    @ctypes.WINFUNCTYPE(wintypes.BOOL, wintypes.HWND, wintypes.LPARAM)
    def callback(hwnd, _lparam):
        owner = wintypes.DWORD()
        user32.GetWindowThreadProcessId(hwnd, ctypes.byref(owner))
        if owner.value == pid and user32.IsWindowVisible(hwnd):
            buffer = ctypes.create_unicode_buffer(256)
            user32.GetWindowTextW(hwnd, buffer, 256)
            if buffer.value == APP_TITLE:
                found.append(hwnd)
                return False
        return True

    user32.EnumWindows(callback, 0)
    return found[0] if found else None


def bring_to_front() -> bool:
    if os.name != "nt":
        return False
    from ctypes import wintypes

    hwnd = find_own_window()
    if not hwnd:
        return False
    user32 = ctypes.windll.user32
    user32.IsIconic.argtypes = [wintypes.HWND]
    user32.ShowWindow.argtypes = [wintypes.HWND, ctypes.c_int]
    user32.SetForegroundWindow.argtypes = [wintypes.HWND]
    sw_restore, sw_show = 9, 5
    user32.ShowWindow(hwnd, sw_restore if user32.IsIconic(hwnd) else sw_show)
    user32.SetForegroundWindow(hwnd)
    return True


def main() -> int:
    redirect_output_to_log()

    parser = argparse.ArgumentParser(description="Yerel Kanban masaüstü uygulaması")
    parser.add_argument("--port", type=int, default=core.DEFAULT_PORT)
    parser.add_argument("--data-dir", default=str(core.DEFAULT_DATA_DIR))
    args = parser.parse_args()

    data_dir = Path(args.data_dir).expanduser().resolve()
    lock = core.InstanceLock(data_dir)
    if not lock.acquire():
        # Kanban zaten açık: yeni bir kopya başlatmak yerine onu öne getir.
        port = lock.running_port()
        if port and core.is_kanban_running(port):
            if not core.request_focus(port):
                webbrowser.open(f"http://127.0.0.1:{port}/")
            return 0
        message_box(f"Bu veri klasörünü başka bir Kanban kullanıyor ama ona ulaşılamadı:\n{data_dir}")
        return 1

    try:
        store = core.Store(data_dir)
    except core.DataFileError as exc:
        message_box(f"{exc}\n\nDosyayı düzeltin ya da data\\backups klasöründeki bir yedeği "
                    "board.json adıyla geri koyun.")
        return 1

    server = core.bind_server(store, args.port)
    if server is None:
        message_box(f"{args.port} ve sonraki {core.PORT_ATTEMPTS - 1} portun hepsi dolu. Kanban başlatılamadı.")
        return 1
    port = server.server_address[1]
    lock.publish_port(port)
    log(f"Başladı: http://127.0.0.1:{port}/ · veri: {store.file}")
    server.on_focus = bring_to_front
    threading.Thread(target=server.serve_forever, name="kanban-server", daemon=True).start()

    dark = system_prefers_dark()
    window = webview.create_window(
        APP_TITLE,
        f"http://127.0.0.1:{port}/",
        width=1400,
        height=900,
        min_size=(760, 520),
        maximized=True,
        text_select=True,
        zoomable=True,
        background_color="#101217" if dark else "#F2F3F7",
    )

    # Pencere kapanırken önce bekleyen değişiklik kaydedilir, sonra pencere kapanır.
    closing = {"ready": False, "busy": False}

    def run_js(script: str):
        """Sayfada betik çalıştırır; sayfa yanıt vermezse en fazla birkaç saniye bekler."""
        result = {}

        def target():
            result["value"] = window.evaluate_js(script)

        worker = threading.Thread(target=target, daemon=True)
        worker.start()
        worker.join(CLOSE_FLUSH_TIMEOUT_S)
        return result.get("value")

    def flush_then_close():
        try:
            pending = run_js("window.kanbanUnsavedCard ? window.kanbanUnsavedCard() : ''")
            if pending:
                answer = ask_unsaved_card(pending)
                log(f"Kapanış: kaydedilmemiş kart ({pending}), cevap: {answer}")
                if answer == "cancel":
                    return
                if answer == "save" and not run_js("window.kanbanSaveCard()"):
                    return  # Başlık boş: pencere açık kalır, uyarı kart penceresinde görünür.
                if answer == "discard":
                    run_js("window.kanbanDiscardCard()")
            started = time.monotonic()
            flushed = run_js("window.kanbanFlushSync ? window.kanbanFlushSync() : 'sayfa yüklenmemiş'")
            log(f"Kapanış: {flushed or 'zaman aşımı'} ({time.monotonic() - started:.2f} sn)")
            closing["ready"] = True
            window.destroy()
        finally:
            closing["busy"] = False

    def on_closing():
        if closing["ready"]:
            return True
        if not closing["busy"]:
            closing["busy"] = True
            threading.Thread(target=flush_then_close, daemon=True).start()
        return False  # Kapanmayı şimdilik durdur; kayıt bitince pencere kapatılacak.

    window.events.closing += on_closing

    # "Yedeği indir" düğmesi için dosya kaydetme penceresine izin ver.
    webview.settings["ALLOW_DOWNLOADS"] = True
    try:
        webview.start(
            gui="edgechromium",
            private_mode=False,  # tema ve seçili pano gibi tercihler hatırlansın
            storage_path=str(app_support_dir() / "WebView2"),
        )
    except Exception as exc:  # noqa: BLE001 - kullanıcıya anlaşılır bir mesaj göstermek için
        print(f"[HATA] Pencere açılamadı: {exc!r}", file=sys.stderr)
        message_box("Kanban penceresi açılamadı. Bilgisayarda Microsoft Edge WebView2 bileşeni "
                    "eksik olabilir.\n\nBu arada uygulamayı proje klasöründeki Kanban.bat ile "
                    "tarayıcıda kullanabilirsiniz.")
        return 1
    finally:
        server.shutdown()
        with store.lock:  # Süren bir kayıt varsa bitmesini bekle.
            pass
        server.server_close()
        lock.release()
    return 0


if __name__ == "__main__":
    sys.exit(main())
