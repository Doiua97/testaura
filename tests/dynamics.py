"""Render each mechanism in isolation and in a mixed, moving map without a game session."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import prepare

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
    errors = []
    page = prepare(browser, errors)
    page.add_script_tag(path=str(Path(__file__).with_suffix(".js")))
    print(page.evaluate("verifyDynamics()"))
    assert not errors, errors
    browser.close()
