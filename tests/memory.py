"""Pixel surfaces during and after a crowd at 100%."""

from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from browser import prepare, pixel_ids


def check(browser, root):
    errors = []
    page = prepare(browser, errors, root, settings={"mapNick": False, "scale": 100, "ground": False, "atmosphere": False})
    page.add_script_tag(path=str(Path(__file__).with_name("crowd.js")))
    groups = page.evaluate("setupCrowd", ["pixel", 20, 0])
    assert groups == (20 if root else min(20, len(pixel_ids)))
    page.wait_for_function("()=>{frame();return list.length===60}")
    page.evaluate("""()=>{
      const ui=document.querySelector('#doiua-aura-lab').shadowRoot
      window.memory=()=>{
        ui.querySelectorAll('.tab')[2].click()
        ui.querySelectorAll('.section-button')[0].click()
        ui.querySelectorAll('.section-button')[1].click()
        const result={}
      for (const key of ['drawn','groups','pixelBytes','total','buffers'])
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
    assert full["drawn"] == "20 / 20" and full["groups"] == str(groups)
    assert page.evaluate("requestLog.length===3")
    after = page.evaluate("simulate();runFrames(412);memory()")
    print("baseline" if root else "current", full, "after crowd left", after)
    if not root:
        assert full["buffers"] == str(groups) and after["buffers"] == "1"
        assert float(full["total"].split()[0].replace(",", ".")) < 6.0
        assert float(after["total"].split()[0].replace(",", ".")) < 0.4
        for i in range(3):
            single = page.evaluate(
                """id=>{
             Engine.map.d={id};frame();return memory();
            }""",
                9000 + i,
            )
            assert single["drawn"] == "1 / 1" and single["buffers"] == "1"
        empty = page.evaluate("""()=>{
           Object.defineProperty(document,'hidden',{value:true,configurable:true});
           document.dispatchEvent(new Event('visibilitychange'));
           return memory();
        }""")
        assert empty["pixelBytes"] == "0,00 MiB" and empty["buffers"] == "0"
        assert page.evaluate("requestLog.length===3")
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
