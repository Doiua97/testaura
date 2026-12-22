import test from 'node:test';
import assert from 'node:assert/strict';
import { poseRoles } from '../src/engine/poses.js';
import { pixelFrame } from '../src/engine/layout.js';
import { presets } from '../src/catalog.js';
import { effects } from '../src/auras/pixel.js';
import { bounds } from '../src/auras/pixel-bounds.js';
import { createKit } from '../src/effects/pixel-kit.js';
import { pose } from '../src/engine/pixel-scene.js';
import { measure } from '../tools/pixel-bounds.mjs';

function* validation() {
  for (let n = 1; n < 3600; n += 2) yield n;
  for (let i = 1; i <= 800; i++) yield i * 4219 + 15;
}
test('independent ticks fit the generated surface including all scaled and rotated shapes', () => {
  const { x, y } = pixelFrame;
  for (const p of presets.filter((p) => p.kind === 'pixel')) {
    if (p.art) {
      // The preview clips at the same fixed cell boundary. Verify every pass and pose
      // produces finite, visible commands, including the first frame after a turn.
      assert.deepEqual(bounds[p.id], [112, 102, 112, 102]);
      let count = 0, depth = 0;
      const kit = createKit({
        globalAlpha: 1,
        save(){depth++}, restore(){depth--}, scale(){}, rotate(){}, translate(){},
        createRadialGradient(){return {addColorStop(){}}},
        fillRect(a,b,w,h){
          if(!Number.isFinite(a+b+w+h)) throw Error('Invalid geometry '+p.id);
          count++;
        }
      });
      for(const facing of [0,1,2,3]) for(const walking of [false,true]){
        for(const pass of ['ground','back','front']) {
          count=0;
          for(let tick=0;tick<120;tick+=3) {
            effects[p.id](pose(p,{facing,walking},tick),pass,kit);
            assert.equal(depth,0);
          }
          assert.ok(count>0,p.id+' '+pass);
        }
      }
      continue;
    }
    if (p.mount)
      for (const [i, role] of poseRoles(p.mount).entries()) {
        const [ox, oy, w, h] = bounds[p.id].slice(4 + i * 4);
        const { minX, maxX, minY, maxY } = measure(p, effects[p.id], false, validation(), role);
        assert.ok(minX > -ox && maxX < w - ox && minY > -oy && maxY < h - oy, p.id + ' ' + role);
        assert.ok(w <= pixelFrame.width && h <= pixelFrame.height);
      }
    for (const front of [false, true]) {
      const [w, h] = bounds[p.id].slice(front ? 2 : 0);
      const { minX, maxX, minY, maxY } = measure(p, effects[p.id], front, validation());
      assert.ok(
        minX > -x && minY > -y && maxX < w - x && maxY < h - y,
        JSON.stringify({ id: p.id, front, minX, maxX, minY, maxY, w, h }),
      );
      assert.ok(
        w <= (front ? pixelFrame.width : pixelFrame.backWidth) &&
          h <= (front ? pixelFrame.height : pixelFrame.backHeight),
      );
    }
  }
});
