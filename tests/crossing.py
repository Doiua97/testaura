"""Check mixed shores and simultaneous turns using real detached Chromium canvases."""
import os
from browser import prepare
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
    errors = []
    page = prepare(browser, errors)
    print(page.evaluate("""async () => {
      const {presets} = await import('/src/catalog.js');
      const {createRenderer} = await import('/dist/pixel.js');
      const {waterOpacity} = await import('/src/engine/outfit.js');
      const image = document.createElement('canvas');
      image.width = image.height = 192;
      const ctx = image.getContext('2d',{willReadFrequently:true});
      const hero = {isPlayer:true,fw:32,fh:48,drawIcon(g){g.fillRect(7,4,18,40)}};
      function render(r, p, facing, depth, scale, walking, t) {
        const f = {hero, self:true, scale, isolated:true, height:48, x:96, y:112,
          sink:depth, submerged:depth, group:{surface:null,head:1/scale},
          facing, walking, idleSince:0, outlines:{hits:0,misses:0,reads:0}};
        ctx.clearRect(0,0,192,192);
        for (const pass of [0,1,2]) {
          ctx.save();
          ctx.translate(96,112+depth);
          ctx.scale(scale,scale);
          if (!pass) {
            if(depth) ctx.globalAlpha = waterOpacity;
            r.ground(ctx,p,t,f);
          } else r.paint(ctx,p,t,pass===2,f);
          ctx.restore();
        }
        return new Uint32Array(ctx.getImageData(0,0,192,192).data.buffer);
      }
      let comparisons=0;
      for(const p of presets) {
        const shared=createRenderer(), clean=createRenderer();
        for(const walking of [false,true]) for(const scale of [1,.85]) {
          const t = (walking ? 1 : 0) + (scale===1 ? .33 : .62);
          const order = scale===1 ? [0,3,1,2] : [2,1,3,0];
          const dry=[];
          for(const depth of [0,16,0]) for(const facing of order) {
            const a=render(shared,p,facing,depth,scale,walking,t);
            const b=render(clean,p,facing,depth,scale,walking,t);
            if(!a.some(Boolean)||a.some((v,i)=>v!==b[i]))
              throw Error([p.id,facing,depth,scale,walking]);
            // Compare in foot coordinates so translation alone cannot pass.
            let intensity=0;
            for(let y=107+depth;y<123+depth;y++)
              for(let x=50;x<142;x++) intensity+=a[y*192+x]>>>24;
            if(depth && p.mount && !(intensity<dry[facing])) throw Error('bright base '+facing);
            if(!depth) dry[facing]=intensity;
            clean.reset();
            comparisons++;
          }
        }
        shared.reset();
        if(shared.bytes() || shared.geometryBytes())throw Error('retained '+p.id);
      }
      return {comparisons};
    }"""))
    assert not errors, errors
    browser.close()
