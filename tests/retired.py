"""A saved retired ID should never request the map module or leave an empty option."""
import os
from playwright.sync_api import sync_playwright
from browser import prepare

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=['--disable-gpu'])
    errors = []
    for i in range(7,14):
        page = prepare(browser, errors, initial=f'c{i:02}',settings={'scale':85,'atmosphere':False})
        ui = page.locator('#doiua-aura-lab')
        assert ui.locator('#aura-select').input_value() == 'p01'
        assert ui.locator('#aura-select option[value^="c"], #sim-mode option[value="contour"]').count()==0
        assert ui.locator('#aura-atmosphere').is_checked() is False
        assert page.evaluate("!requestLog.includes('dist/map.js') && render().layers===3")
        page.close()
    assert not errors, errors
    browser.close()
    print("PASS c07–c13 fallback, retained sky switch, no contour download")
