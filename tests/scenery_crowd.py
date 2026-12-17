"""Cycle all personal themes among 199 other visible players and release the scene."""
import os
from browser import prepare
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),args=['--disable-gpu'])
 errors=[]
 page=prepare(b,errors)
 print(page.evaluate("""async()=>{
  const {createEngine}=await import('/src/engine/index.js'),{createRig}=await import('/src/lab/rig.js');
  const {presets}=await import('/src/catalog.js'),{contours}=await import('/src/auras/contours.js');
  const deck=[...presets,...contours];
  const rt=createEngine({loadModule:id=>import('/dist/'+(id==='pixel'?'classic':'map')+'.js')});
  rt.request(deck);for(let n=0;n<100&&!deck.every(p=>rt.ready(p));n++)await new Promise(r=>setTimeout(r,10));
  let chosen=null;const rig=createRig(document,rt,performance.now.bind(performance),{count:200,width:1280,height:720,styles:8,stagger:true,resolve:(a,self)=>self?chosen:deck[a.slot%deck.length]});
  let peak=0;
  let i=0;
  for(const p of [null,...deck,null]){
   chosen=p;
   for(let j=0;j<4;j++){
    rig.render(i++,true,true);const m=rig.metrics;
    if(m.painted!==(p?200:199)||m.skies!==Number(!!p)||m.skyId!==(p?.id??null))throw Error('wrong theme '+[m.painted,m.skies,p?.id,m.skyId]);
    peak=Math.max(peak,rt.stats().pixelBytes)
   }
  }
  rig.dispose();rt.reset();if(rt.stats().pixelBytes||rt.stats().geometryBytes)throw Error('leak');
  return {frames:i,peak}
 }"""))
 assert not errors,errors
 b.close()
