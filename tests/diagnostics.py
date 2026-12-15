"""Exercise the published bundles via the existing loader and a controlled NI draw clock."""

import os
from playwright.sync_api import sync_playwright
from browser import prepare


def check(browser):
    errors = []
    page = prepare(browser, errors)
    page.set_viewport_size(dict(width=920, height=555))
    lab = page.locator("#doiua-aura-lab")
    page.evaluate("showOthers(2)")
    lab.locator(".tab").nth(1).click()
    lab.locator("#simulate").check()
    lab.locator("#sim-mode").select_option("pixel")
    page.wait_for_function("render().layers===9")
    page.evaluate("""()=>{
      // A call costs 0.01 ms. Only test the separation of costs, never benchmark this clock.
      window.t=10000;
      let calls=0;
      performance.now=()=>t+0.01*calls++;
      const g=document.querySelector('#GAME_CANVAS').getContext('2d');
      window.step=(dt=20)=>{
        t+=dt;
        calls=0;
        list=[hero,...extras];
        for(const f of callbacks.get('draw')||[]) f();
        for(const l of list) l.draw(g);
        return list.length-1-extras.length;
      };
      window.repeat=(n)=>{let layers;for(let i=0;i<n;i++)layers=step();return layers};
      repeat(50);
      window.before=JSON.stringify(saved);
      window.downloads=requestLog.length;
    }""")
    lab.get_by_text("Diagnostyka", exact=True).click()

    def metric(key):
        return lab.locator('[data-metric="' + key + '"]').inner_text()

    assert metric("fps") == "50,0"
    assert metric("hdMs") == "0,03 ms" and metric("pixelMs") == "0,06 ms"
    assert metric("drawn") == "3 / 3"
    assert metric("people") == "3 (1 + 2)"
    lab.get_by_text("Pamięć", exact=True).click()
    assert int(metric("buffers")) >= 3

    def mib(key):
        return float(metric(key).split()[0].replace(",", "."))

    parts = [mib(key) for key in ["decoded", "hdBytes", "pixelBytes", "labelBytes"]]
    assert min(parts[:3]) > 0 and abs(sum(parts) - mib("total")) < 0.03
    lab.get_by_text("Test A/B", exact=True).click()
    button = lab.locator("#compare")
    copy = lab.locator("#copy-result")

    def series():
        button.click()
        assert button.inner_text() == "Przerwij test"
        # Yield between bursts to let the asynchronous, verified WebP loader finish.
        for _ in range(160):
            page.evaluate("""()=>{
                const root = document.querySelector('#doiua-aura-lab').shadowRoot;
                const before = requestLog.length;
                for(let n=0;n<40;n++) {
                    if(window.testRoster){
                      if(n%4===0)root.querySelectorAll('.section-button')[2].click();
                      const title=root.querySelector('.test-info').textContent;
                      const pixel=title.includes('Próba 5 / 8')&&root.querySelector('.phase').textContent.includes('Etap');
                      const vary=pixel||title.includes('Próba 7 / 8');
                      window.extras=vary?testRoster.slice(0,[2,8,4][n%3]):testRoster;
                    }
                    if (Math.floor(t/600)%2) {
                      hero.rx = hero.rx>=11 ? 10 : hero.rx+0.125;
                      move((hero.rx-10)*32);
                    }
                    step(100);
                    if (requestLog.length!==before)break;
                }
                root.querySelectorAll('.section-button')[2].click();
            }""")
            if copy.is_visible():
                break
            page.wait_for_timeout(12)
        assert copy.is_visible(), lab.locator(".test-info").inner_text()
        return lab.locator(".report").input_value()

    report = series()
    assert "8/8 pomiarów" in report and report.count("Bez aur  ") == 8, report
    assert (
        "Doiua" not in report
        and "Tester" not in report
        and "orientacyjny" not in report
    )
    assert report.count("Różne wzory w pomiarze  ") == 8
    assert report.count("Ruch  bez aur ") == 8
    assert report.count("Bez zmiany pozycji  bez aur ") == 8
    assert "bez aur –" not in report and "z aurami –" not in report
    assert report.count("Aktywne grafiki i bufory  średnio ") == 8
    assert report.count("Warstwy aur  rysowania ") == 8
    assert report.count("Nowe warstwy / klatkę  średnio ") == 8
    assert "rysowania 0 " not in report and "wygenerowane 0 " not in report
    assert "Pamięć" in report and "100%" in report
    assert "NaN" not in report and "undefined" not in report
    parts = report.split("\n\n")[1:9]
    assert (
        "70%" in parts[0]
        and "70%" in parts[1]
        and "ramki wł. (1)" in parts[1]
        and "Relikwiarz Otchłani" in parts[1]
    )
    assert "HD 0 • pikselowe 1" in parts[2]
    assert "HD 3 • pikselowe 0" in parts[3]
    assert "HD 0 • pikselowe 3" in parts[4]
    assert "HD 2 • pikselowe 1" in parts[5]
    assert (
        "HD 70% i pikselowe 100%" in parts[5] and "HD 70% i pikselowe 100%" in parts[7]
    )
    assert "HD 3 • pikselowe 0" in parts[6] and "wzory 1 " in parts[6]
    assert "Różne wzory w pomiarze  1 • średnio 1,00" in parts[6]
    assert "Różne wzory w pomiarze  3 • średnio 3,00" in parts[3]
    assert "ramki wył." in parts[5] and "ramki wł. (3)" in parts[7]
    assert parts[5].splitlines()[2] == parts[7].splitlines()[2]
    # The fixture timer charges every layer the same amount, including names.
    assert "HD 0,04 ms" in parts[5] and "HD 0,06 ms" in parts[7]
    assert page.evaluate("step()") == 9
    assert page.evaluate("JSON.stringify(saved)===before")
    assert lab.locator("#simulate").is_checked()
    assert lab.locator("#sim-mode").input_value() == "pixel"
    assert lab.locator("#aura-select").input_value() == "abyss"
    assert lab.locator(".results").evaluate("(e)=>e.scrollWidth<=e.clientWidth")
    assert page.evaluate("requestLog.length===new Set(requestLog).size")
    page.evaluate(
        "Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>{window.copied=text}},configurable:true})"
    )
    copy.click()
    assert page.evaluate("window.copied") == report
    page.evaluate(
        "Object.defineProperty(navigator,'clipboard',{value:undefined,configurable:true})"
    )
    copy.click()
    assert lab.locator(".report").is_visible()
    for change in [
        "battle",
        "zoom",
        "character",
        "map",
        "hidden",
        "button",
        "tab",
        "close",
        "timeout",
    ]:
        button.click()
        assert page.evaluate("step()") == 2, change
        assert page.evaluate("repeat(70)") == 0, change
        if change == "battle":
            assert page.evaluate("setBattle(true);step()") == 0
            page.evaluate("setBattle(false)")
        elif change == "zoom":
            page.evaluate("Engine.zoomManager={getActualZoom:()=>1.5}")
        elif change == "character":
            page.evaluate("hero.d.id++")
        elif change == "map":
            page.evaluate("Engine.map.d={id:1234}")
        elif change == "hidden":
            page.evaluate("""()=>{
              Object.defineProperty(document,'hidden',{value:true,configurable:true});
              document.dispatchEvent(new Event('visibilitychange'));
              delete document.hidden;document.dispatchEvent(new Event('visibilitychange'));
            }""")
        elif change == "button":
            button.click()
        elif change == "tab":
            lab.get_by_text("Na żywo", exact=True).click()
            lab.get_by_text("Test A/B", exact=True).click()
        elif change == "close":
            lab.locator(".close").click()
            lab.locator(".toggle").click()
        elif change == "timeout":
            page.evaluate("t+=3000")
        assert page.evaluate("step()") == 9, change
        if change == "character":
            page.evaluate("hero.d.id--")
        # The panel normally refreshes once per second.
        lab.get_by_text("Test A/B", exact=True).click()
        assert button.is_enabled() and button.inner_text() == "Rozpocznij test", change
        assert not copy.is_visible(), change
    button.click()
    page.evaluate("repeat(1270)")
    button.click()
    assert "1/8 pomiarów" in lab.locator(".report").input_value()
    assert page.evaluate("step()") == 9
    lab.get_by_text("Symulacja", exact=True).click()
    lab.locator("#simulate").uncheck()
    page.evaluate("repeat(650)")
    lab.get_by_text("Diagnostyka", exact=True).click()
    lab.get_by_text("Pamięć", exact=True).click()
    assert metric("buffers") == "1" and mib("pixelBytes") == 0
    lab.locator(".tab").first.click()
    lab.locator("#aura-select").select_option("none")
    assert page.evaluate("step()") == 0
    lab.get_by_text("Diagnostyka", exact=True).click()
    lab.get_by_text("Test A/B", exact=True).click()
    assert button.is_enabled()
    page.evaluate("showOthers(0)")
    report = series()
    assert "3/8 pomiarów" in report and report.count("Pominięto") == 5, report
    assert (
        page.evaluate("step()") == 0
        and lab.locator("#aura-select").input_value() == "none"
    )
    assert not lab.locator("#simulate").is_checked()
    page.evaluate("showOthers(13);window.testRoster=extras.slice()")
    saved = page.evaluate("JSON.stringify(saved)")
    report = series()
    assert "8/8 pomiarów" in report and page.evaluate("step()") == 0
    parts = report.split("\n\n")[1:9]
    assert "HD 14 • pikselowe 0 • wzory 14 " in parts[3], report
    assert "HD 0 • pikselowe 14 • wzory 14 " in parts[4]
    assert "Różne wzory w pomiarze  3–9 • średnio " in parts[4], parts[4]
    assert "HD 7 • pikselowe 7 • wzory 14 " in parts[5]
    assert "wzory 1 " in parts[6]
    assert "Różne wzory w pomiarze  1 • średnio 1,00" in parts[6]
    assert "Gracze z aurą  3–9" in parts[6] and "pozostali 2–8" in parts[6], parts[6]
    assert "orientacyjny" in parts[6]
    assert "Gracze z aurą  14 • średnio 14,0" in parts[5]
    assert "Gracze z aurą  1 • średnio 1,0" in parts[0]
    assert "ramki wł. (14)" in parts[7], parts[7]
    assert parts[5].splitlines()[2] == parts[7].splitlines()[2]
    assert page.evaluate("JSON.stringify(window.saved)") == saved
    assert not lab.locator("#simulate").is_checked()
    assert not errors, errors
    page.close()
    print(
        "PASS 8 automatic A/B trials, walking, changing patterns and population, preserved settings, live timings, memory cleanup, copying, fallback, 9 interruptions, partial results, solo skips and restart from disabled"
    )


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None,
            headless=True,
            args=["--disable-gpu", "--disable-dev-shm-usage"],
        )
        check(browser)
        browser.close()
