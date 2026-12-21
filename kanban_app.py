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

# Masaüstü uygulamasının kendi mesaj kutuları. Arayüzün metinleri web/app.js'te.
TEXTS = {
    "tr": {
        "unsaved_new": "Yeni kart henüz eklenmedi.",
        "unsaved_edit": "Açık karttaki değişiklikler kaydedilmedi.",
        "unsaved_question": "Kapatmadan önce kaydedilsin mi?",
        "data_dir_busy": "Bu veri klasörünü başka bir Kanban kullanıyor ama ona ulaşılamadı:\n{data_dir}",
        "data_file_error": "{error}\n\nDosyayı düzeltin ya da data\\backups klasöründeki bir yedeği "
        "board.json adıyla geri koyun.",
        "ports_busy": "{port} ve sonraki {more} portun hepsi dolu. Kanban başlatılamadı.",
        "webview_missing": "Kanban penceresi açılamadı. Bilgisayarda Microsoft Edge WebView2 bileşeni "
        "eksik olabilir.\n\nBu arada uygulamayı proje klasöründeki Kanban.bat ile tarayıcıda "
        "kullanabilirsiniz.",
    },
    "en": {
        "unsaved_new": "The new card has not been added yet.",
        "unsaved_edit": "Changes to the open card have not been saved.",
        "unsaved_question": "Save before closing?",
        "data_dir_busy": "Another Kanban is using this data folder but could not be reached:\n{data_dir}",
        "data_file_error": "{error}\n\nFix the file, or copy a backup from the data\\backups folder "
        "back as board.json.",
        "ports_busy": "Port {port} and the next {more} ports are all in use. Kanban could not start.",
        "webview_missing": "The Kanban window could not be opened. The Microsoft Edge WebView2 "
        "component may be missing on this computer.\n\nIn the meantime, you can use the app in "
        "your browser with Kanban.bat from the project folder.",
    },
}


def windows_lang() -> str:
    """Windows'un görüntüleme dili Türkçeyse "tr", değilse "en"."""
    if os.name != "nt":
        return "en"
    try:
        lang_id = ctypes.windll.kernel32.GetUserDefaultUILanguage()
    except (AttributeError, OSError):
        return "tr"
    return "tr" if lang_id & 0x3FF == 0x1F else "en"  # 0x1F: LANG_TURKISH


def text(key: str, lang: str | None = None, **values) -> str:
    table = TEXTS.get(lang or windows_lang(), TEXTS["en"])
    return table[key].format(**values)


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


def ask_unsaved_card(kind: str, lang: str | None) -> str:
    """Kapanışta, açık kart penceresinde kaydedilmemiş bir şey varsa Evet / Hayır / İptal sorar.

    lang, arayüzde seçili dildir. Düğme adlarını Windows kendi diline göre yazar.
    Dönüş: "save" (kaydet ve kapat), "discard" (kaydetmeden kapat) ya da "cancel" (açık kal).
    """
    if os.name != "nt":
        return "save"
    from ctypes import wintypes

    first = text("unsaved_new" if kind == "new" else "unsaved_edit", lang)
    message = f"{first}\n\n{text('unsaved_question', lang)}"
    user32 = ctypes.windll.user32
    user32.MessageBoxW.argtypes = [wintypes.HWND, wintypes.LPCWSTR, wintypes.LPCWSTR, wintypes.UINT]
    mb_yesnocancel, mb_iconwarning = 0x03, 0x30
    answer = user32.MessageBoxW(find_own_window(), message, APP_TITLE, mb_yesnocancel | mb_iconwarning)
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
        message_box(text("data_dir_busy", data_dir=data_dir))
        return 1

    try:
        store = core.Store(data_dir)
    except core.DataFileError as exc:
        message_box(text("data_file_error", error=exc))
        return 1

    server = core.bind_server(store, args.port)
    if server is None:
        message_box(text("ports_busy", port=args.port, more=core.PORT_ATTEMPTS - 1))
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
                lang = run_js("window.kanbanLang ? window.kanbanLang() : ''") or None
                answer = ask_unsaved_card(pending, lang)
                log(f"Kapanış: kaydedilmemiş kart ({pending}, dil: {lang}), cevap: {answer}")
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
        message_box(text("webview_missing"))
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
