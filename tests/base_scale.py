"""Compare the map adapter and packaged renderer with a checkout of 0.37.0."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import prepare

before = Path(os.environ["BASELINE"]).resolve()
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
    errors = []
    page = prepare(browser, errors)
    page.route("**/before/**", lambda route: route.fulfill(
        path=before / route.request.url.split("/before/")[-1], content_type="text/javascript"))
    result = page.evaluate("""async () => {
      async function version(root) {
        const {createEngine} = await import(root+'/src/engine/index.js');
        const {createRig} = await import(root+'/src/lab/rig.js');
        const {presets} = await import(root+'/src/catalog.js');
        const renderer = await import(root+'/dist/classic.js');
        const runtime = createEngine({loadModule: async () => renderer});
        runtime.request(presets);
        for(let i=0;i<100&&!presets.every(p=>runtime.ready(p));i++)await new Promise(r=>setTimeout(r,5));
        if(!presets.every(p=>runtime.ready(p)))throw Error('load failed');
        return (id, scale, mode)=>{
          const p=presets.find(p=>p.id===id);
          const preview=document.createElement('div');
          const rig=createRig(document,runtime,performance.now.bind(performance),{
            count:1, width:256, height:184, preview, resolve:()=>p,
            settings:{scale, outlineOnly:mode==='outline', silhouette:mode!=='sky',
                      ground:mode==='full', atmosphere:mode!=='outline'}
          });
          const g=preview.firstChild.getContext('2d');
          return {
            read(t,moving){
              rig.render(t,moving,true);
              if(mode!=='sky'&&!rig.metrics.painted)throw Error('missing '+id+' '+mode);
              if(mode==='sky'&&rig.metrics.skyId!==id)throw Error('missing atmosphere '+id);
              return new Uint32Array(g.getImageData(0,0,256,184).data.buffer);
            },
            close:rig.dispose
          };
        }
      }
      const old=await version('/before'), current=await version('');
      const {presets}=await import('/src/catalog.js');
      const result={full:0,outline:0,sky:0};
      for(const {id} of presets)for(const mode of Object.keys(result)){
        const a=old(id,id==='p01'?85:100,mode);
        const b=current(id,mode==='full'?100:145,mode);
        for(let t=0;t<120;t+=6){
          const u=a.read(t,t<60),v=b.read(t,t<60);
          for(let n=0;n<u.length;n++)if(u[n]!==v[n])throw Error([id,mode,t,n].join(' '));
          result[mode]++;
        }
        a.close(); b.close();
      }
      return result;
    }""")
    assert result == {"full":220, "outline":220, "sky":220}, result
    assert not errors, errors
    print('PASS identical RGBA', result)
    browser.close()
