import { layersFor } from './crowd.js';
import { ms, mib } from './results.js';

// Same coordinates and clocks for both members of each pair. The existing
// comparison series stays unchanged. All four wearers share one pattern.
export function createTurns(canvas, now, catalog, runtime) {
  const cases = [],
    rows = [];
  for (const id of ['nocturne', 'p01']) {
    const p = catalog.get(id);
    if (!p || !runtime.ready(p)) continue;
    for (const turn of [false, true]) cases.push({ count: 4, patterns: [p], compass: true, turn });
  }
  canvas.width = 1080;
  canvas.height = 850;
  const g = canvas.getContext('2d');
  let scene, tick, times, intervals, previous;
  return {
    next(state) {
      const test = cases[rows.length];
      if (!test) return rows;
      const p = test.patterns[0];
      state.label = 'Cztery postacie · ' + p.name + (test.turn ? ' · obroty' : ' · przodem');
      if (!scene) {
        runtime.setTrial(true);
        scene = layersFor(test, canvas, runtime);
        tick = 0;
        times = [];
        intervals = [];
      }
      scene.move(tick);
      g.clearRect(0, 0, canvas.width, canvas.height);
      const start = now();
      scene.draw(g);
      const time = now() - start;
      scene.verify();
      if (tick >= 12) {
        times.push(time);
        intervals.push(start - previous);
      }
      previous = start;
      if (++tick === 108) {
        const s = runtime.stats();
        rows.push({
          title: p.name,
          turn: test.turn,
          avg: times.reduce((x, y) => x + y, 0) / times.length,
          p95: times.sort((a, b) => a - b)[91],
          frame95: intervals.sort((a, b) => a - b)[91],
          bytes: s.hdBytes + s.pixelBytes,
        });
        scene = null;
      }
    },
  };
}
export function turnsReport(lines, rows) {
  lines.push(
    '',
    'Cztery postacie z jednym wzorem • po 96 klatek przy tym samym ruchu, bez ramek i obrysów. Obrót postaci co 12 klatek, cztery różne kierunki naraz.',
    'Aury HD zachowują stałą orientację. Obracają się tylko aury pikselowe.',
    'Wzór | ustawienie | JS śr. / P95 | P95 odstępu klatek klienta | bufory i poświaty',
  );
  for (const r of rows)
    lines.push(
      [
        r.title,
        r.turn ? 'obroty' : 'przodem',
        ms(r.avg) + ' / ' + ms(r.p95),
        ms(r.frame95),
        mib(r.bytes),
      ].join(' | '),
    );
  if (rows.length !== 4) lines.push('Niepełny pomiar kierunków.');
}
