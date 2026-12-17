"""Reproducible, fixed-clock Canvas 2D workload. Timings are not in-game FPS."""

from pathlib import Path
import statistics
import os
from playwright.sync_api import sync_playwright
from browser import prepare


def measure(browser, root, mode, count, trial, frames):
    errors = []
    page = prepare(browser, errors, root, "p01",settings={"mapNick":False,"ground":False,"atmosphere":False})
    page.add_script_tag(path=str(Path(__file__).with_name("crowd.js")))
    groups = page.evaluate("setupCrowd", [mode, count, trial])
    page.wait_for_function(f"()=>{{frame();return list.length==={count*3}}}")
    stats = page.evaluate("""()=>{
      const ui=document.querySelector('#doiua-aura-lab').shadowRoot
      ui.querySelectorAll('.tab')[2].click()
      const drawn=ui.querySelector('[data-metric="drawn"]')?.textContent
      if(drawn){
        ui.querySelectorAll('.section-button')[1].click()
        return [drawn,ui.querySelector('[data-metric="buffers"]').textContent]
      }
      const old=ui.querySelectorAll('.metric b')
      return [old[2].textContent,old[5].textContent]
    }""")
    assert int(stats[1]) >= groups and stats[0] == f"{count} / {count}", (stats, groups)
    if os.getenv("PLAY"):
        # Keep the same animation ticks. Pay for a genuine clock read when
        # the adapter requests one, including sparse sampling outside diagnostics.
        page.evaluate("""()=>{
          document.querySelector('#doiua-aura-lab').shadowRoot.querySelector('.tab').click();
          performance.now=()=>{realNow();return clock};
        }""")
    page.evaluate("runFrames(36)")
    result = page.evaluate("n=>runFrames(n)", frames)
    page.close()
    assert not errors and result["layers"] == count * 2 and not result["network"], (
        errors,
        result["layers"],
        result["network"],
    )
    return [t[1] for t in result["a"]], result["allocations"]


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.getenv("CHROMIUM") or None,
            args=["--disable-gpu", "--disable-dev-shm-usage"],
        )
        base = os.getenv("BASELINE")
        roots = [Path(base).resolve(), None] if base else [None]
        trials = int(os.getenv("TRIALS", "3"))
        frames = int(os.getenv("FRAMES", "120"))
        for case in os.getenv(
            "CASES", "same-200 pixel-20 pixel-50 pixel-100 pixel-200 sizes-200"
        ).split():
            mode, n = case.split("-")
            samples = {r: [] for r in roots}
            created = {r: 0 for r in roots}
            for trial in range(trials):
                for root in (roots if trial % 2 == 0 else roots[::-1]):
                    values, alloc = measure(browser, root, mode, int(n), trial, frames)
                    samples[root].extend(values)
                    created[root] += alloc
            for root, times in samples.items():
                avg = statistics.mean(times)
                p95 = sorted(times)[int(0.95 * len(times)) - 1]
                print(
                    f"{case:12} {'baseline' if root else 'current ':8} mean {avg:.2f} ms  p95 {p95:.2f} ms  new canvases {created[root]}",
                    flush=True,
                )
        browser.close()
