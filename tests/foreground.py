"""Compare upright and side views in a shared group with the previous release, using independent canvases."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from browser import ROOT

baseline=Path(os.environ["BASELINE"]).resolve()
assert baseline!=ROOT.resolve()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-gpu"])
    page=browser.new_page()
    def reply(route):
        url=route.request.url.split("lab.invalid/")[1]
        if not url:
            return route.fulfill(body="<body></body>",content_type="text/html")
        name,rel=url.split("/",1)
        root=baseline if name=="base" else ROOT
        path=(root/rel).resolve()
        if path.is_relative_to(root) and path.is_file():
            route.fulfill(path=path)
        else:
            route.abort()
    page.route("**/*",reply)
    page.goto("https://lab.invalid/")
    result=page.evaluate("""async()=>{
  const {presets}=await import('/base/src/catalog.js');
  const rs=await Promise.all(['base','next'].map(async k=>(await import('/'+k+'/src/engine/pixel.js')).createRenderer()));
  const contexts=rs.map(()=>{const g=document.createElement('canvas').getContext('2d',{willReadFrequently:true});g.canvas.width=g.canvas.height=224;return g});
  const totals=[0,0],calls=[0,0];let mismatch=0,frames=0;
  for(const p of presets.filter(x=>!x.mount)){
   for(const r of rs)r.reset();
   for(let j=0;j<90;j++){
    const scale=[1,1.45,.65][j%3],height=[48,56,41][j%3],t=(j+.001)/30;
    const pixels=rs.map((r,i)=>{
     const g=contexts[i],group={head:height/(48*scale),surface:null,sideView:true};
     g.clearRect(0,0,224,224);g.save();g.translate(112,140);g.scale(scale,scale);
     const start=performance.now();
     for(const facing of j%2?[1,0,3,2]:[0,2,1,3]){
      r.paint(g,p,t,true,{scale,height,facing,group});
     }
     if(j>=10){totals[i]+=performance.now()-start;calls[i]++}
     g.restore();return new Uint32Array(g.getImageData(0,0,224,224).data.buffer)
    });
    frames++;
    for(let k=0;k<pixels[0].length;k++)if(pixels[0][k]!==pixels[1][k])mismatch++;
   }
  }
  return {frames,mismatch,totals,calls}
 }""")
    print(result)
    assert result["frames"]>0 and result["mismatch"]==0
    browser.close()
