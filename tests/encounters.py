"""Compare synthetic walks and active memory with a previous release."""

import os
import statistics
from pathlib import Path
from browser import prepare
from playwright.sync_api import sync_playwright


if __name__ == "__main__":
    base = Path(os.environ["BASELINE"]).resolve()
    assert base != Path(__file__).resolve().parents[1]
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None, args=["--disable-gpu"]
        )
        page = prepare(browser, errors)
        page.route(
            "**/previous/dist/*",
            lambda route: route.fulfill(path=base / route.request.url.split("/previous/")[-1]),
        )
        page.add_script_tag(path=str(Path(__file__).with_suffix(".js")))
        data = page.evaluate("timeEncounters", int(os.getenv("TRIALS", "6")))
        assert not errors, errors
        for key in dict.fromkeys(r["key"] for r in data):
            rows = [r for r in data if r["key"] == key]
            assert len({r["generated"] for r in rows}) == 1
            for i, label in enumerate(["baseline", "current"]):
                sample = [r for r in rows if r["i"] == i]
                mean, p95, size = [
                    statistics.median(r[field] for r in sample)
                    for field in ("mean", "p95", "bytes")
                ]
                print(f"{key} {label} {mean:.4f} ms P95 {p95:.3f} ms {size} B")
        browser.close()
