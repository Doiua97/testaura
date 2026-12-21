"""Verify the standalone aura using an independently painted 32 x 48 walk cycle."""

import os
from playwright.sync_api import sync_playwright
from browser import prepare

CHECK = """async () => {
  const {createRenderer}=await import('/dist/pixel.js');
  const {presets}=await import('/src/catalog.js');
  const palette = Array.from({length:20},(_,i)=>({...presets[0],id:'sample'+i,c:'#'+(0x909030+i).toString(16)}));
  const {walkingSheet}=await import('/src/lab/encounters.js');
  const sheet=walkingSheet(document);
  const c=document.createElement('canvas');
  c.width=c.height=96;
  const g=c.getContext('2d',{willReadFrequently:true});
  const stats={hits:0,misses:0};
  const r=createRenderer();
  let step=0;
  const hero={drawIcon(ctx){ctx.drawImage(sheet,step*32,0,32,48,32,24,32,48)}};
  const f={outlineOnly:true,hero,height:48,scale:1,outlines:stats};
  const colour=(x,y)=>g.getImageData(32+x,24+y,1,1).data;
  function expect(cond,title){if(!cond)throw Error(title)}
  function paint(p,t=0){
    g.resetTransform();
    g.clearRect(0,0,96,96);
    g.translate(48,70);
    return r.paint(g,p,t,false,f);
  }
  function matches(data,hex){
    return data[3] && [0,1,2].every(i=>Math.abs(data[i]-parseInt(hex.slice(i*2+1,i*2+3),16))*data[3]/255<=1);
  }
  for(const p of presets){
    expect(paint(p),p.id+' cold');
    expect(matches(colour(9,8),p.light),p.id+' highlight');
    expect(matches(colour(8,8),p.c),p.id+' colour');
    expect(Math.abs(colour(7,7)[3]-0.38*colour(9,8)[3])<2&&matches(colour(7,7),p.dark),p.id+' shadow');
    expect(!colour(16,12)[3]&&!colour(16,24)[3]&&!colour(2,8)[3],p.id+' body and reach');
    for(let y=5;y<12;y++)expect(colour(7,y)[3]>0&&colour(5,y)[3]>0,'holes in glow');
    const before=colour(9,8)[3];
    expect(!paint(p,1)&&colour(9,8)[3]<before,p.id+' pulse without rebuild');
    expect(!r.layers(),p.id+' should skip animation surfaces');
    r.reset();
    expect(!r.bytes(),p.id+' memory after reset');
  }
  const p=presets[0];
  stats.misses=stats.hits=0;
  for(let i=0;i<24;i++){
    step=i%3;
    paint(p,i/30);
    expect(colour(5+step*2,39)[3]>0&&!colour(6+step*2,39)[3],'wrong foot');
  }
  expect(stats.hits===21&&stats.misses===3,'walking cache');
  const bytes=r.bytes();
  f.outlineOnly=false;
  paint(p);
  expect(r.layers()===1,'regular aura');
  f.outlineOnly=true;
  expect(!paint(p),'separate cache');
  expect(matches(colour(9,8),p.light),'preview after switching');
  r.prune(0);r.prune(6000);r.prune(12000);
  expect(!r.bytes(),'idle release');
  stats.misses=stats.hits=0;
  step=0;
  for(let i=0;i<200;i++){
    f.hero={drawIcon:hero.drawIcon};
    paint(palette[i%palette.length]);
  }
  expect(stats.hits===180&&stats.misses===20,'shared colours for 200 actors');
  expect(r.bytes()===22*46*62*4,'count two shared working masks');
  r.reset();
  expect(!r.bytes(),'free all buffers');
  sheet.close();
  return {palettes:presets.length,bytes,stats};
}"""

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-gpu"])
        errors = []
        page = prepare(browser, errors)
        print(page.evaluate(CHECK))
        assert not errors, errors
        browser.close()
