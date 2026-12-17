"""Contour, orientation and movement at a fixed animation tick. No game session."""

import os
from playwright.sync_api import sync_playwright
from browser import prepare

CHECK = """async () => {
  const {createMapRenderer} = await import('/dist/map.js');
  const {contours} = await import('/src/auras/contours.js');
  function make(w,h){
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
  }
  const sheet=make(128,192), g=make(144,120);
  // Identical idle cells isolate the wings. Walking cells vary in every row.
  for(let d=0;d<4;d++)for(let s=0;s<4;s++){
    const x=32*s,y=48*d;
    sheet.fillRect(x+12,y+2,8,43);
    sheet.fillRect(x+12-(s?2*d+2:0),y+17,8+(s?2*d+2:0),4);
    sheet.fillRect(x+10+s,y+44,6,4);
  }
  const jobs=[], budget={used:0,limit:524288,clock:()=>0,requestIdle:cb=>jobs.push(cb)};
  const r=createMapRenderer(budget);
  let row=0, step=0;
  const hero={sprite:sheet.canvas,frames:[{}],getBgY(){return row*48},
    drawIcon(ctx){ctx.drawImage(this.sprite,step*32,row*48,32,48,56,40,32,48)}};
  const f={hero,height:48,self:true,x:67,y:89,scale:1,facing:0};
  function render(p){
    g.clearRect(0,0,144,120);g.save();g.translate(f.x,f.y);
    r.paint(g,p,0.3,true,f);
    g.restore();
    while(jobs.length)jobs.shift()({timeRemaining:()=>10});
    if(f.iconDX!==5||f.iconDY!==-3)throw Error('wrong live position');
    return new Uint32Array(g.getImageData(0,0,144,120).data.buffer);
  }
  let checks=0;
  for(const p of contours){
    f.outlines={hits:0,misses:0};
    step=0;
    const poses=[];
    for(row=0;row<4;row++)poses.push(render(p));
    if(f.outlines.misses!==1||f.outlines.hits!==3)throw Error('idle warmup '+p.id);
    if(p.id==='c11'){
      let left=0,right=0;
      for(let i=0;i<poses[0].length;i++)if(poses[1][i]!==poses[2][i]){
        if(i%144<72)left++;else right++;
      }
      if(left<100||right<100)throw Error('wings did not switch sides');
      if(!poses[0].some((v,i)=>v!==poses[3][i]))throw Error('back view');
    }else if(poses.some(buf=>buf.some((v,i)=>v!==poses[0][i])))throw Error('rotating scenery');
    for(let i=0;i<32;i++){
      row=(i>>2)%4;step=i%4;
      const frame=render(p);
      const handX=56+12-(step?2*row+2:0);
      for(const [x,y] of [[72,41],[handX-1,58],[56+10+step-1,86]]){
        if((frame[y*144+x]>>>24)!==255)throw Error('detached edge '+[p.id,i,x,y]);
        checks++;
      }
    }
    if(f.outlines.misses!==13)throw Error('walking poses '+p.id);
    r.reset();
    if(budget.used||r.bytes()||r.geometryBytes())throw Error('retained surfaces');
  }
  return {checks};
}"""

if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv("CHROMIUM"),args=["--disable-gpu"])
        errors = []
        page = prepare(browser, errors)
        print(page.evaluate(CHECK))
        assert not errors, errors
        browser.close()
