"""Local dev server: build, serve dist/ and rebuild when sources change.

    python3 dev.py            # http://localhost:8000
    PORT=3000 python3 dev.py

Uses only the standard library (polls file mtimes, no extra packages).
"""
import functools
import http.server
import os
import subprocess
import sys
import threading
import time
from pathlib import Path

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
WATCH = [ROOT / "content", ROOT / "templates", ROOT / "static", ROOT / "build.py"]
PORT = int(os.environ.get("PORT", "8000"))


def snapshot():
    mtimes = {}
    for p in WATCH:
        files = [p] if p.is_file() else (f for f in p.rglob("*") if f.is_file())
        for f in files:
            try:
                mtimes[f] = f.stat().st_mtime
            except FileNotFoundError:
                pass
    return mtimes


def build():
    env = {**os.environ, "BASE_PATH": ""}
    start = time.time()
    r = subprocess.run([sys.executable, str(ROOT / "build.py")], env=env, cwd=ROOT)
    status = "ok" if r.returncode == 0 else f"FAILED (exit {r.returncode})"
    print(f"[dev] build {status} in {time.time() - start:.1f}s", flush=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass  # keep the terminal for build output

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def make_server():
    """Bind PORT, or the next free port if it is taken."""
    handler = functools.partial(Handler, directory=str(DIST))
    for port in range(PORT, PORT + 20):
        try:
            return http.server.ThreadingHTTPServer(("", port), handler), port
        except OSError:
            print(f"[dev] port {port} is in use, trying {port + 1}", flush=True)
    sys.exit(f"[dev] no free port in {PORT}-{PORT + 19}")


def main():
    build()
    httpd, port = make_server()
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    print(f"[dev] serving http://localhost:{port}  (watching content/, templates/, static/, build.py)", flush=True)
    last = snapshot()
    try:
        while True:
            time.sleep(1)
            now = snapshot()
            if now != last:
                changed = [str(f.relative_to(ROOT)) for f in set(now) ^ set(last) | {f for f in now if last.get(f) != now[f]}]
                print(f"[dev] changed: {', '.join(sorted(changed)[:5])}{' …' if len(changed) > 5 else ''}", flush=True)
                build()
                last = snapshot()
    except KeyboardInterrupt:
        print("\n[dev] stopped")


if __name__ == "__main__":
    main()
