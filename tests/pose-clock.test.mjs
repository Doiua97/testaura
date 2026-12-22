import test from 'node:test';
import assert from 'node:assert/strict';
import { createPoseClock } from '../src/engine/motion.js';
import { pose } from '../src/engine/pixel-scene.js';
import { presets } from '../src/catalog.js';

test('map coordinates, independent stop accents, facing, and teleport reset', () => {
  const clock = createPoseClock();
  const p = presets.find(p => p.art);
  const a = {p, hero:{d:{id:5}}, rx:2, ry:4, facing:0};
  const b = {...a, hero:{d:{id:6}}};
  const step = ms => {
    clock.begin();
    for (const actor of [a,b]) clock.track(actor,ms);
    return pose(p, a, Math.floor(ms * .03));
  };
  assert.equal(step(0).m, 0);
  a.x = 500;
  assert.equal(step(50).m, 0);
  let t = 50;
  for (const [dir,dx,dy] of [[0,0,1],[1,-1,0],[2,1,0],[3,0,-1]]) {
    a.facing=dir;
    a.rx+=dx/8;
    a.ry+=dy/8;
    const z=step(t+=50);
    assert.deepEqual([z.m,z.dx,z.dy],[1,dx,dy]);
    assert.equal(b.walking,false);
  }
  assert.equal(step(t+100).m,1);
  assert.equal(step(t+150).m,0);
  assert.ok(step(t+450).v>0);
  assert.notEqual(a.idleSince,b.idleSince);
  a.rx+=50;
  assert.equal(step(t+500).m,0);
  clock.clear();
  assert.equal(step(t+600).p,0);
});
