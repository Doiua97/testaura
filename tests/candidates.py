"""Renderer experiments. Only localhost assets, no client session or network."""
import os
from pathlib import Path
from functools import partial
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright

class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(Quiet, directory=root))
Thread(target=server.serve_forever, daemon=True).start()
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-gpu"])
        page = browser.new_page()
        page.goto(f"http://127.0.0.1:{server.server_port}/tests/candidates.js")
        for mode in os.getenv("MODES","raster worker balance").split():
            result = page.evaluate("""async mode => (await import('/tests/candidates.js'))[mode]()""",mode)
            print(mode,result,flush=True)
        browser.close()
finally:
    server.shutdown()
    server.server_close()
