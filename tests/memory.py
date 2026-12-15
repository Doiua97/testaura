"""Measure the same 17 HD presets at 70% without nameplates in both releases."""

from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from browser import prepare


def check(browser, root):
    errors = []
    page = prepare(browser, errors, root, settings={"mapNick": False, "scale": 70})
    page.add_script_tag(path=str(Path(__file__).with_name("crowd.js")))
    assert page.evaluate("setupCrowd", ["hd", 17, 0]) == 17
    page.wait_for_function("()=>{frame();return list.length===51}")
    page.evaluate("""()=>{
      const ui=document.querySelector('#doiua-aura-lab').shadowRoot
      window.memory=()=>{
        ui.querySelectorAll('.tab')[2].click()
        ui.querySelectorAll('.section-button')[0].click()
        ui.querySelectorAll('.section-button')[1].click()
        const result={}
        for (const key of ['drawn','groups','hdBytes','total','decoded','labelBytes','buffers'])
          result[key]=ui.querySelector('[data-metric="'+key+'"]').textContent
        return result
      }
      window.simulate=()=>{
        ui.querySelectorAll('.tab')[1].click()
        ui.querySelector('#simulate').click()
      }
      runFrames(95)
    }""")
    full = page.evaluate("memory()")
    assert full["drawn"] == "17 / 17" and full["groups"] == "17"
    assert page.evaluate("requestLog.filter(p=>p.endsWith('.webp')).length") == 17
    assert page.evaluate("requestLog.every(p=>!p.endsWith('name.webp'))")
    after = page.evaluate("simulate();runFrames(412);memory()")
    print("baseline" if root else "current", full, "after crowd left", after)
    if not root:
        assert full["decoded"] == "0,42 MiB"
        assert full["buffers"] == "17" and after["buffers"] == "1"
        assert float(full["total"].split()[0].replace(",", ".")) < 4.5
        assert float(after["total"].split()[0].replace(",", ".")) < 0.4
        for i in range(3):
            single = page.evaluate(
                """id=>{
             Engine.map.d={id};frame();return memory();
            }""",
                9000 + i,
            )
            assert single["drawn"] == "1 / 1" and single["buffers"] == "1"
            assert single["decoded"] == "0,03 MiB"
        empty = page.evaluate("""()=>{
           Object.defineProperty(document,'hidden',{value:true,configurable:true});
           document.dispatchEvent(new Event('visibilitychange'));
           return memory();
        }""")
        assert empty["hdBytes"] == "0,00 MiB" and empty["buffers"] == "0"
        assert page.evaluate("requestLog.filter(p=>p.endsWith('.webp')).length") == 17
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None,
            args=["--disable-gpu", "--disable-dev-shm-usage"],
        )
        base = os.getenv("BASELINE")
        if base:
            check(browser, Path(base).resolve())
        check(browser, None)
        browser.close()
