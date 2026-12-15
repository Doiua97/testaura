import { createTurns, turnsReport } from './turns.js';
import { createHybrid } from './hybrid.js';
import { scaleFor } from '../engine/layout.js';
import { ms, number } from './results.js';

// Use the normal loader, including its integrity checks and any browser cache.
export function createStartup(doc, now, catalog, runtime, monitor) {
  const deck = ['nocturne', 'abyss', 'p01', 'nocturne'].map((id) => catalog.get(id)).filter(Boolean);
  const rows = [];
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  let sample, start, last, done, hybrid, turns, rotation;
  runtime.setTrial(true);
  function next(state, suite) {
    const limit = suite ? 0.02 : 1;
    if (rows.length === deck.length) {
      if (!rotation) {
        turns ??= createTurns(canvas, now, catalog, runtime);
        rotation = turns.next(state);
        state.progress = limit * 0.5;
        if (!rotation) return;
        canvas.width = canvas.height = 0;
      }
      state.label = 'Canvas 2D i WebGL 2 · prostokąty';
      state.progress = limit * 0.8;
      hybrid ??= createHybrid(doc, now);
      const result = hybrid.next();
      if (result) return { rows, rotation, hybrid: result };
      return;
    }
    const p = deck[rows.length];
    state.progress = (limit * 0.4 * rows.length) / deck.length;
    state.label = 'Spotkanie · ' + p.name;
    const t = now();
    if (!sample) {
      sample = { title: p.name, warm: runtime.ready(p) && runtime.nameReady(p), longest: 0 };
      monitor?.(sample);
      start = last = t;
      runtime.request([p], true);
    }
    sample.longest = Math.max(sample.longest, t - last);
    last = t;
    if (done) {
      rows.push(sample);
      sample = done = null;
      return;
    }
    if (!runtime.ready(p) || !runtime.nameReady(p)) {
      if (!runtime.failed(p.id) && t - start < 10000) return;
      sample.error = runtime.failed(p.id) ? 'Błąd zasobu' : 'Limit czasu';
    } else {
      const r = runtime.renderer(p);
      const f = {
        x: 128,
        y: 160,
        scale: scaleFor(p) / 100,
        height: 48,
        self: false,
        p,
        t: 1,
        nick: 'Aura Lab',
      };
      g.resetTransform();
      g.clearRect(0, 0, 256, 256);
      g.setTransform(f.scale, 0, 0, f.scale, f.x, f.y);
      const first = now();
      r.paint(g, p, f.t, false, f);
      r.paint(g, p, f.t, true, f);
      g.resetTransform();
      r.drawName(g, f, true);
      const end = now();
      sample.first = end - start;
      sample.paint = end - first;
    }
    monitor?.(null);
    done = true;
  }
  return {
    next,
    dispose() {
      monitor?.(null);
      hybrid?.dispose();
      canvas.width = canvas.height = 0;
      runtime.setTrial(false);
    },
  };
}
export function startupReport(lines, { rows, rotation, hybrid }) {
  lines.push(
    '',
    'Pierwsze spotkanie • wzór i ramka na osobnym Canvas 2D',
    'Do narysowania obejmuje oczekiwanie na klatkę. Odczyt obejmuje SHA-256 i może korzystać z pamięci przeglądarki. Moduł i grafiki ładują się równolegle.',
    'Wzór | do narysowania | JS rysowania | najdłuższy odstęp klatek | moduł z importem | aura i ramka (KiB / odczyt / dekodowanie)',
  );
  const asset = (a) => (a ? [number(a.bytes / 1024, 2), ms(a.read), ms(a.decode)].join(' / ') : '–');
  for (const r of rows) {
    lines.push(
      r.error
        ? r.title + ' • ' + r.error
        : [
            r.title + (r.warm ? ' (gotowy)' : ''),
            ms(r.first),
            ms(r.paint),
            ms(r.longest),
            r.module == null ? 'bez nowego importu' : ms(r.module),
            asset(r.aura),
            asset(r.name),
          ].join(' | '),
    );
  }
  turnsReport(lines, rotation);
  lines.push('', 'Canvas 2D i WebGL 2 • próba poza grą');
  if (hybrid.message) {
    lines.push(hybrid.message);
    return;
  }
  lines.push(
    'Start kontekstu i programu ' +
      ms(hybrid.init) +
      ' • ' +
      hybrid.samples +
      ' par prób po rozgrzewce. JS z przeniesieniem obrazu do Canvas 2D, bez oczekiwania na GPU. Kontrola RGBA ostatniej pary poza pomiarem.',
    'Prostokąty | Canvas 2D śr. / P95 | WebGL 2 → Canvas 2D śr. / P95 | różne piksele',
  );
  const pair = (a) => ms(a.avg) + ' / ' + ms(a.p95);
  for (const r of hybrid.rows) lines.push([r.count, pair(r.plain), pair(r.batch), r.mismatch].join(' | '));
}
