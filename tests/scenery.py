"""Classic scenery, ordering, atlas capacity, reuse and local ownership."""
import os
from playwright.sync_api import sync_playwright
from browser import prepare, pixel_ids

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
    errors=[]
    page=prepare(browser,errors,initial='p01')
    data=page.evaluate("""async()=>{
      const {presets}=await import('/src/catalog.js');
      const {createRenderer}=await import('/dist/classic.js');
      const {themes}=await import('/src/effects/scenery/themes.js');
      const {symbol}=await import('/src/effects/scenery/symbols.js');
      const icon=document.createElement('canvas');icon.width=icon.height=36;
      const ctx=icon.getContext('2d',{willReadFrequently:true});
      const r=createRenderer();
      const c=document.createElement('canvas');c.width=480;c.height=270;
      const g=c.getContext('2d',{willReadFrequently:true});
      const virtual={drawImage(){},scale(){}};
      let unique=0;
      let painted=0,peak=0;
      function hash(){const d=new Uint32Array(g.getImageData(0,0,c.width,c.height).data.buffer);let h=0;
        for(const v of d)h=Math.imul(h^v,16777619);
        return h}
      for(const p of presets){
        // The three icon frames sit side by side in the owner's sky atlas.
        const [,accent,,motif]=themes[p.id];
        for(let phase=0;phase<3;phase++){
          ctx.clearRect(0,0,36,36);
          ctx.save();ctx.translate(18,18);symbol(ctx,motif,p,accent,phase);ctx.restore();
          const pixels=ctx.getImageData(0,0,36,36).data;
          let count=0;
          for(let i=3;i<pixels.length;i+=4)if(pixels[i]){
            const x=(i>>2)%36, y=Math.floor(i/144);
            if(x<4||x>=32||y<4||y>=32)throw Error('sky icon overflow '+p.id);
            count++;
          }
          if(!count)throw Error('empty sky icon '+p.id);
        }
        const f={walking:true, facing:2, group:{surface:null}}, seen=new Set();
        for(let i=0;i<360;i++){
          const t=(i+.01)/30;
          r.sky(virtual,p,t,1408,792);
          const fresh=r.ground(virtual,p,t,f);
          if(!fresh||r.ground(virtual,p,t,f))throw Error('ground reuse '+p.id);
          painted++;
          if(i===2||i===43){
            for(const sky of [false,true]){
              g.clearRect(0,0,480,270);g.save();
              if(sky)r.sky(g,p,t,480,270);
              else{g.translate(240,150);r.ground(g,p,t,f)}
              g.restore();const h=hash();
              if(!h||seen.has(h))throw Error('missing animation '+[p.id,i,sky]);
              seen.add(h);unique++
            }
          }
        }
        peak=Math.max(peak,r.bytes());r.reset();
        if(r.bytes()||r.geometryBytes())throw Error('not released '+p.id)
      }
      return {unique,painted,peak}
    }""")
    print(data,flush=True)
    assert data["unique"]==4*len(pixel_ids) and data["painted"]==360*len(pixel_ids)
    ui=page.locator('#doiua-aura-lab')
    choose=ui.locator('#aura-select')
    ev=page.evaluate
    ev('Engine.map.getOrder=()=>0')
    for key in sorted(pixel_ids):
        choose.select_option(key)
        assert ev('render().layers')==4
        assert ev('list.map(x=>x.getOrder()).sort((a,b)=>a-b)')==[.01,.02,10.49,10.5,10.51]
        for j in ('ground','atmosphere'):
            ui.locator('#aura-'+j).uncheck()
            assert ev('render().layers')==(3 if j=='ground' else 2)
        assert ev('render().layers')==2
        for j in ('ground','atmosphere'):
            ui.locator('#aura-'+j).check()
    assert not errors,errors
    browser.close()
