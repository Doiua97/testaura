"""Two runs through the actual loader, with different populations on the live map."""

import os
from playwright.sync_api import sync_playwright
from browser import prepare


def start(browser, errors, saved):
    page = prepare(browser, errors, initial="p01", settings=saved)
    page.set_viewport_size(dict(width=920, height=555))
    lab = page.locator("#doiua-aura-lab")
    lab.get_by_text("Diagnostyka", exact=True).click()
    lab.get_by_text("Silnik", exact=True).click()
    page.evaluate("""()=>{
      window.ui=document.querySelector('#doiua-aura-lab').shadowRoot;
      window.running=()=>!ui.querySelector('#bench-stop').hidden;
      window.step=()=>{
        list=[hero,...extras];
        const initial=list.length;
        for(const callback of callbacks.get('draw')||[])callback();
        if(running()&&list.length!==initial)throw Error('Synthetic layer on client map');
      };
      window.readReport=()=>ui.querySelector('.bench-report').value;
      window.plain=new Set();
      const create=document.createElement.bind(document);
      document.createElement=(type,...args)=>{
        const el=create(type,...args);
        if(type==='canvas'){
          const orig=el.getContext;
          el.getContext=function(...params){
            if(this.width===1080 && this.height===850)plain.add(this);
            return orig.apply(this,params);
          };
        }
        return el;
      }
    }""")
    return page, lab


def check(browser):
    errors = []
    saved = {
        "scale": 125,
        "below": False,
        "benchmark": {
            "format": 1,
            "version": "0.14.0",
            "rows": [["p01", 0.4, 0.3, 258656, 23000]],
        },
    }
    for run in range(2):
        page, lab = start(browser, errors, saved)
        page.evaluate("showOthers(" + str(19 if run else 0) + ")")
        prior = page.evaluate("saved")
        lab.locator("#crowd-test").click()
        for i in range(390):
            if run and i % 25 == 0:
                page.evaluate("n=>{showOthers(n);Engine.map.d={id:n+1}}", (i + 9) % 18)
            if page.evaluate("""()=>{
              for(let j=0;j<20&&running();j++)step();
              return !running()
            }"""):
                break
            page.wait_for_timeout(4)
        assert not page.evaluate("running()")
        report = page.evaluate("readReport()")
        assert "Tłum syntetyczny • 18/18" in report and (
            "Tłum względem" in report
        ) == bool(run), (report, errors)
        assert "NaN" not in report and "undefined" not in report
        assert "Profil aur" not in report and "Doiua" not in report
        assert page.evaluate("![...plain].some(c=>c.width===1080 && c.height===850)")
        saved = page.evaluate("saved")
        assert saved["benchmark"]["rows"] == prior["benchmark"]["rows"]
        assert {k: v for k, v in saved.items() if k not in ("benchmark","below","mapNick")} == {
            k: v for k, v in prior.items() if k not in ("benchmark","below","mapNick")
        }
        assert "below" not in saved and "mapNick" not in saved
        entries = saved["benchmark"]["crowd"]["rows"]
        walk = saved["benchmark"]["crowd"]["encounters"]
        assert "Ruch i spotkania • 4/4" in report and len(walk) == 4
        assert "ImageBitmap" in report and " | 0 / 288" in report
        assert report.count("Spotkanie · wspólne ogony z obrotami") == run+1
        for key, avg, low, high, p95, peak, new in walk:
            assert key.startswith("walk3.") and 0 < avg <= high and low <= avg
            assert p95 > 0 and peak > 0 and 0 < new <= 2 * 288, walk
        assert len(entries) == 18
        for key, avg, low, high, p95, peak, new in entries:
            count, mode = map(int, key.split("-"))
            assert low <= avg <= high and avg > 0 and p95 > 0 and peak > 0
            draws = count * (432 if mode == 5 else 288)
            assert 0 < new < draws and (mode != 0 or new == 144)
            assert f" / {draws} / " in report
        if run:
            assert [(r[0], r[5], r[6]) for r in entries] == expected
        else:
            expected = [(r[0], r[5], r[6]) for r in entries]
        assert page.evaluate("requestLog.length===3 && !requestLog.includes('dist/map.js')")
        lab.locator("#crowd-test").click()
        page.evaluate("step()")
        lab.locator("#bench-stop").click()
        assert page.evaluate(
            "!running() && ![...plain].some(c=>c.width===1080 && c.height===850)"
        )
        assert page.evaluate("saved") == saved
        lab.locator("#crowd-test").click()
        page.evaluate("battle=true;step();battle=false")
        assert page.evaluate("!running()") and page.evaluate("saved") == saved
        assert page.evaluate("readReport()") == report
        page.close()
        assert not errors, errors
    page, lab = start(browser, errors, saved)
    page.evaluate("showOthers(0)")
    lab.locator("#crowd-test").click()
    page.evaluate("()=>{window.originalDraw=CanvasRenderingContext2D.prototype.drawImage; CanvasRenderingContext2D.prototype.drawImage=function(...args){if(this.canvas.width===1080)throw Error('test');return originalDraw.apply(this,args)}}")
    for _ in range(200):
        if page.evaluate("step();!running()"):
            break
        page.wait_for_timeout(10)
    assert page.evaluate(
        "!running() && ui.querySelector('.bench-status').textContent.includes('przerwany')"
    )
    assert page.evaluate("saved.benchmark") == saved["benchmark"]
    assert page.evaluate("![...plain].some(c=>c.width===1080 && c.height===850)")
    page.close()
    assert not errors, errors
    print(
        "PASS 18 scenes and 4 encounters, equal workloads solo and on changing maps, comparison, profile retention, stop, battle, render failure, released canvas"
    )


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"]
        )
        check(browser)
        browser.close()
