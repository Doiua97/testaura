"""Validate the isolated GL probe in Chromium. No hardware timings asserted."""
import os
from playwright.sync_api import sync_playwright
from browser import ROOT

def check(pw, enabled):
    args = ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"] if enabled else ["--disable-webgl"]
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=args)
    page = browser.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def reply(route):
        path = (ROOT / route.request.url.split("lab.invalid/")[1]).resolve()
        if path.is_relative_to(ROOT.resolve()) and path.is_file():
            route.fulfill(path=path)
        else:
            route.fulfill(body="<body></body>", content_type="text/html")
    page.route("**/*", reply)
    page.goto("https://lab.invalid/")
    result = page.evaluate("""async()=>{
      const {createGpu}=await import('/src/lab/gpu.js');
      const {contours}=await import('/src/auras/contours.js');
      const {createMapRenderer}=await import('/src/engine/map.js');
      const renderer=createMapRenderer();
      const p=contours.find(p=>p.id==='c12');
      const probe=createGpu(document,()=>performance.now(),{renderer:()=>renderer,request(){}},p);
      try {
        for(let i=0;i<800;i++){
          const result=probe.next();
          if(result)return result;
          await new Promise(resolve=>setTimeout(resolve,10));
        }
      }finally{probe.dispose();renderer.reset()}
    }""")
    print("WebGL", enabled, result, errors, flush=True)
    assert not errors
    if not enabled:
        assert result["reason"] == "WebGL 2 niedostępny"
    elif "rows" in result:
        assert len(result["rows"]) == 6
        assert all(r["count"] == 20 and r["p95"] >= r["median"] > 0 for r in result["rows"])
    else:
        assert result["reason"] in ("Brak EXT_disjoint_timer_query_webgl2", "Nieprawidłowy odczyt zegara", "Niespójny zegar GPU, odrzucono próbę")
    browser.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        check(pw, False)
        check(pw, True)
