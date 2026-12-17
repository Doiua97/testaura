"""Exercise the actual userscript with and without a WebGL 2 context."""
import os
from browser import prepare, READY
from playwright.sync_api import sync_playwright


def check(pw, webgl):
    flags = (["--enable-unsafe-swiftshader", "--use-angle=swiftshader", "--disable-accelerated-2d-canvas"]
             if webgl else ["--disable-webgl"])
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=flags)
    errors = []
    page = prepare(browser, errors, initial="p01")
    page.set_viewport_size(dict(width=920, height=555))
    page.evaluate("""()=>{
      // Drive the test clock explicitly. CPU shader compilation on CI can stall
      // the browser beyond the live map watchdog. This test asserts no durations.
      let time=performance.now();
      performance.now=()=>time;
      window.ui=document.querySelector('#doiua-aura-lab').shadowRoot;
      window.running=()=>!ui.querySelector('#bench-stop').hidden;
      window.frame=()=>{time+=17;list=[hero];for(const callback of callbacks.get('draw')||[])callback();};
      const proto=HTMLCanvasElement.prototype,original=proto.getContext;
      window.contexts=[];
      proto.getContext=function(...args){
        const result=original.apply(this,args);
        if(args[0]==='webgl2') contexts.push([this,result]);
        return result;
      };
      render();
    }""")
    lab = page.locator("#doiua-aura-lab")
    lab.get_by_text("Diagnostyka", exact=True).click()
    lab.get_by_text("Silnik", exact=True).click()
    assert page.evaluate("contexts.length===0")
    previous = page.evaluate("saved")
    start = lab.locator("#startup-test")
    for abort in ([True, False] if webgl else [False]):
        start.click()
        for _ in range(580):
            stop = page.evaluate("""abort=>{
              for(let i=0;i<5&&running();i++){frame();if(abort&&contexts.length)break;}
              return !running()||(abort&&contexts.length>0);
            }""", abort)
            if stop:
                break
            page.wait_for_timeout(5)
        assert stop, errors
        if abort:
            assert page.evaluate("running()"), (errors,page.evaluate("[contexts.length,ui.querySelector('.bench-status').textContent,ui.querySelector('.bench-report').value]"))
            lab.locator("#bench-stop").click()
        page.wait_for_function(READY)
        assert page.evaluate("contexts.length>0 && contexts.every(([c,gl])=>!c.width && c!==document.querySelector('#GAME_CANVAS')&&(!gl||gl.isContextLost()))")
        assert previous == page.evaluate("saved")
        assert page.evaluate("render().layers===4")
    report = page.evaluate("ui.querySelector('.bench-report').value")
    print(report)
    assert not errors, errors
    assert "Skarabeusz słońca (gotowy)" in report and "Dziewięć ogonów" in report
    assert "NaN" not in report and "undefined" not in report
    assert "HD" not in report
    assert report.count("| obroty |") == report.count("| przodem |") == 2
    assert "Błąd" not in report and "Limit czasu" not in report
    if os.getenv('REFERENCE21'):
        assert "Klasyczne • 20 wzorów" in report and "Konturowe • 6 wzorów" in report
    else:
        assert "Porównanie niedostępne" in report
    if webgl:
        assert "Atlas WebGL 2" in report and "Podłoże ×200" in report
        assert report.count(" | serie ≥256 | ") == 2
        assert "Pełne klatki 384×256" in report
        assert report.count(" | tekstury | ") == 8 and report.count(" | prostokąty | ") == 2
        assert "256 | " in report and "2048 | " in report
        assert "Dziewięć ogonów (" in report and "Szept głębin (" in report
    else:
        assert "WebGL 2 niedostępne" in report
    browser.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        check(pw, True)
        check(pw, False)
    print("PASS first draw, repeat, cancellation, context cleanup and WebGL-disabled fallback")
