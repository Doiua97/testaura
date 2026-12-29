import test from 'node:test';
import assert from 'node:assert/strict';
import { createMapAdapter } from '../src/integration/map.js';
import { createPlayers } from '../src/integration/players.js';
import { createCadence } from '../src/engine/cadence.js';
import { playerCell, immersion } from '../src/engine/outfit.js';
import { createOutlines } from '../src/engine/outlines.js';
import { createPoseClock } from '../src/engine/motion.js';

function player() {
  return {
    isPlayer: true, fw: 32, fh: 48, frames: [{}, {}, {}, {}],
    sprite: {width: 128, height: 768}, d: {id: 42}, imgLoaded: true,
    rx: 1, ry: 2, frame: 0, activeFrame: 0, row: 0,
    getCharacterLeft: () => 32, getCharacterTop: () => 48, getOrder: () => 2.5,
    getBgX() { return this.frame * 32; },
    getBgY() { return this.row * 48; },
  };
}

test('direct NI crop covers every direction, step and GIF phase including static animation', () => {
  const h = player(), view = { x: 48, y: 94 }, out = {};
  for (let i=0; i<64; i++) {
    h.frame = i%4;
    h.row = (i>>2)%4;
    h.activeFrame = i>>4;
    assert.ok(playerCell(h, view, out));
    assert.deepEqual([out.sx, out.sy, out.dx, out.dy], [32*(i%4), 48*(i>>2), 32, 48]);
  }
  h.staticAnimation = true;
  assert.ok(playerCell(h, view, out));
  assert.equal(out.sy, 144);
  h.sprite.height = 192;
  assert.equal(playerCell(h, view, out), false);
});

test('skip the NI placeholder and incomplete images, keep probe for nonstandard outfits', () => {
  const h = player();
  let calls = 0;
  h.drawIcon = (g) => { calls++; g.drawImage(h.sprite,0,0,32,48,32,48,32,48); };
  h.placeHolderCharacter = h.sprite;
  const r = createOutlines((w,h)=>({canvas:{width:w,height:h},clearRect(){},save(){},restore(){},drawImage(){},fillRect(){}}));
  const get = () => r.get(h,{c:'#abcdef'},null,false,true,{x:48,y:94});
  assert.equal(get(),null);
  h.sprite = {width:32,height:48,complete:false};
  assert.equal(get(),null);
  assert.equal(calls,0);
  h.sprite.complete=true;
  assert.ok(get());
  assert.equal(calls,1);
  r.clear();
  assert.equal(r.bytes(),0);
});

test('NI depth and fade are per wearer, floor follows submerged feet and pooled views reset', () => {
  const h=player(), list=[], samples=[];
  const p={id:'p42',kind:'pixel',art:true,baseScale:85};
  const e={hero:h, map:{getDrawable:()=>true,water:[]},
    renderer:{getList:()=>list,add:(...args)=>list.push(...args)}};
  let ms=0;
  const record=(g)=>samples.push([g.y,g.globalAlpha]);
  const scene=createMapAdapter({now:()=>ms,resolve:()=>p,settings:{},
    runtime:{ready:()=>true,request(){},renderer:()=>({ground:record,paint:record})},
    onError(e){throw e;}});
  for (const [depth,alpha,sink,crop] of [[8,.25,8,8],[16,.5,16,16],[36,.75,0,4],[0,1,0,0]]) {
    h.warShadowOpacity=alpha;
    e.map.water[513]=depth;
    const frame={rx:h.rx,ry:h.ry,height:48};
    immersion(e.map,h,frame);
    assert.deepEqual([frame.sink,frame.submerged],[sink,crop]);
    list.length=samples.length=0;
    list.push(h);
    ms+=16;
    scene.draw(e);
    for(const layer of list.slice(1))layer.draw({save(){},restore(){},scale(x,y){assert.deepEqual([x,y],[.85,.85])},translate(x,y){this.y=y;},globalAlpha:1});
    assert.deepEqual(samples,[[94+sink,alpha*(crop ? .25 : 1)],[94+sink,alpha],[94+sink,alpha]]);
  }
});

test('NI lifecycle replays the roster, skips NPC lookups, warms new outfits and detaches', () => {
  const h=player(), handlers=new Map();
  let warms=0, lookups=0, removed=0;
  const r=createPlayers({arrived(){removed++;}},()=>warms++);
  const e={apiData:{NEW_OTHER:'new',UPDATE_OTHER:'update',REMOVE_OTHER:'remove'},
    others:{getById(){lookups++;}}};
  const api={addCallbackToEvent(k,fn){handlers.set(k,fn);if(k==='new')fn(h);},
    removeCallbackFromEvent(k){handlers.delete(k);}};
  r.connect(e,api);
  for(let i=0;i<100;i++){
    assert.ok(r.has(e,h));
    assert.ok(!r.has(e,{d:{id:i}}));
    handlers.get('update')(h);
  }
  assert.equal(lookups,0);
  assert.equal(warms,1);
  h.sprite={};
  handlers.get('update')(h);
  assert.equal(warms,2);
  handlers.get('remove')(h);
  assert.equal(removed,1);
  assert.ok(!r.has(e,h));
  r.disconnect();
  assert.equal(handlers.size,0);
});

test('steady 30 and 60 FPS preserve cadence, spikes or expensive frames still apply pressure', () => {
  for(const [fps,ms,p95,dev,level] of [[30,.2,34,1,0],[60,.2,18,1,0],[30,7,34,1,2],[30,.2,51,7,2]]) {
    const c=createCadence();
    const hero=c.add({id:'hero'},0,true);
    const far=c.add({id:'other'},9,false);
    for(let i=1;i<=3;i++) {
      c.feedback(fps,ms,p95,dev);
      c.schedule(i*800,2);
    }
    assert.equal(c.schedule(2500,2),level);
    assert.equal(hero.period,2);
    assert.equal(far.period,level?8:2);
  }
});

test('NI native movement covers the first observed frame and retains the stop accent',()=>{
  for(const self of [true,false]){
    const clock=createPoseClock();
    const hero=player();
    const f={hero,self,rx:1,ry:2,p:{}};
    hero.stop=false;hero.inMove=true;
    clock.begin();clock.track(f,0);
    assert.ok(f.walking);
    hero.stop=true;hero.inMove=false;
    clock.begin();clock.track(f,60);
    assert.ok(f.walking);
    clock.begin();clock.track(f,120);
    assert.ok(!f.walking);
    assert.equal(f.idleSince,.115);
  }
});
