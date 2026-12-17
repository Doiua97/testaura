import { createRig } from './rig.js';
import { ms } from './results.js';

// Isolate instrumentation from the frame pacing run. Waves grow in one
// continuous scene, retaining pre-existing actors, poses and surfaces.
const keys = ['scene', 'rear', 'front', 'outline', 'sky'];
export function breakdown(doc, runtime, now, tests) {
  const singles = tests.filter(
    (c) =>
      c.count === 1 &&
      c.width === 1280 &&
      c.height === 720 &&
      c.patterns.length &&
      c.move &&
      c.title !== 'Widok klienta' &&
      !Object.keys(c.settings).length,
  );
  const mix = tests.find((c) => c.count === 200 && c.stagger && c.styles === 200);
  const cases = [...singles, mix],
    rows = [],
    waves = [];
  let rig,
    tick = 0,
    sum;
  function dispose() {
    rig?.dispose();
    rig = null;
  }
  function next(state) {
    const c = cases[rows.length],
      multi = c === mix;
    state.label = multi ? 'Fale wejść · do 200 postaci' : 'Podział kosztów · ' + c.patterns[0].name;
    if (!rig) {
      runtime.request(c.patterns);
      rig = createRig(doc, runtime, now, { ...c, detail: true });
      sum = { scene: 0, rear: 0, front: 0, outline: 0, sky: 0 };
      tick = 0;
    }
    const visible = multi ? [1, 20, 50, 100, 200][Math.floor(tick / 12)] : 1;
    const cost = rig.render(tick, true, true, undefined, visible);
    if (rig.metrics.painted !== visible)
      throw Error(
        'Niepełny pomiar warstw ' + c.title + ' ' + rig.metrics.painted + '/' + visible + ' kl. ' + tick,
      );
    if (multi && tick % 12 === 0)
      waves.push({
        count: visible,
        ms: cost.scene + cost.pixel + cost.sky,
        generated: rig.metrics.generated,
        misses: rig.metrics.outlines.misses,
      });
    const start = multi ? 48 : 8;
    if (tick >= start) for (const key of keys) sum[key] += cost[key];
    if (++tick === (multi ? 60 : 56)) {
      for (const key of keys) sum[key] /= tick - start;
      rows.push({ ...sum, name: multi ? 'Ostatnia fala ×200' : c.patterns[0].name });
      dispose();
      if (rows.length === cases.length) return { rows, waves };
    }
  }
  return { next, dispose };
}
export function breakdownReport(lines, { rows, waves }) {
  lines.push(
    '',
    'Podział kosztów • osobna próba z dodatkowymi zegarami, średnie JS. Pojedyncze wzory 48 klatek po rozgrzewce, ostatnia fala 12 klatek od wejścia.',
    'Wzór | scena | podłoże lub tył | sylwetka lub przód | pobranie i generowanie obrysu | atmosfera',
  );
  for (const row of rows) lines.push([row.name, ...keys.map((k) => ms(row[k]))].join(' | '));
  lines.push(
    'Fale wejść co 12 klatek • te same postacie pozostają na planszy. Koszt JS w klatce wejścia, nowe warstwy / obrysy.',
  );
  for (const wave of waves)
    lines.push(wave.count + ' os. • ' + ms(wave.ms) + ' • ' + wave.generated + ' / ' + wave.misses);
}
