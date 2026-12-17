"""Profile the same two-layer animation frames on isolated Canvas 2D contexts."""

import os, json
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import prepare, ROOT

SCRIPT = """async ({pass, repeats})=>{
const {createProbe,summarize}=await import('/src/lab/probe.js');
const {presets}=await import('/src/catalog.js');
const {createRenderer:pixel}=await import('/dist/pixel.js');
const r=pixel();
const out={};
const {sample,dispose}=createProbe(document,()=>performance.now());
for(const p of pass%2?[...presets].reverse():presets){
 if(p.kind!=='pixel')continue;
 for(let j=120;j<130;j++)sample(r,p,j);
 let samples=[];
 for(let n=0;n<repeats;n++){
  for(let j=0;j<120;j++)samples.push(sample(r,p,j));
 }
 out[p.id]=summarize(p,samples,r.bytes());
 r.reset();
 await new Promise(resolve=>setTimeout(resolve,0));
}
dispose();return out;
}"""
if __name__ == "__main__":
    trials = int(os.environ.get("TRIALS", 3))
    builds = [ROOT]
    if os.getenv("BASELINE"):
        builds.insert(0, Path(os.environ["BASELINE"]).resolve())
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(
            executable_path=os.environ.get("CHROMIUM"), args=["--no-sandbox"]
        )
        for i in range(trials):
            for root in builds[:: (-1 if i % 2 else 1)]:
                page = prepare(browser, errors, root)
                page.route(
                    "**/src/lab/probe.js",
                    lambda route: route.fulfill(
                        path=ROOT / "src/lab/probe.js",
                        content_type="application/javascript",
                    ),
                )
                result = page.evaluate(
                    SCRIPT, {"pass": i, "repeats": int(os.environ.get("REPEATS", 1))}
                )
                assert all(
                    r["count"] >= 120 and r["bytes"] > 0 for r in result.values()
                )
                print(
                    json.dumps(
                        {
                            "build": root.name,
                            "pass": i,
                            "version": browser.version,
                            "results": result,
                        },
                        ensure_ascii=False,
                    ),
                    flush=True,
                )
                page.close()
        browser.close()
    assert not errors, errors
