import test from 'node:test';
import assert from 'node:assert/strict';
import { samples } from '../src/engine/timing.js';
import { presets } from '../src/catalog.js';
import { contours } from '../src/auras/contours.js';
import { createReplay, scenarios, replayReport } from '../src/lab/replay.js';
import { createGpu } from '../src/lab/gpu.js';
const catalog = new Map([...presets, ...contours].map((p) => [p.id, p]));
test('tail statistics use paired samples, keep scene and sky separate and reset', () => {
  const s = samples(true);
  for (let i = 1; i <= 200; i++) s.add(i, { scene: 1, sky: 2, pixel: i });
  const a = s.summary();
  assert.equal(a.p99, 198);
  assert.equal(a.low, 1000 / 199.5);
  assert.equal(a.slow, 167);
  assert.equal(a.stalls, 151);
  assert.equal(a.js95, 193);
  assert.equal(a.js99, 201);
  assert.equal(a.jsMax, 203);
  assert.equal(a.ms, 103.5);
  assert.ok(Math.abs(a.deviation - Math.sqrt(39999 / 12)) < 1e-8);
  s.reset();
  assert.deepEqual(s.summary(), samples().summary());
});
test('resolution guard, common pattern and mixed crowd cardinalities', () => {
  const fixed = scenarios(catalog, 1280, 720);
  assert.equal(fixed.length, scenarios(catalog, 5000, 4000).length);
  assert.equal(fixed.length + 1, scenarios(catalog, 1000, 600).length);
  for (const n of [2, 5, 10, 20, catalog.size, 50, 100, 200]) {
    const c = fixed.find((s) => s.title === 'Mix ' + n);
    assert.equal(
      new Set(Array.from({ length: n }, (_, slot) => c.resolve({ slot }))).size,
      Math.min(catalog.size, n),
    );
  }
});
test('complete simulation has matched callbacks, a single sky, no other players or GPU required', () => {
  let time = 0,
    live = 0;
  const doc = {
    querySelector: () => ({ width: 1280, height: 720 }),
    createElement: () => ({
      style: {},
      remove() {
        live--;
      },
      getContext: (k) =>
        k === '2d'
          ? {
              fillRect() {},
              drawImage() {},
              save() {},
              restore() {},
              translate() {},
              scale() {},
              canvas: { width: 1280, height: 720 },
            }
          : null,
    }),
  };
  const r = { paint: () => true, sky() {} };
  const runtime = {
    request() {},
    reset() {},
    setTrial() {},
    ready: () => true,
    renderer: () => r,
    stats: () => ({ pixelBytes: 100, geometryBytes: 4 }),
  };
  const replay = createReplay(doc, () => time, catalog, runtime, {
    append() {
      live++;
    },
  });
  let data;
  for (let f = 0; f < 16500 + 1000 * contours.length && !data; f++) {
    time += 17;
    data = replay.next({}, false);
  }
  replay.dispose();
  assert.equal(live, 0);
  assert.equal(data.rows.length, scenarios(catalog, 1280, 720).length);
  assert.match(data.gpu.reason, /WebGL/);
  for (const row of data.rows) {
    assert.equal(row.on.frames, 120 * row.rounds);
    assert.equal(row.off.frames, 120 * row.rounds);
    assert.equal(row.on.fps, row.off.fps);
    assert.ok(row.skies === 0 || row.skies === 120 * row.rounds);
    assert.equal(row.entryGap, 17);
  }
  assert.deepEqual(
    data.breakdown.waves.map((r) => r.count),
    [1, 20, 50, 100, 200],
  );
  assert.equal(
    data.breakdown.rows.length,
    contours.length + 3 + presets.filter((p) => p.effects && p.id !== 'p01').length,
  );
  assert.ok(data.rows.every((row) => row.worstJS.gap === 17 && row.worstGap.frame === 1));
  const lines = [];
  replayReport(lines, data);
  assert.doesNotMatch(lines.join(' '), /undefined|NaN|Infinity|niepełna/);
  assert.equal(data.rows.find((r) => r.title === 'Mix 200').painted, 200);
});
test('GPU feature denial stays local to the optional control', () => {
  const probe = createGpu(
    {
      createElement: () => ({
        getContext() {
          throw Error('disabled');
        },
      }),
    },
    () => 0,
  );
  assert.equal(probe.next().reason, 'disabled');
  probe.dispose();
  probe.dispose();
});

test('200-person cases repeat three times and vary only the phases of the same costumes', () => {
  const fixed = scenarios(catalog, 1280, 720);
  for (const styles of [8, 200]) {
    const pair = fixed.filter((c) => c.styles === styles && c.count === 200);
    assert.equal(pair.length, 2);
    assert.ok(!pair[0].stagger && pair[1].stagger);
    assert.ok(pair.every((c) => c.rounds === 3));
    for (let slot = 0; slot < 200; slot++) assert.equal(pair[0].resolve({ slot }), pair[1].resolve({ slot }));
  }
});
