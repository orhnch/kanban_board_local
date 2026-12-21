#!/usr/bin/env python3
"""Yerel Kanban sunucusu.

Yalnızca Python standart kütüphanesini kullanır. Arayüzü web/ klasöründen sunar,
verileri data/board.json dosyasında tutar ve yalnızca bu bilgisayardan
(127.0.0.1) erişilebilir.

Kullanım:
    python server.py               # sunucuyu başlatır ve tarayıcıyı açar
    python server.py --no-browser  # tarayıcıyı açmadan başlatır
    python server.py --port 9000   # farklı port
"""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import sys
import tempfile
import threading
import time
import uuid
import webbrowser
from datetime import date, datetime
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen

APP_ID = "yerel-kanban"
SCHEMA_VERSION = 1
# Kanban.exe olarak paketlendiğinde arayüz dosyaları paketin içinden okunur,
# veriler ise exe'nin yanındaki data klasöründe tutulur.
FROZEN = getattr(sys, "frozen", False)
APP_DIR = Path(sys.executable).resolve().parent if FROZEN else Path(__file__).resolve().parent
WEB_DIR = Path(getattr(sys, "_MEIPASS", APP_DIR)) / "web"
DEFAULT_DATA_DIR = APP_DIR / "data"
DEFAULT_PORT = 8765
PORT_ATTEMPTS = 10
MAX_BODY_BYTES = 50 * 1024 * 1024
KEEP_BACKUPS = 30


class DataFileError(Exception):
    """Veri dosyası okunamadığında ya da bozuk olduğunda fırlatılır."""


def now_iso() -> str:
    return datetime.now().astimezone().isoformat(timespec="seconds")


def new_id() -> str:
    return uuid.uuid4().hex[:12]


def atomic_write(path: Path, content: bytes) -> None:
    """Dosyayı yarım kalmayacak şekilde yazar.

    İçerik önce geçici dosyaya yazılır ve diske indirilir (fsync), ancak ondan
    sonra asıl dosyanın yerine konur. Elektrik tam o anda kesilse bile dosya ya
    eski ya da yeni hâliyle kalır; boş ya da yarım bir dosya ortaya çıkmaz.
    """
    tmp = path.with_name(path.name + ".tmp")
    with open(tmp, "wb") as fh:
        fh.write(content)
        fh.flush()
        os.fsync(fh.fileno())
    for attempt in range(5):
        try:
            os.replace(tmp, path)
            return
        except PermissionError:
            # OneDrive ya da virüs tarayıcısı dosyayı kısa süre kilitleyebilir.
            if attempt == 4:
                raise
            time.sleep(0.2 * (attempt + 1))


def default_data() -> dict:
    def column(name: str, done: bool = False) -> dict:
        return {"id": new_id(), "name": name, "wipLimit": None, "done": done, "cards": []}

    return {
        "boards": [
            {
                "id": new_id(),
                "name": "İşlerim",
                "createdAt": now_iso(),
                "columns": [
                    column("Yapılacaklar"),
                    column("Devam Ediyor"),
                    column("Tamamlandı", done=True),
                ],
                "archive": [],
            }
        ]
    }


def validate_data(data) -> str | None:
    """Verinin temel yapısını denetler. Sorun varsa açıklamasını döndürür."""
    if not isinstance(data, dict) or not isinstance(data.get("boards"), list):
        return "'boards' listesi bulunamadı"
    for board in data["boards"]:
        if not isinstance(board, dict) or not isinstance(board.get("id"), str):
            return "Geçersiz pano kaydı"
        if not isinstance(board.get("columns"), list):
            return f"'{board.get('name', board['id'])}' panosunda sütun listesi yok"
        for column in board["columns"]:
            if not isinstance(column, dict) or not isinstance(column.get("cards"), list):
                return "Geçersiz sütun kaydı"
        if not isinstance(board.get("archive", []), list):
            return "Geçersiz arşiv kaydı"
    return None


class Store:
    """Veri dosyasını okuyup yazan, sürüm (rev) takibi yapan basit depo.

    Her başarılı kayıtta rev bir artar. İstemci, elindeki rev ile kayıt ister;
    arada başka bir sekme kaydetmişse istek reddedilir (409) ve güncel veri
    döndürülür. Böylece iki sekme birbirinin değişikliğini sessizce ezmez.
    """

    def __init__(self, data_dir: Path):
        self.data_dir = data_dir
        self.file = data_dir / "board.json"
        self.backup_dir = data_dir / "backups"
        self.lock = threading.Lock()
        self.data_dir.mkdir(parents=True, exist_ok=True)

        if self.file.exists():
            try:
                raw = json.loads(self.file.read_text(encoding="utf-8"))
                data = raw["data"]
                rev = int(raw.get("rev", 0))
            except (OSError, ValueError, KeyError, TypeError, AttributeError) as exc:
                raise DataFileError(f"{self.file} okunamadı: {exc}") from exc
            problem = validate_data(data)
            if problem:
                raise DataFileError(f"{self.file} geçersiz: {problem}")
            self.data, self.rev, self.saved_at = data, rev, raw.get("savedAt")
        else:
            self.data, self.rev, self.saved_at = default_data(), 0, now_iso()
            self._write(self.data, self.rev, self.saved_at)

    def snapshot(self) -> dict:
        with self.lock:
            return {"rev": self.rev, "savedAt": self.saved_at, "data": self.data}

    def save(self, base_rev: int, data: dict) -> tuple[bool, dict]:
        with self.lock:
            if base_rev != self.rev:
                return False, {"rev": self.rev, "savedAt": self.saved_at, "data": self.data}
            self._backup_daily()
            rev, saved_at = self.rev + 1, now_iso()
            self._write(data, rev, saved_at)
            self.data, self.rev, self.saved_at = data, rev, saved_at
            return True, {"rev": rev, "savedAt": saved_at}

    def _write(self, data: dict, rev: int, saved_at: str) -> None:
        payload = {
            "app": APP_ID,
            "schema": SCHEMA_VERSION,
            "rev": rev,
            "savedAt": saved_at,
            "data": data,
        }
        atomic_write(self.file, json.dumps(payload, ensure_ascii=False, indent=2).encode("utf-8"))

    def _backup_daily(self) -> None:
        """Günün ilk kaydından önce mevcut dosyanın bir kopyasını alır."""
        if not self.file.exists():
            return
        target = self.backup_dir / f"board-{date.today().isoformat()}.json"
        if target.exists():
            return
        try:
            self.backup_dir.mkdir(parents=True, exist_ok=True)
            # Yedek de aynı yolla yazılır: yarım kalmış bir yedek, o günün
            # yedeği alınmış sayılıp bir daha denenmezdi.
            atomic_write(target, self.file.read_bytes())
            for old in sorted(self.backup_dir.glob("board-*.json"))[:-KEEP_BACKUPS]:
                old.unlink(missing_ok=True)
        except OSError as exc:
            print(f"[UYARI] Yedek alınamadı: {exc}", file=sys.stderr)


class InstanceLock:
    """Aynı veri klasörünü aynı anda yalnızca bir Kanban'ın kullanmasını sağlar.

    İki sunucu aynı board.json'a yazarsa birbirinin değişikliklerini ezer. Kilit
    dosyası geçici klasörde durur (OneDrive klasöründe kilitli dosya bırakmamak
    için) ve süreç kapandığında işletim sistemi kilidi kendiliğinden bırakır.
    """

    def __init__(self, data_dir: Path):
        key = hashlib.sha1(str(data_dir).lower().encode("utf-8")).hexdigest()[:12]
        base = Path(tempfile.gettempdir())
        self.lock_path = base / f"yerel-kanban-{key}.lock"
        self.info_path = base / f"yerel-kanban-{key}.json"
        self._handle = None

    def acquire(self) -> bool:
        handle = open(self.lock_path, "a+b")  # noqa: SIM115 - süreç boyunca açık kalmalı
        try:
            if os.name == "nt":
                import msvcrt

                handle.seek(0)
                msvcrt.locking(handle.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl

                fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except OSError:
            handle.close()
            return False
        self._handle = handle
        return True

    def publish_port(self, port: int) -> None:
        self.info_path.write_text(json.dumps({"port": port, "pid": os.getpid()}), encoding="utf-8")

    def running_port(self) -> int | None:
        """Kilidi tutan Kanban'ın portu."""
        try:
            return int(json.loads(self.info_path.read_text(encoding="utf-8"))["port"])
        except (OSError, ValueError, KeyError, TypeError):
            return None

    def release(self) -> None:
        if self._handle is None:
            return
        try:
            self.info_path.unlink(missing_ok=True)
        except OSError:
            pass
        self._handle.close()
        self._handle = None


class KanbanHandler(SimpleHTTPRequestHandler):
    server_version = "YerelKanban/1.0"
    # Windows kayıt defteri bazen .js için yanlış tür döndürür; açıkça belirtiyoruz.
    extensions_map = {
        **SimpleHTTPRequestHandler.extensions_map,
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".json": "application/json",
        ".svg": "image/svg+xml",
    }

    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(WEB_DIR), **kwargs)

    @property
    def store(self) -> Store:
        return self.server.store

    def log_message(self, format, *args):  # noqa: A002 - üst sınıftaki imza
        pass  # Her isteği konsola yazmıyoruz.

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

    def _request_allowed(self) -> bool:
        """Yalnızca 127.0.0.1/localhost üzerinden gelen istekleri kabul eder.

        Başka bir sitenin tarayıcı üzerinden bu sunucuya istek atmasını
        (DNS rebinding, CSRF) engeller.
        """
        host = (self.headers.get("Host") or "").lower()
        if host not in self.server.allowed_hosts:
            return False
        origin = self.headers.get("Origin")
        return origin is None or origin.lower() in self.server.allowed_origins

    def _send_json(self, status: int, payload: dict) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if not self._request_allowed():
            return self.send_error(HTTPStatus.FORBIDDEN)
        path = self.path.split("?", 1)[0]
        if path == "/api/ping":
            return self._send_json(HTTPStatus.OK, {"app": APP_ID})
        if path == "/api/state":
            return self._send_json(HTTPStatus.OK, self.store.snapshot())
        if path.startswith("/api/"):
            return self._send_json(HTTPStatus.NOT_FOUND, {"error": "Bulunamadı"})
        return super().do_GET()

    def do_HEAD(self):
        if not self._request_allowed():
            return self.send_error(HTTPStatus.FORBIDDEN)
        return super().do_HEAD()

    def do_POST(self):
        if not self._request_allowed():
            return self._send_json(HTTPStatus.FORBIDDEN, {"error": "İzin verilmeyen istek"})
        if self.path.split("?", 1)[0] == "/api/focus":
            # Kanban ikinci kez başlatıldığında açık pencereyi öne getirir.
            callback = self.server.on_focus
            return self._send_json(HTTPStatus.OK, {"focused": bool(callback and callback())})
        return self._send_json(HTTPStatus.NOT_FOUND, {"error": "Bulunamadı"})

    def do_PUT(self):
        if not self._request_allowed():
            return self._send_json(HTTPStatus.FORBIDDEN, {"error": "İzin verilmeyen istek"})
        if self.path.split("?", 1)[0] != "/api/state":
            return self._send_json(HTTPStatus.NOT_FOUND, {"error": "Bulunamadı"})
        if "application/json" not in (self.headers.get("Content-Type") or ""):
            return self._send_json(HTTPStatus.UNSUPPORTED_MEDIA_TYPE, {"error": "JSON bekleniyor"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
        except ValueError:
            length = 0
        if length <= 0 or length > MAX_BODY_BYTES:
            return self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Geçersiz istek boyutu"})
        try:
            body = json.loads(self.rfile.read(length).decode("utf-8"))
            base_rev = int(body["rev"])
            data = body["data"]
        except (ValueError, KeyError, TypeError, UnicodeDecodeError):
            return self._send_json(HTTPStatus.BAD_REQUEST, {"error": "Geçersiz istek gövdesi"})
        problem = validate_data(data)
        if problem:
            return self._send_json(HTTPStatus.BAD_REQUEST, {"error": problem})
        try:
            ok, result = self.store.save(base_rev, data)
        except OSError as exc:
            print(f"[HATA] Veri dosyası yazılamadı: {exc}", file=sys.stderr)
            return self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": "Veri dosyası yazılamadı"})
        self._send_json(HTTPStatus.OK if ok else HTTPStatus.CONFLICT, result)


class KanbanServer(ThreadingHTTPServer):
    daemon_threads = True
    # Windows'ta SO_REUSEADDR, kullanımda olan bir portu ikinci kez açmaya izin
    # verir; bunu istemiyoruz.
    allow_reuse_address = os.name != "nt"

    def __init__(self, address: tuple[str, int], store: Store):
        super().__init__(address, KanbanHandler)
        self.store = store
        self.on_focus = None  # Masaüstü uygulaması pencereyi öne getiren bir işlev atar.
        port = self.server_address[1]
        self.allowed_hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}
        self.allowed_origins = {f"http://{host}" for host in self.allowed_hosts}


def bind_server(store: Store, first_port: int) -> KanbanServer | None:
    """İlk boş portta sunucuyu açar; hiçbiri boş değilse None döndürür."""
    for port in range(first_port, first_port + PORT_ATTEMPTS):
        try:
            return KanbanServer(("127.0.0.1", port), store)
        except OSError:
            continue
    return None


def is_kanban_running(port: int) -> bool:
    try:
        with urlopen(f"http://127.0.0.1:{port}/api/ping", timeout=1) as res:
            return json.loads(res.read()).get("app") == APP_ID
    except (URLError, OSError, ValueError, AttributeError):
        return False


def request_focus(port: int) -> bool:
    """Çalışan Kanban'dan penceresini öne getirmesini ister. Pencere yoksa False döner."""
    if os.name == "nt":
        import ctypes

        # Çalışan sürecin öne gelmesine izin ver (Windows aksi hâlde engeller).
        ctypes.windll.user32.AllowSetForegroundWindow(-1)
    try:
        req = Request(f"http://127.0.0.1:{port}/api/focus", data=b"", method="POST")
        with urlopen(req, timeout=2) as res:
            return bool(json.loads(res.read()).get("focused"))
    except (URLError, OSError, ValueError, AttributeError):
        return False


def main() -> int:
    parser = argparse.ArgumentParser(description="Yerel Kanban sunucusu")
    parser.add_argument("--port", type=int, default=DEFAULT_PORT, help=f"port (varsayılan {DEFAULT_PORT})")
    parser.add_argument("--data-dir", default=str(DEFAULT_DATA_DIR), help="veri klasörü (varsayılan ./data)")
    parser.add_argument("--no-browser", action="store_true", help="tarayıcıyı otomatik açma")
    args = parser.parse_args()

    if sys.stdout is not None:
        sys.stdout.reconfigure(errors="replace")

    data_dir = Path(args.data_dir).expanduser().resolve()
    lock = InstanceLock(data_dir)
    if not lock.acquire():
        port = lock.running_port()
        if port and is_kanban_running(port):
            url = f"http://127.0.0.1:{port}/"
            print(f"Kanban zaten çalışıyor: {url}")
            if not args.no_browser and not request_focus(port):
                webbrowser.open(url)
            return 0
        print(f"[HATA] {data_dir} klasörünü başka bir Kanban kullanıyor ama ona ulaşılamadı.")
        return 1

    try:
        store = Store(data_dir)
    except DataFileError as exc:
        print(f"[HATA] {exc}")
        print("Dosyayı düzeltin ya da data/backups klasöründeki bir yedeği board.json adıyla geri koyun.")
        return 1

    server = bind_server(store, args.port)
    if server is None:
        print(f"[HATA] {args.port}-{args.port + PORT_ATTEMPTS - 1} arasındaki portların hepsi dolu. "
              "--port ile başka bir port deneyin.")
        return 1
    lock.publish_port(server.server_address[1])

    url = f"http://127.0.0.1:{server.server_address[1]}/"
    print("Yerel Kanban çalışıyor")
    print(f"  Adres : {url}")
    print(f"  Veri  : {store.file}")
    print("Kapatmak için bu pencereyi kapatın ya da Ctrl+C'ye basın.")

    if not args.no_browser:
        threading.Timer(0.4, webbrowser.open, args=(url,)).start()

    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nKapatılıyor...")
    finally:
        server.server_close()
        lock.release()
    return 0


if __name__ == "__main__":
    sys.exit(main())
