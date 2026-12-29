import { auraScale } from '../engine/layout.js';
import { pairedTrial, pairedReport } from './reference.js';
import { createTurns, turnsReport } from './turns.js';
import { createHybrid } from './hybrid.js';
import { ms, number } from './results.js';

// Use the normal loader, including its integrity checks and any browser cache.
export function createStartup(doc, now, catalog, runtime, monitor) {
  const deck = ['p01', 'p01'].map((id) => catalog.get(id)).filter(Boolean);
  const rows = [];
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d');
  let compare, paired, sample, start, last, done, hybrid, turns, rotation, awaiting;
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
      const maps = [...catalog.values()].filter((p) => p.kind === 'contour');
      if (!hybrid && maps.length) {
        if (!awaiting) {
          runtime.request([...deck, ...maps]);
          awaiting = now() + 10000;
        }
        if (now() < awaiting && maps.some((p) => !runtime.ready(p) && !runtime.failed(p.id))) return;
      }
      if (!paired) {
        compare ??= pairedTrial(doc, now, catalog, runtime);
        paired = compare.next(state);
        state.progress = limit * 0.62;
        if (!paired) return;
        compare.dispose();
        compare = null;
      }
      state.label = 'Canvas 2D i WebGL 2 · warstwy i atmosfera';
      state.progress = limit * 0.8;
      hybrid ??= createHybrid(
        doc,
        now,
        deck
          .slice(0, 1)
          .filter((p) => runtime.ready(p))
          .map((p) => ({ p, renderer: runtime.renderer(p) })),
        maps.filter((p) => runtime.ready(p)).map((p) => ({ p, renderer: runtime.renderer(p) })),
      );
      const result = hybrid.next();
      if (result) return { rows, rotation, paired, hybrid: result };
      return;
    }
    const p = deck[rows.length];
    state.progress = (limit * 0.4 * rows.length) / deck.length;
    state.label = 'Spotkanie · ' + p.name;
    const t = now();
    if (!sample) {
      sample = { title: p.name, warm: runtime.ready(p), longest: 0 };
      monitor?.(sample);
      start = last = t;
      runtime.request([p]);
    }
    sample.longest = Math.max(sample.longest, t - last);
    last = t;
    if (done) {
      rows.push(sample);
      sample = done = null;
      return;
    }
    if (!runtime.ready(p)) {
      if (!runtime.failed(p.id) && t - start < 10000) return;
      sample.error = runtime.failed(p.id) ? 'Błąd zasobu' : 'Limit czasu';
    } else {
      const r = runtime.renderer(p);
      const f = {
        x: 128,
        y: 160,
        scale: auraScale(p),
        height: 48,
        self: false,
        p,
        t: 1,
      };
      g.resetTransform();
      g.clearRect(0, 0, 256, 256);
      g.setTransform(f.scale, 0, 0, f.scale, f.x, f.y);
      const first = now();
      r.paint(g, p, f.t, false, f);
      r.paint(g, p, f.t, true, f);
      g.resetTransform();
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
      compare?.dispose();
      hybrid?.dispose();
      canvas.width = canvas.height = 0;
      runtime.setTrial(false);
    },
  };
}
export function startupReport(lines, { rows, rotation, paired, hybrid }) {
  lines.push(
    '',
    'Pierwsze spotkanie • wzór na osobnym Canvas 2D',
    'Czas do narysowania obejmuje oczekiwanie na klatkę.',
    'Wzór | do narysowania | JS rysowania | najdłuższy odstęp klatek | moduł z importem',
  );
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
          ].join(' | '),
    );
  }
  turnsReport(lines, rotation);
  pairedReport(lines, paired);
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
    'Wiersze z nazwami odtwarzają wypełnienia z 4 klatek tylnej warstwy. Liczba i kontrola pikseli dotyczą ostatniej pary. Bez kosztu zapisu poleceń, ścieżek i gradientów.',
    'Prostokąty | Canvas 2D śr. / P95 | WebGL 2 → Canvas 2D śr. / P95 | różne piksele',
  );
  const pair = (a) => ms(a.avg) + ' / ' + ms(a.p95);
  for (const r of hybrid.rows) lines.push([r.count, pair(r.plain), pair(r.batch), r.mismatch].join(' | '));

  if (hybrid.failed) lines.push('Pełna próba WebGL 2 niedostępna. Gra zachowuje Canvas 2D.');
  if (hybrid.frames?.length) {
    lines.push(
      '',
      'Pełne klatki 384×256 • obie warstwy, kontury z atmosferą • bez postaci. JS śr. / P95 razem z generowaniem, transferem i powrotem. Kontrola RGBA każdej próbki poza czasem. Bez oczekiwania na GPU.',
      'Wzór | tryb GL | Canvas 2D | hybryda | zmienione klatki | różne piksele łącznie | powroty GL / prostokąty GL z rozgrzewką',
    );
    for (const row of hybrid.frames)
      lines.push(
        [
          row.name,
          row.mode,
          pair(row.plain),
          pair(row.hybrid),
          row.changed + '/' + row.painted,
          row.differences,
          row.transfers == null ? '–' : row.transfers + '/' + row.boxes,
        ].join(' | '),
      );
    lines.push(
      hybrid.frames.some((r) => r.changed)
        ? 'Różnice RGBA • pozostaje Canvas 2D.'
        : 'Próbki zgodne • test nie zmienia trybu gry.',
    );
  }

  if (hybrid.retained?.length) {
    lines.push(
      '',
      'Atlas WebGL 2 • 768×432 • 16 par na scenę • jeden powrót na klatkę. Obie warstwy i atmosfera bez postaci.',
      'Nazwy aur oznaczają atmosferę w GL. W tłumie GL składa tylko podłoże. Dane obejmują wysłane tekstury i polecenia po rozgrzewce, bez kopii powrotnej i pamięci sterownika.',
      'Scena | Canvas JS śr. / P95 | atlas JS śr. / P95 | KiB/kl. | różne klatki | piksele łącznie | maks. Δ kanału',
    );
    for (const r of hybrid.retained)
      lines.push(
        [
          r.name,
          pair(r.plain),
          pair(r.hybrid),
          number(r.bytes / 1024, 2),
          r.changed + '/' + r.painted,
          r.differences,
          r.peak,
        ].join(' | '),
      );
  }
}
