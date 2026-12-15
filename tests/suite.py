"""One-click run through the installer, then a second page with the saved benchmark."""

import os
from playwright.sync_api import sync_playwright
from browser import prepare


def check(browser, real):
    errors = []
    saved = {}
    for run in range(2):
        page = prepare(browser, errors, initial="nocturne", settings=saved)
        page.set_viewport_size(dict(width=920, height=555))
        page.evaluate("""()=>{
         showOthers(14);
         const g=document.querySelector('#GAME_CANVAS').getContext('2d');
         window.ui=document.querySelector('#doiua-aura-lab').shadowRoot;
         window.running=()=>!ui.querySelector('#bench-stop').hidden;
         window.frame=()=>{
          list=[hero,...extras];
          for(const callback of callbacks.get('draw')||[])callback();
          for(const layer of list)layer.draw(g);
         };
         window.untouched=()=>!Object.hasOwn(g,'fillRect')&&!Object.hasOwn(g,'drawImage');
         window.original=CanvasRenderingContext2D.prototype.fillRect;
        }""")
        lab = page.locator("#doiua-aura-lab")
        lab.get_by_text("Diagnostyka", exact=True).click()
        lab.get_by_text("Silnik", exact=True).click()
        before = page.evaluate("saved")
        lab.locator("#profile-auras" if run else "#bench-suite").click()
        for _ in range(200):
            done = page.evaluate("""()=>{
              for(let i=0;i<60&&running()&&!window.replaced;i++){
                const ref=saved.benchmark;
                frame();
                if(saved.benchmark!==ref)window.replaced=true;
              }
              return !running()||!!window.replaced;
            }""")
            if done:
                break
            page.wait_for_timeout(12)
        assert done and page.evaluate("!!window.replaced"), (
            errors,
            page.evaluate("ui.querySelector('.bench-status').textContent"),
        )
        if not run:
            assert page.evaluate("running()")
            for _ in range(260):
                done = page.evaluate("""()=>{
                  for(let j=0;j<20&&running()&&!saved.benchmark.crowd;j++)frame();
                  return !running()||!!saved.benchmark.crowd
                }""")
                if done:
                    break
                page.wait_for_timeout(5)
            assert done and page.evaluate(
                "running() && saved.benchmark.crowd.rows.length===15"
            ), (errors, page.evaluate("ui.querySelector('.bench-status').textContent"))
            assert page.evaluate("saved.benchmark.crowd.encounters.length===4")
            print("PASS 15 synthetic scenes and 4 encounters", flush=True)
            if real:
                page.evaluate("window.handle=setInterval(frame,34)")
                page.wait_for_function("!running()", timeout=101000)
                page.evaluate("clearInterval(handle)")
            else:
                page.evaluate(
                    """()=>{let clock=performance.now();performance.now=()=>clock;window.step=()=>{clock+=200;frame()};}"""
                )
                for i in range(460):
                    if not page.evaluate("step();running()"):
                        break
                    page.wait_for_timeout(8)
        assert not page.evaluate("running()")
        assert page.evaluate(
            "untouched() && CanvasRenderingContext2D.prototype.fillRect===original"
        )
        report = page.evaluate("ui.querySelector('.bench-report').value")
        assert (
            report.count("Profil aur • 37/37") == 1
            and "Operacje poza pomiarem" in report
        )
        assert (
            "undefined" not in report and "NaN" not in report and "Doiua" not in report
        )
        assert ("37 wspólnych wzorów" in report) == bool(run)
        assert ("Pierwsze spotkanie •" in report) == (not run)
        assert report.count("| obroty |") == (0 if run else 2)
        assert ("Tłum syntetyczny • 15/15" in report) == (not run)
        if not run:
            print(
                report.split("Tłum syntetyczny")[1].split("Pamięć • 90")[0], flush=True
            )
        assert report.count("stabilna scena tak") == (0 if run else 3)
        rows = (
            report.split("tablice KiB / poświaty KiB\n")[-1]
            .split("\n\n")[0]
            .splitlines()
        )
        assert len(rows) == 37 and all(len(line.split(" | ")) == 9 for line in rows)
        assert all(int(line.split(" | ")[-2].split("/")[0]) >= 2 for line in rows)
        assert any("Szept głębin" in line and "/4,0/" in line for line in rows)
        saved = page.evaluate("saved")
        assert len(saved["benchmark"]["rows"]) == 37
        assert all(
            isinstance(row[0], str)
            and len(row) == 5
            and all(isinstance(x, (int, float)) for x in row[1:])
            for row in saved["benchmark"]["rows"]
        )
        assert {k: v for k, v in before.items() if k != "benchmark"} == {
            k: v for k, v in saved.items() if k != "benchmark"
        }
        assert not errors, errors
        print("PASS", "repeat with saved reference" if run else "full suite")
        print(
            "\n".join(
                line
                for line in report.splitlines()
                if line.startswith(
                    (
                        "Cykl ",
                        "Tablice geometrii",
                        "Porównanie z ",
                        "Pikselowe •",
                        "HD •",
                    )
                )
            )
        )
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None, args=["--no-sandbox"]
        )
        check(browser, bool(os.getenv("REAL")))
        browser.close()
