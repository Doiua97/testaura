"""Exercise the published bundles via the existing loader and a controlled NI draw clock."""

import os
from playwright.sync_api import sync_playwright
from browser import prepare, pixel_ids


def check(browser):
    errors = []
    page = prepare(browser, errors)
    page.set_viewport_size(dict(width=920, height=555))
    lab = page.locator("#doiua-aura-lab")
    page.evaluate("showOthers(2)")
    lab.locator(".tab").nth(1).click()
    lab.locator("#simulate").check()
    lab.locator("#sim-mode").select_option("pixel")
    page.wait_for_function("render().layers===10")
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
    assert metric("pixelMs") == "0,09 ms"
    assert metric("drawn") == "3 / 3"
    assert metric("people") == "3 (1 + 2)"
    lab.get_by_text("Pamięć", exact=True).click()
    assert int(metric("buffers")) == int(metric("groups"))

    def mib(key):
        return float(metric(key).split()[0].replace(",", "."))

    assert mib("pixelBytes")>0 and mib("total")>=mib("pixelBytes")
    lab.get_by_text("Test A/B", exact=True).click()
    button = lab.locator("#compare")
    copy = lab.locator("#copy-result")

    def series():
        button.click()
        assert button.inner_text() == "Przerwij test"
        for _ in range(160):
            page.evaluate("""()=>{
                const root = document.querySelector('#doiua-aura-lab').shadowRoot;
                const before = requestLog.length;
                for(let n=0;n<40;n++) {
                    if(window.testRoster){
                      if(n%4===0)root.querySelectorAll('.section-button')[2].click();
                      const title=root.querySelector('.test-info').textContent;
                      const pixel=title.includes('Próba 5 / 6')&&root.querySelector('.phase').textContent.includes('Etap');
                      const vary=pixel||title.includes('Próba 6 / 6');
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
    assert "6/6 pomiarów" in report and report.count("Bez aur  ") == 6, report
    assert (
        "Doiua" not in report
        and "Tester" not in report
        and "orientacyjny" not in report
    )
    assert report.count("Różne wzory w pomiarze  ") == 6
    assert report.count("Ruch  bez aur ") == 6
    assert report.count("Bez zmiany pozycji  bez aur ") == 6
    assert "bez aur –" not in report and "z aurami –" not in report
    assert report.count("Bufory Canvas  średnio ") == 6
    assert report.count("Warstwy aur  rysowania ") == 6
    assert report.count("Nowe warstwy / klatkę  średnio ") == 6
    assert "rysowania 0 " not in report and report.count("wygenerowane 0 ")==1
    assert "Pamięć" in report and "100%" in report
    assert "NaN" not in report and "undefined" not in report
    parts = report.split("\n\n")[1:7]
    assert "baza 85% • skala własnej aury 55,25%" in parts[0], parts[0]
    assert "baza 85% • skala własnej aury 85%" in parts[1]
    assert "65%" in parts[0] and "100%" in parts[1] and "145%" in parts[2]
    assert "Sam obrys postaci" in parts[3] and "bez obrysu 0" in parts[3]
    assert "Grupa pikselowa" in parts[4] and "pikselowe 3" in parts[4] and "wzory 3 " in parts[4]
    assert "pikselowe 3" in parts[5] and "wzory 1 " in parts[5]
    assert "Różne wzory w pomiarze  1 • średnio 1,00" in parts[5]
    assert "Różne wzory w pomiarze  3 • średnio 3,00" in parts[4]
    assert "ramki" not in report and "HD" not in report
    assert "pikselowe 0,09 ms" in parts[5]
    assert page.evaluate("step()") == 10
    assert page.evaluate("JSON.stringify(saved)===before")
    assert lab.locator("#simulate").is_checked()
    assert lab.locator("#sim-mode").input_value() == "pixel"
    assert lab.locator("#aura-select").input_value() == "p01"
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
        assert page.evaluate("step()") == 4, change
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
        assert page.evaluate("step()") == 10, change
        if change == "character":
            page.evaluate("hero.d.id--")
        # The panel normally refreshes once per second.
        lab.get_by_text("Test A/B", exact=True).click()
        assert button.is_enabled() and button.inner_text() == "Rozpocznij test", change
        assert not copy.is_visible(), change
    button.click()
    page.evaluate("repeat(1270)")
    button.click()
    assert "1/6 pomiarów" in lab.locator(".report").input_value()
    assert page.evaluate("step()") == 10
    lab.get_by_text("Symulacja", exact=True).click()
    lab.locator("#simulate").uncheck()
    page.evaluate("repeat(650)")
    lab.get_by_text("Diagnostyka", exact=True).click()
    lab.get_by_text("Pamięć", exact=True).click()
    assert metric("buffers") == "1" and mib("pixelBytes") > 0
    lab.locator(".tab").first.click()
    lab.locator("#aura-select").select_option("none")
    assert page.evaluate("step()") == 0
    lab.get_by_text("Diagnostyka", exact=True).click()
    lab.get_by_text("Test A/B", exact=True).click()
    assert button.is_enabled()
    page.evaluate("showOthers(0)")
    report = series()
    assert "6/6 pomiarów" in report and report.count("Symulacja +9") == 2, report
    assert (
        page.evaluate("step()") == 0
        and lab.locator("#aura-select").input_value() == "none"
    )
    assert not lab.locator("#simulate").is_checked()
    page.evaluate("showOthers(13);window.testRoster=extras.slice()")
    saved = page.evaluate("JSON.stringify(saved)")
    report = series()
    assert "6/6 pomiarów" in report and page.evaluate("step()") == 0
    parts = report.split("\n\n")[1:7]
    assert f"pikselowe 14 • wzory {min(14, len(pixel_ids))} " in parts[4]
    assert "Różne wzory w pomiarze  3–9 • średnio " in parts[4], parts[4]
    assert "wzory 1 " in parts[5]
    assert "Różne wzory w pomiarze  1 • średnio 1,00" in parts[5]
    assert "Gracze z aurą  3–9" in parts[5] and "pozostali 2–8" in parts[5], parts[5]
    assert "orientacyjny" in parts[5]
    assert "Gracze z aurą  1 • średnio 1,0" in parts[0]
    assert page.evaluate("JSON.stringify(window.saved)") == saved
    assert not lab.locator("#simulate").is_checked()
    assert not errors, errors
    page.close()
    print(
        "PASS 6 automatic A/B trials, walking, changing patterns and population, preserved settings, live timings, memory cleanup, copying, fallback, 9 interruptions, partial results, solo simulation and restart from disabled"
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
