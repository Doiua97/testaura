"""Replay a moving crowd against a second checkout. Count Canvas calls in separate runs."""
import os
from pathlib import Path
from browser import prepare
from playwright.sync_api import sync_playwright

base = Path(os.environ["BASELINE"]).resolve() / "src"
assert (base / "lab/rig.js").is_file()
count_calls = os.getenv("COUNT_CALLS") == "1"
paired = os.getenv("PAIRED") == "1"
frames = int(os.getenv("FRAMES", "120"))
assert frames > 0

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
    errors = []
    page = prepare(browser, errors)
    page.route("**/baseline/**", lambda route: route.fulfill(
        path=base / route.request.url.split("/baseline/")[-1]))
    for case in os.getenv("CASES", "10 10s 10u").split():
        versions = ["baseline", "src"] if count_calls else ["baseline", "src", "src", "baseline"]
        for version in (["paired"] if paired else versions):
            result = page.evaluate("""async ([c,prefix,frames,countCalls]) => {
              const count=parseInt(c);
              async function setup(prefix){
                const {createEngine}=await import(prefix+'/engine/index.js');
                const {createRig}=await import(prefix+'/lab/rig.js');
                const {presets}=await import(prefix+'/catalog.js');
                const patterns=presets.filter(p=>p.art);
                const deck=c.includes('u') ? patterns.slice(0,1) : patterns;
                const rt=createEngine({loadModule:id=>import(prefix+'/engine/pixel.js')});
                rt.request(deck);
                for(let n=0;n<100&&!deck.every(p=>rt.ready(p));n++)await new Promise(r=>setTimeout(r,10));
                const preview=document.createElement("div");
                const rig=createRig(document,rt,performance.now.bind(performance),{
                  preview,count,width:1920,height:792,styles:1,stagger:c.includes('s'),
                  resolve:a=>deck[a.slot%deck.length]
                });
                return {rt,rig,preview,samples:[],layers:[]};
              }
              const keys=prefix==='/paired'?['/baseline','/src']:[prefix];
              const runs=await Promise.all(keys.map(setup));
              const proto=CanvasRenderingContext2D.prototype, fill=proto.fillRect;
              let calls=0;

              try {
                if(countCalls)proto.fillRect=function(...args){calls++;return fill.apply(this,args)};
                for(let i=0;i<frames+30;i++){
                  for(let j=0;j<runs.length;j++){
                    // Alternate first position on identical animation ticks.
                    const {rig,preview,samples,layers}=runs[(i+j)%runs.length];
                    calls=0;
                    const cost=rig.render(i,true,true,(i+.001)*1000/57.5);
                    if(rig.metrics.painted!==count)throw Error('missing '+rig.metrics.painted);
                    // Flush the detached target outside the measured interval.
                    preview.firstChild.getContext("2d").getImageData(0,0,1,1);
                    if(i<30)continue;
                    samples.push(countCalls ? calls : cost.scene+cost.pixel+cost.sky);
                    layers.push(rig.metrics.generated);
                  }
                }
              } finally {
                if(countCalls)proto.fillRect=fill;
                for(const {rig,rt} of runs){rig.dispose();rt.reset();}
              }
              for(const {rt} of runs)if(rt.stats().pixelBytes||rt.stats().geometryBytes)throw Error('retained surfaces');
              function stats(a){
                a.sort((a,b)=>a-b);
                return [a.reduce((x,y)=>x+y,0)/a.length,a[Math.ceil(a.length*.95)-1],
                  a[Math.ceil(a.length*.99)-1],a.at(-1)].map(n=>+n.toFixed(3));
              }
              return runs.map(({samples,layers},i)=>({version:keys[i],
                [countCalls?'fillRect':'ms']:stats(samples),layers:stats(layers)}));
            }""", [case, "/" + version, frames, count_calls])
            print(case, version, result, flush=True)
    assert not errors, errors
    browser.close()
