"""NI sprite directions, occlusion and shared surfaces in a real browser."""
import os
from pathlib import Path
from browser import READY, new_ids, old_ids, prepare
from playwright.sync_api import sync_playwright


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                     args=["--disable-gpu"])
        errors = []
        page = prepare(browser, errors, initial="p01", settings={"nick": False})
        page.add_script_tag(path=str(Path(__file__).with_suffix(".js")))
        result = page.evaluate("verifyDirections()")
        print(result)
        assert not errors, errors
        assert result["count"] == 37 and result["poses"] == result["wingPoses"] == 120 * 3 * 3 * 3
        page.close()
        page = prepare(browser, errors, initial="p19", settings={"nick": False})
        page.add_script_tag(path=str(Path(__file__).with_suffix(".js")))
        for aura in old_ids + new_ids:
            page.locator("#doiua-aura-lab #aura-select").select_option(aura)
            page.wait_for_function(READY)
            assert page.evaluate("verifyHdWalk()"), aura
        assert not errors, errors
        print("PASS HD movement, turns and animation", len(old_ids + new_ids))
        browser.close()
