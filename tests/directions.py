"""NI sprite directions, occlusion and shared surfaces in a real browser."""
import os
from pathlib import Path
from browser import prepare, pixel_ids
from playwright.sync_api import sync_playwright


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),
                                     args=["--disable-gpu"])
        errors = []
        page = prepare(browser, errors, initial="p01", settings={"nick": False, "ground": False, "atmosphere": False})
        page.add_script_tag(path=str(Path(__file__).with_suffix(".js")))
        result = page.evaluate("verifyDirections()")
        print(result)
        assert not errors, errors
        assert result["count"] == len(pixel_ids) and result["poses"] == result["wingPoses"] == 120 * 3 * 3 * 3
        browser.close()
