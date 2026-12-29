"""BASELINE points to the 0.33.0, 0.34.0 or 0.35.0 checkout. Use only synthetic, detached canvases."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from browser import prepare

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"), args=["--disable-gpu"])
    errors = []
    page = prepare(browser, errors)
    page.route("**/reference.js", lambda route: route.fulfill(
        path=Path(os.environ["BASELINE"]).resolve() / "dist/pixel.js"))
    old_version = json.loads((Path(os.environ["BASELINE"]) / "manifest.json").read_text())["version"]
    print(page.evaluate("""async oldVersion => {
      const {presets} = await import('/src/catalog.js');
      const versions = await Promise.all(['/reference.js','/dist/pixel.js'].map(u=>import(u)));
      function context(w,h) {
        const c = document.createElement('canvas');
        c.width=w; c.height=h;
        return c.getContext('2d',{willReadFrequently:true});
      }
      const sheet=context(128,192*4);
      for(let y=0;y<16;y++) for(let x=0;x<4;x++) {
        sheet.fillStyle='#426';
        sheet.fillRect(x*32+4+y%5,y*48+3,19-x,45);
        sheet.fillStyle='rgba(20,40,50,0.12)';
        sheet.fillRect(x*32+(y%2?0:29),y*48+x,3,14+y);
      }
      const hero={isPlayer:true,fw:32,fh:48,frames:[{},{},{},{}],sprite:sheet.canvas,
        getBgX(){return this.frame*32}, getBgY(){return this.row*48},
        drawIcon(g){this.probes++;
          g.drawImage(this.sprite,this.getBgX(),this.getBgY()+this.activeFrame*192,32,48,80,74,32,48)}};
      const targets=[context(192,192),context(192,192)];
      let comparisons=0;
      const budget={limit:524288,used:0};
      const reads=[0,0], probes=[0,0];
      for(const p of presets) {
        const rs=versions.map((v,i)=>v.createRenderer(i?budget:undefined));
        const count=p.art?120:32;
        for(const depth of (oldVersion==="0.35.0"?[0,16]:[0]))for(let i=0;i<count;i++){
          hero.frame=(i>>1)%4; hero.row=Math.floor(i/10)%4; hero.activeFrame=i%4;
          const images=rs.map((r,j)=>{
            const g=targets[j], stats={reads:0,hits:0,misses:0};
            const f={hero,self:true,scale:1,isolated:true,height:48,x:96,y:120,submerged:depth,sink:depth,
              group:{surface:null,head:1},facing:hero.row,walking:i%19<12,idleSince:0,outlines:stats};
            const t=(i+0.001)/30;
            hero.probes=0;
            g.clearRect(0,0,192,192);
            for(const pass of [0,1,2]){
              g.save();g.translate(f.x,f.y+depth);
              if(pass===0 && depth)g.globalAlpha=.25;
              if(pass===0)r.ground(g,p,t,f);else r.paint(g,p,t,pass===2,f);
              g.restore();
            }
            if(p.art){ reads[j]+=stats.reads;probes[j]+=hero.probes; }
            if(i%24===23) r.prune(i*1000/30);
            return new Uint32Array(g.getImageData(0,0,192,192).data.buffer);
          });
          for(let k=0;k<images[0].length;k++) if(images[0][k]!==images[1][k])
            throw Error([p.id,i,depth,k,images[0][k],images[1][k]]);
          comparisons++;
        }
        rs.forEach(r=>r.reset());
        if(budget.used || rs[1].geometryBytes() || rs[1].bytes()) throw Error('unreleased '+p.id);
      }
      if(probes[1] || !reads[1] || reads[1]>reads[0] || (oldVersion==="0.33.0" && reads[1]===reads[0]))throw Error([probes,reads]);
      const {createPixelEdge}=await import('/src/engine/pixel-edge.js');
      const edge=createPixelEdge(context,budget);
      const p=presets.find(p=>p.art), g=targets[0];
      const f={hero,x:96,y:120,sink:8,submerged:8,scale:1};
      g.clearRect(0,0,192,192);g.translate(96,128);edge.draw(g,p,0,f);
      if(g.getImageData(0,122,192,70).data.some(Boolean) ||
         !g.getImageData(0,82,192,40).data.some(Boolean))throw Error('waterline');
      // One RGBA colour surface and one temporary 32x48 reader.
      if(edge.bytes()!==36*52*4+32*48*4 || budget.used) throw Error('canvas bytes');
      const first=edge.geometry();
      hero.frame=(hero.frame+1)%4;
      edge.draw(g,p,1,f);
      if(edge.geometry()-first!==468 || budget.used!==468)throw Error('geometry bytes');
      edge.prune();edge.prune();
      if(edge.geometry()||edge.bytes()||budget.used)throw Error('idle release');
      edge.clear();
      return {comparisons, reads, probes};
    }""", old_version))
    assert not errors, errors
    browser.close()
