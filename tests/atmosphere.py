"""Compare complete contour cycles with the previous release, using independent canvases."""
from pathlib import Path
import os
from playwright.sync_api import sync_playwright
from browser import ROOT, contour_ids

if not set(["c07","c08","c09","c10","c11","c12"]).issubset(contour_ids):
    print("SKIP historical c07–c12 catalogue not installed")
    raise SystemExit(0)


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
    page.evaluate("""async()=>{
      const {contours}=await import('/base/src/auras/contours.js');
      const rs=await Promise.all(['base','next'].map(async k=>(await import('/'+k+'/src/engine/map.js')).createMapRenderer()));
      const frame={height:48,self:true,scale:1};
      window.check=(id)=>{
        const p=contours[id],report={id:p.id,layers:0,skies:0,mismatch:0};
        const contexts=rs.map(()=>document.createElement('canvas').getContext('2d',{willReadFrequently:true}));
        for(const [w,h,mode,step] of [[380,288,0,1],[176,99,1,1],[1410,792,1,37]]){
          for(const g of contexts){g.canvas.width=w;g.canvas.height=h}
          for(let i=0;i<240;i+=step){
            for(let f=0;f<(mode?1:2);f++){
              const pixels=rs.map((r,j)=>{
                const g=contexts[j],t=(i+.001)/30;
                g.clearRect(0,0,w,h);g.save();
                if(mode)r.sky(g,p,t,w,h);
                else {g.translate(190,182);r.paint(g,p,t,!!f,frame)}
                g.restore();
                return new Uint32Array(g.getImageData(0,0,w,h).data.buffer)
              });
              if(mode)report.skies++;else report.layers++;
              for(let k=0;k<pixels[0].length;k++){
                if(pixels[0][k]!==pixels[1][k]){
                  report.mismatch++;
                  report.first??=[mode,w,i,f,k%w,Math.floor(k/w)];
                }
              }
            }
          }
        }
        return report
      }
    }""")
    runs=[]
    for i in range(6):
        result=page.evaluate("check",i)
        print(result,flush=True)
        runs.append(result)
    assert all(not r["mismatch"] for r in runs)
    browser.close()
