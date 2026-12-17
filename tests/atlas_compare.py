"""Compare every RGBA pixel in four crowd scenes against the previous release."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import ROOT

baseline = Path(os.environ["BASELINE"]).resolve()
assert baseline != ROOT.resolve()

def serve(route):
    url = route.request.url.split("lab.invalid/")[1]
    if not url:
        return route.fulfill(body="<body></body>", content_type="text/html")
    key, name = url.split("/", 1)
    root = baseline if key == "base" else ROOT
    path = (root / name).resolve()
    if path.is_relative_to(root) and path.is_file():
        return route.fulfill(path=path)
    return route.abort()

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-gpu"])
    page = browser.new_page()
    page.route("**/*",serve)
    page.goto("https://lab.invalid/")
    result = page.evaluate("""async()=>{
  const {scenarios}=await import('/current/src/lab/replay.js');
  const {presets}=await import('/current/src/catalog.js');
  const {contours}=await import('/current/src/auras/contours.js');
  const all=[...presets,...contours],catalog=new Map(all.map(p=>[p.id,p]));
  const engines=await Promise.all(['base','current'].map(async key=>{
   const {createEngine}=await import('/'+key+'/src/engine/index.js');
   const rt=createEngine({loadModule:id=>import('/'+key+'/src/engine/'+(id==='map'?'map':'pixel')+'.js')});
   rt.request(all);
   for(let i=0;i<1000&&!all.every(p=>rt.ready(p));i++)await new Promise(r=>setTimeout(r,5));
   return rt
  }));
  const rigs=await Promise.all(['base','current'].map(key=>import('/'+key+'/src/lab/rig.js')));
  const rows=[];
  for(const c of scenarios(catalog,1280,720).filter(c=>['Stroje 200 ×200','Stroje 8 ×200','Różne fazy 200 ×200','Mix 200'].includes(c.title))){
    const trials=engines.map((rt,n)=>{rt.reset();rt.request(c.patterns);const preview=document.createElement('div');return {...rigs[n].createRig(document,rt,()=>performance.now(),{...c,settings:{...c.settings,ground:false},preview}),canvas:preview.firstChild}});
    let mismatch=0,first;
    for(let i=0;i<36;i++){
      const snapshots=trials.map((rig,n)=>{
        rig.render(i,true,true);if(rig.metrics.painted!==200||rig.metrics.skies!==1)throw Error("missing actors");
        return new Uint32Array(rig.canvas.getContext('2d').getImageData(0,0,1280,720).data.buffer)
      });
      for(let j=0;j<snapshots[0].length;j++)if(snapshots[0][j]!==snapshots[1][j]){mismatch++;first??=[i,j%1280,Math.floor(j/1280),snapshots[0][j].toString(16),snapshots[1][j].toString(16)]}
    }
    const a=engines[1].renderer(presets[0]).atlas;
    rows.push({title:c.title,mismatch,first,stats:a.stats(),bytes:engines.map(rt=>rt.stats().pixelBytes)});
    trials.forEach(r=>r.dispose());
    if(a.stats().live)throw Error('leak')
  }
  return rows
    }""")
    browser.close()
    print(result)
    assert len(result) == 4 and all(row["mismatch"] == 0 for row in result)
    assert any(row["stats"]["live"] for row in result)
