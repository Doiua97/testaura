"""Private 32x48 poses, translucent tint reuse and the automatic timed comparison."""
import os
from playwright.sync_api import sync_playwright
from browser import prepare

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-gpu"])
    errors = []
    page = prepare(browser, errors)
    print(page.evaluate("""async()=>{
      const {createRenderer} = await import('/dist/classic.js');
      const {presets} = await import('/src/catalog.js');
      const palette = Array.from({length:20},(_,i)=>({...presets[0],id:'sample'+i,c:'#'+(0x909030+i).toString(16)}));
      const {outlineTrial,outlineReport} = await import('/src/lab/outline-trial.js');
      const make=(w,h)=>{
        const c=document.createElement('canvas');
        c.width=w;c.height=h;
        return c.getContext('2d',{willReadFrequently:true});
      };
      const sheet=make(96,192);
      for(let j=0;j<4;j++)for(let i=0;i<3;i++){
        sheet.fillStyle='rgba(12,89,222,.43)';
        sheet.fillRect(i*32+4,j*48+3,18+j,39+i);
        sheet.fillStyle='rgba(26,104,75,.61)';
        sheet.fillRect(i*32,j*48+5+i,32,1);
        sheet.fillRect(i*32+7+i,j*48,1,48);
      }
      const sprite=await createImageBitmap(sheet.canvas);
      const hero={sprite,fw:32,fh:48,drawIcon(ctx){
        ctx.drawImage(sprite,this.sx,this.sy,32,48,0,0,32,48)
      }};
      const pair=[createRenderer(),createRenderer()];
      pair[0].atlas.configure(0);
      const g=make(80,90);
      let checks=0;
      for(let i=0;i<12;i++){
        hero.sx=(i%3)*32;hero.sy=Math.floor(i/3)*48;
        for(const z of [.8,1,1.3])for(const p of palette){
          const [a,b]=pair.map(r=>{
            g.fillStyle='#49637f';g.fillRect(0,0,80,90);
            g.save();g.translate(41,76);g.scale(z,z);g.imageSmoothingEnabled=false;
            const f={hero,p,pack:true,scale:1,unscaled:z===1};
            r.stageClassic(f);
            if(!f.prepared)throw Error('missing');
            r.drawClassic(g,p,i/30,f,false);
            g.restore();
            return new Uint32Array(g.getImageData(0,0,80,90).data.buffer)
          });
          if(a.some((v,j)=>v!==b[j]))throw Error('outline diff '+[i,z,p.id]);
          checks++;
        }
      }
      if(!pair[1].atlas.stats().reuses)throw Error('no shared poses');
      for(const r of pair){
        r.reset();
        if(r.bytes()||r.atlas.stats().live)throw Error('retained tile');
      }
      sprite.close();
      const host=document.createElement('div');
      const trial=outlineTrial(document,()=>performance.now(),pair[1],presets,host);
      let rows;
      for(let i=0;i<520&&!rows;i++)rows=trial.next({});
      trial.dispose();
      if(host.children.length || rows.length!==5 || rows.some(r=>r.frames!==60 || r.diff || (r.size && !r.pages)))
        throw Error('unpaired trial '+JSON.stringify(rows));
      const lines=[];
      outlineReport(lines,rows);
      return {checks,lines};
    }"""))
    assert not errors, errors
    browser.close()
