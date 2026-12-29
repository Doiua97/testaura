import {presets} from '/src/catalog.js';
const deck = presets.filter(p=>p.art).slice(0,10);
import {createRenderer} from '/dist/pixel.js';
const summary = a => {
  a.sort((a,b)=>a-b);
  return [a.reduce((s,n)=>s+n,0)/a.length,a[Math.ceil(a.length*.95)-1]].map(n=>+n.toFixed(3));
};
const buf = (w,h) => new OffscreenCanvas(w,h).getContext('2d',{willReadFrequently:true});
const pixels = g => new Uint32Array(g.getImageData(0,0,g.canvas.width,g.canvas.height).data.buffer);
const different = (a,b) => a.some((x,i)=>x!==b[i]);

// Render a batch, including real ground, front and rear passes. Actor outlines
// remain on the main thread. The worker transfers the result once per batch.
function renderSet(g,r,i) {
  g.clearRect(0,0,1120,102);
  for(let k=0;k<10;k++){
    const f={group:{surface:null},facing:(k+(i>>2))%4,walking:i%9<6,scale:1,height:48};
    g.save();
    g.translate(56+112*k,78);
    const t=(i+.001)/30;
    r.ground(g,deck[k],t,f);
    r.paint(g,deck[k],t,false,f);
    r.paint(g,deck[k],t,true,f);
    g.restore();
  }
}
if(typeof document==='undefined'){
  self.document={createElement:()=>new OffscreenCanvas(1,1)};
  const r=createRenderer(),g=buf(1120,102);
  self.onmessage=({data})=>{
    renderSet(g,r,data);
    const result=g.canvas.transferToImageBitmap();
    self.postMessage(result,[result]);
  };
}
export async function worker(){
  const w=new Worker(import.meta.url,{type:'module'});
  const g=buf(1120,102),out=buf(1120,102),r=createRenderer();
  const local=[],trip=[],copy=[];
  let mismatches=0;
  try {
    for(let i=0;i<48;i++){
      const run=()=>new Promise((resolve,reject)=>{
        const timeout=setTimeout(()=>reject(Error('worker timeout')),5000);
        w.onmessage=e=>{clearTimeout(timeout);resolve(e.data)};
        w.onerror=e=>reject(Error(e.message));
        w.postMessage(i);
      });
      const t=performance.now();
      renderSet(g,r,i);
      const mid=performance.now();
      const bitmap=await run();
      const received=performance.now();
      out.clearRect(0,0,1120,102);
      out.drawImage(bitmap,0,0);
      bitmap.close();
      const end=performance.now();
      if(i>=8){
        local.push(mid-t);
        trip.push(end-mid);
        copy.push(end-received);
      }
      if(different(pixels(out),pixels(g)))mismatches++;
    }
    return {local:summary(local),roundTrip:summary(trip),copy:summary(copy),mismatches};
  } finally {w.terminate();r.reset()}
}

// Give the packed rasterizer its best case, isolated opaque strokes.
// Both paths use the production kit, identical snap rules and a fresh target.
export async function raster(){
  const {createKit}=await import('/src/effects/pixel-kit.js');
  const g=buf(112,102),out=buf(112,102),img=out.createImageData(112,102);
  const a=new Uint32Array(img.data.buffer);
  const sw={globalAlpha:1,fillRect(x,y,w,h){
    const l=Math.max(0,x),r=Math.min(112,x+w);
    if(l>=r)return;
    for(let j=Math.max(0,y);j<Math.min(y+h,102);j++)a.fill(0xff28bdff,j*112+l,j*112+r);
  }};
  const native=createKit(g),cpu=createKit(sw),overlay=buf(112,102);
  const background=ctx=>{
    ctx.fillStyle="#a3426490";
    ctx.fillRect(0,0,112,102);
  };
  const paint=(kit,i,count)=>{
    for(let j=0;j<count;j++){
      const u=j*2.39+i*.035;
      kit.line(56+Math.cos(u)*15,51+Math.sin(u)*8,56+Math.cos(u)*40,51+Math.sin(u)*35,'#ffbd28',2);
    }
  };
  const tests=[];
  for(const lines of [1,6,60]){
    const direct=[],packed=[],combined=[];
    let mismatches=0;
    for(let i=0;i<40;i++){
      const t=performance.now();
      for(let j=0;j<20;j++){g.clearRect(0,0,112,102);background(g);paint(native,i+j,lines)}
      const mid=performance.now();
      for(let j=0;j<20;j++){a.fill(0);paint(cpu,i+j,lines);out.putImageData(img,0,0)}
      const end=performance.now();
      for(let j=0;j<20;j++){
        overlay.clearRect(0,0,112,102);background(overlay);
        a.fill(0);paint(cpu,i+j,lines);out.putImageData(img,0,0);
        overlay.drawImage(out.canvas,0,0);
      }
      const mixed=performance.now();
      if(i>=8){combined.push((mixed-end)/20);direct.push((mid-t)/20);packed.push((end-mid)/20)}
      if(different(pixels(g),pixels(overlay)))mismatches++;
    }
    tests.push({lines,native:summary(direct),isolated:summary(packed),overlay:summary(combined),mismatches});
  }
  return tests;
}

// Does a cost-aware order still help on *other* animation samples?
// Learn on the first half, replay the second. Keep periods and hero clock.
export async function balance(){
  const {drawScene}=await import('/src/engine/pixel-scene.js');
  const {createCadence}=await import('/src/engine/cadence.js');
  const cards=presets.filter(p=>p.art).map(p=>({p,train:[],test:[]}));
  const g=buf(112,102);
  g.translate(56,78);
  for(let i=0;i<76;i++)for(let j=0;j<cards.length;j++){
    const a=cards[(i+j)%cards.length],view={isolated:true,walking:true,facing:i%4};
    const t=performance.now();
    for(let k=0;k<3;k++)drawScene(g,a,(i+.001)/30,view,k);
    if(i>=12)a[i<44?'train':'test'].push(performance.now()-t);
  }
  for(const a of cards)a.weight=summary(a.train)[0];
  const result=[];
  for(const count of [10,12,16,20])for(const hz of [57.5,60]){
    const scores=[[],[]];
    for(let offset=0;offset<20;offset++){
      const group=Array.from({length:count},(_,j)=>cards[(offset+j*7)%20]);
      for(const weighted of [0,1]){
        const clock=createCadence();
        const order=group.slice(1);
        if(weighted){
          // Train from earlier samples, then let all groups re-enter.
          for(const a of group)clock.add(a.p,9,false).sampleMs=a.weight;
          clock.begin();
        }
        clock.add(group[0].p,0,true);
        for(const a of order)clock.add(a.p,9,false);
        const prev=new Map();
        for(let i=0;i<240;i++){
          clock.schedule(1000+(i+.001)*1000/hz,count);
          let cost=0;
          for(const a of group){
            const tick=Math.floor(clock.active.find(g=>g.p===a.p).time*30);
            if(prev.get(a)!==tick)cost+=a.test[tick%32];
            prev.set(a,tick);
          }
          if(i>0)scores[weighted].push(cost);
        }
      }
    }
    result.push({count,hz,original:summary(scores[0]),heavyFirst:summary(scores[1])});
  }
  return result;
}
