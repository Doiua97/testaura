"""Compare each RGBA layer and cached nameplate with an independent release."""

import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import prepare

if __name__ == "__main__":
    base = Path(os.environ["BASELINE"]).resolve()
    assert base != Path(__file__).resolve().parents[1]
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None, args=["--disable-gpu"]
        )
        page = prepare(browser, errors)
        hd_base = Path(os.getenv("HD_BASELINE", str(base))).resolve()
        for file in ("dist/hd.js", "dist/pixel.js", "src/engine/labels.js"):
            page.route(
                "**/previous/" + file,
                lambda route: route.fulfill(
                    path=(hd_base if route.request.url.endswith("/dist/hd.js") else base)
                    / route.request.url.split("/previous/")[-1]
                ),
            )
        page.add_script_tag(path=str(Path(__file__).with_suffix(".js")))
        result = page.evaluate("compareLayers", int(os.getenv("TICKS", "120")))
        print(result)
        assert not errors and not result["mismatches"], errors
        assert result["native"] == 6 * int(os.getenv("TICKS", "120"))
        assert result["maps"] == 37 * 24
        assert result["turned"] == (37 * 3 * 2 - 2) * 12
        assert result["walkCopies"][1] == 12, result
        # 0.16 already shares the three walking poses. Keep that budget.
        assert result["walkBytes"][1] <= min(242880, result["walkBytes"][0]), result
        assert result["count"] == 37 and result["labels"] == 740
        assert result["layers"] == 74 * int(os.getenv("TICKS", "120"))
        browser.close()
