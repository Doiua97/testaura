"""Compare ornaments outside the new light pass and time only the contour foreground in isolation."""

import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import ROOT, contour_ids

if not set(["c07","c08","c09","c10","c11","c12"]).issubset(contour_ids):
    print("SKIP historical c07–c12 catalogue not installed")
    raise SystemExit(0)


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
      const {actors} = await import('/next/src/lab/actors.js');
      const {contours} = await import('/next/src/auras/contours.js');
      const versions = await Promise.all(['base','next'].map(async name=>
        (await import('/'+name+'/dist/map.js')).createMapRenderer()));
      const samples = versions.map(()=>({entry:[],step:[],warm:[]}));
      const sheet = actors(document,43,43,true);
      const canvas = document.createElement('canvas');
      canvas.width=1280; canvas.height=720;
      const g = canvas.getContext('2d',{alpha:false});
      const views=sheet.list.map((hero,i)=>({
        self:i===0, hero, height:48, scale:1, isolated:true, p:contours[i%6]
      }));
      function render(r,j){
        sheet.place(j,1280,720);
        g.clearRect(0,0,1280,720);
        const t=performance.now();
        if(r.stage){
          for(const v of views) r.stage(v.hero);
          r.batch();
        }
        for(const v of views){
          g.save();
          g.translate(v.hero.x,v.hero.y);
          v.facing=v.hero.dir;
          if(r.paint(g,v.p,Math.floor(j/4)/15,true,v)===null) throw Error('missing layer');
          g.restore();
        }
        return performance.now()-t;
      }
      for(let k=0;k<10;k++) for(const n of k%2?[1,0]:[0,1]){
        const r=versions[n],data=samples[n];
        r.reset();
        for(let j=0;j<90;j++){
          const ms=render(r,j);
          if(k>=2) (j===0?data.entry:j<18?data.step:data.warm).push(ms);
        }
      }
      // Never force readback in a timed run.
      for(const r of versions) r.reset();
      const draw=g.drawImage.bind(g);
      let skipped=0;
      g.drawImage=(...args)=>{
        const [img,x,y]=args;
        if(args.length===3&&img.width===52&&img.height===68&&x===-26&&y===-56){
          skipped++;
          return;
        }
        draw(...args);
      };
      for(let j=0;j<48;j++){
        const [a,b]=versions.map(r=>{
          skipped=0;
          render(r,j);
          if(skipped!==views.length)throw Error('missing contour at frame '+j);
          return new Uint32Array(g.getImageData(0,0,1280,720).data.buffer);
        });
        if(a.some((p,i)=>p!==b[i])) throw Error('RGBA mismatch at frame '+j);
      }
      sheet.dispose();
      for(const r of versions) r.reset();
      for(const data of samples)for(const key of Object.keys(data)){
        const v=data[key].sort((a,b)=>a-b);
        data[key]={n:v.length,mean:+(v.reduce((a,b)=>a+b)/v.length).toFixed(3),
          p95:v[Math.ceil(.95*v.length)-1]};
      }
      return samples;
    }""")
    print(json.dumps(result))
    browser.close()
