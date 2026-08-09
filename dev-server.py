"""Static dev server for the Dimitri's concept site.

Plain `python -m http.server` sends no cache headers, so browsers guess — and
kept serving a stale css/main.css after every edit. This sends no-store on
everything, so a normal refresh always shows the current files.

    python dev-server.py [port]
"""
import sys
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path

ROOT = Path(__file__).resolve().parent


class NoCacheHandler(SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store, must-revalidate")
        self.send_header("Pragma", "no-cache")
        self.send_header("Expires", "0")
        super().end_headers()

    def log_message(self, fmt, *args):          # quieter than the default
        if "GET /assets/frames/" in (fmt % args):
            return
        super().log_message(fmt, *args)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    handler = partial(NoCacheHandler, directory=str(ROOT))
    print(f"serving {ROOT} on http://localhost:{port}  (no-store)")
    # Threading matters: a single-threaded HTTPServer is blocked completely by
    # one keep-alive connection, which is exactly what a browser holds open.
    # Bind every interface too, so clients resolving localhost to ::1 still land.
    server = ThreadingHTTPServer(("", port), handler)
    server.daemon_threads = True
    server.serve_forever()
