import test from 'node:test';
import assert from 'node:assert/strict';
import { createKit } from '../src/effects/pixel-kit.js';
import { presets } from '../src/catalog.js';
import { effects } from '../src/auras/pixel.js';
import { pose } from '../src/engine/pixel-scene.js';

function recorder() {
  const calls = [], stack = [];
  let gradients = 0;
  const g = {
    globalAlpha: 1,
    save() { stack.push([this.globalAlpha, this.fillStyle]); },
    restore() { [this.globalAlpha, this.fillStyle] = stack.pop(); },
    rotate() {},
    translate() {},
    fillRect(...args) { calls.push([this.fillStyle, this.globalAlpha, ...args]); },
    createRadialGradient(...args) {
      gradients++;
      return { args, stops: [], addColorStop(i,c) { this.stops.push([i,c]); } };
    },
  };
  return {kit:createKit(g),calls,gradients:()=>gradients};
}

test('opaque runs join only on the pixel grid, repeated transparent hits are preserved', () => {
  const {kit,calls}=recorder();
  const draw=()=>kit.line(0,0,9,0,'#ff3344',2);
  draw();
  assert.deepEqual(calls, [['#ff3344',1,0,0,11,2]]);
  calls.length=0;
  kit.alpha(.5,draw);
  kit.at(0,0,()=>{ kit.rotate(.3); draw(); });
  kit.line(0,0,9,0,'#ff334480',2);
  assert.equal(calls.length,30);
  draw();
  assert.equal(calls.length,31);
});

test('a gradient hit requires identical center, radius, color and context', () => {
  const {kit,gradients}=recorder();
  kit.halo(1,2,6,'#cc2211');
  kit.halo(1,2,6,'#cc2211',.3);
  assert.equal(gradients(),1);
  kit.halo(1,2,6,'#22cc11');
  kit.halo(9,2,6,'#22cc11');
  kit.halo(9,2,14,'#22cc11');
  kit.halo(9,10,14,'#22cc11');
  assert.equal(gradients(),5);
  const other=recorder();
  other.kit.halo(9,10,14,'#22cc11');
  assert.equal(other.gradients(),1);
});

test('every declared static floor has invariant resting commands in all four rows', () => {
  const fixed=presets.filter(p=>p.staticGround);
  // The current collection has animated floors. Check their cache policy too.
  for(const p of presets.filter(p=>p.live&&!([5,8,10].includes(p.live)))){
    const ground=tick=>{
      const {kit,calls}=recorder();
      effects[p.id](pose(p,{facing:0,walking:false},tick),'ground',kit);
      return calls;
    };
    assert.notDeepEqual(ground(0),ground(15),p.id);
    assert.ok(!p.staticGround);
  }
  for(const p of fixed){
    let expected;
    for(const facing of [0,1,2,3]) for(const tick of [0,1,16,50,59,80,109,115,602]){
      const {kit,calls}=recorder();
      effects[p.id](pose(p,{facing,walking:false},tick),'ground',kit);
      const output=JSON.stringify(calls);
      assert.ok(calls.length);
      expected ??= output;
      assert.equal(output,expected,p.id);
    }
  }
});
