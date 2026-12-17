import { actors } from './actors.js';
import { samples } from '../engine/timing.js';
import { ms, mib, number } from './results.js';

// Same exact actors, palette order, movement, preview and clock. Do not mix
// readback or a renderer reset into a timed interval. Reverse the second pass.
const sizes = [0, 16, 32, 64, 128],
  order = [...sizes, ...sizes.slice().reverse()];
const count = 200,
  warm = 18,
  end = warm + 30;
export function outlineTrial(doc, now, renderer, patterns, preview) {
  const canvas = doc.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 720;
  canvas.style.cssText = 'display:block;width:100%;height:88px;object-fit:contain;pointer-events:none';
  const g = canvas.getContext('2d', { alpha: false });
  const sheet = actors(doc, count, count, true);
  const views = sheet.list.map((hero, i) => ({
    hero,
    p: patterns[i % patterns.length],
    self: !i,
    scale: 1,
    pack: true,
    unscaled: true,
  }));
  const results = new Map(
    sizes.map((size) => [
      size,
      { size, cost: samples(true), setup: 0, update: 0, peak: 0, pages: 0, diff: 0 },
    ]),
  );
  let seq = 0,
    tick = 0,
    rt,
    ref,
    last,
    previous,
    pass = 0,
    expected;
  function make(size) {
    const r = renderer.fork({ used: 0, limit: 512 * 1024, ceiling: 3 * 1024 * 1024 });
    r.atlas.configure(size);
    return r;
  }
  function draw(r, i) {
    sheet.place(i, 1280, 720);
    g.fillStyle = '#566070';
    g.fillRect(0, 0, 1280, 720);
    const before = now();
    for (const f of views) {
      f.prepared = null;
      r.stageClassic(f);
      if (!f.prepared) throw Error('Brak obrysu próbnego');
    }
    const ready = now();
    for (const f of views) {
      g.save();
      g.imageSmoothingEnabled = false;
      g.translate(f.hero.x, f.hero.y);
      r.drawClassic(g, f.p, i / 60, f, false);
      g.restore();
      f.hero.draw(g);
    }
    return { scene: ready - before, pixel: now() - ready, sky: 0 };
  }
  function dispose() {
    rt?.reset();
    ref?.reset();
    rt = ref = previous = expected = null;
    for (const f of views) f.prepared = null;
    sheet.dispose();
    canvas.remove();
    canvas.width = 0;
  }
  function next(state) {
    if (!g || !sheet.list[0]?.sprite?.close)
      return { reason: 'Brak obsługi niezależnych arkuszy ImageBitmap.' };
    if (seq < order.length) {
      const size = order[seq],
        result = results.get(size),
        t = now();
      state.label =
        'Obrysy • 200 postaci • ' + (size ? 'atlas ' + size : 'osobne płótna') + ' • ' + (seq + 1) + '/10';
      if (previous) {
        result.cost.add(t - last, previous);
        previous = null;
      }
      if (tick === end) {
        const info = rt.atlas.stats();
        result.peak = Math.max(result.peak, rt.bytes());
        result.pages = Math.max(result.pages, info.pages);
        rt.reset();
        rt = null;
        tick = 0;
        seq++;
        return;
      }
      if (!rt) {
        if (!seq) preview?.append(canvas);
        rt = make(size);
      }
      const c = draw(rt, tick);
      if (tick === 0) result.setup += c.scene;
      else if (tick < warm) result.update += c.scene;
      else {
        previous = c;
        last = t;
      }
      tick++;
      return;
    }
    state.label = 'Obrysy • porównanie pikseli po pomiarze';
    // Four different movement phases on fresh caches. One comparison per callback.
    if (!pass) ref = make(0);
    const i = Math.floor(pass / 5),
      n = pass % 5,
      j = [0, 6, 12, 17][i];
    if (n === 0) {
      draw(ref, j);
      expected = new Uint32Array(g.getImageData(0, 0, 1280, 720).data.buffer);
    } else {
      const size = sizes[n],
        r = make(size);
      try {
        draw(r, j);
        const data = new Uint32Array(g.getImageData(0, 0, 1280, 720).data.buffer);
        let diff = 0;
        for (let k = 0; k < data.length; k++) if (data[k] !== expected[k]) diff++;
        results.get(size).diff += diff;
      } finally {
        r.reset();
      }
    }
    if (++pass === 20)
      return [...results.values()].map(({ cost, setup, update, ...r }) => ({
        ...r,
        entry: setup / 2,
        change: update / (2 * (warm - 1)),
        ...cost.summary(),
      }));
  }
  return { next, dispose };
}
export function outlineReport(lines, rows) {
  if (!rows) return;
  if (rows.reason) {
    lines.push('Obrysy klasyczne • pominięto • ' + rows.reason);
    return;
  }
  lines.push(
    '',
    'Obrysy klasyczne • 200 strojów • 1280×720 • dwa przebiegi w odwrotnej kolejności • 18 klatek rozruchu i 30 pomiaru na przebieg.',
    'JS obejmuje przygotowanie obrysów, ich rysowanie i postacie. Odstępy obejmują całą grę z podglądem. Różnice RGBA z 4 klatek poza czasem. Bez bezpośredniego pomiaru GPU.',
    'Pola na stronę | strony atlasu | przygotowanie na wejściu / kolejne 17 | JS śr. / P95 | FPS | odstęp P95 / maks. | bufory | różne piksele',
  );
  for (const r of rows)
    lines.push(
      [
        r.size || 'osobne',
        r.pages,
        ms(r.entry) + ' / ' + ms(r.change),
        ms(r.ms) + ' / ' + ms(r.js95),
        number(r.fps),
        ms(r.p95) + ' / ' + ms(r.worst),
        mib(r.peak),
        r.size ? r.diff : 'wzorzec',
      ].join(' | '),
    );
}
