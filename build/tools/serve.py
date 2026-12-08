"""Preview server for the invite: serves site/ on http://127.0.0.1:5173 and tells the browser never to keep
a copy, so a reload always shows the latest files. For previewing only; real hosting sets its own caching.

    python3 -I build/tools/serve.py [port]
"""
import functools
import http.server
import os
import sys

SITE = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), "site")


class NoStore(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 5173
    handler = functools.partial(NoStore, directory=SITE)
    with http.server.ThreadingHTTPServer(("127.0.0.1", port), handler) as httpd:
        print("Serving %s on http://127.0.0.1:%d" % (SITE, port), flush=True)
        httpd.serve_forever()


if __name__ == "__main__":
    main()
