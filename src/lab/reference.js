import { number } from './results.js';

// Frozen compatibility module includes both original renderers, without the panel.
const url =
  'https://raw.githubusercontent.com/Doiua97/testaura/dffab2adcb971a57086da56148f573fbf518d551/dist/pixel.js';
const digest = 'a9955cef5494499b8a536af76c0a1824d2a01348fac859117fe2eff7a89eb875';
async function load(signal) {
  const res = await fetch(url, {
    signal,
    credentials: 'omit',
    referrerPolicy: 'no-referrer',
    redirect: 'error',
  });
  if (!res.ok) throw Error('fetch');
  const bytes = await res.arrayBuffer();
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
  if (Array.from(hash, (x) => x.toString(16).padStart(2, '0')).join('') !== digest) throw Error('digest');
  signal.throwIfAborted();
  const local = URL.createObjectURL(new Blob([bytes], { type: 'text/javascript' }));
  try {
    return await import(local);
  } finally {
    URL.revokeObjectURL(local);
  }
}

export function pairedTrial(doc, now, catalog, runtime) {
  const ctrl = new AbortController(),
    rows = [],
    deck = [...catalog.values()].filter(
      (p) => runtime.ready(p) && /^(p(0[1-9]|1\d|20)|c(0[7-9]|1[0-2]))$/.test(p.id),
    );
  const timer = setTimeout(() => ctrl.abort(), 8000);
  let ref,
    unavailable = false,
    trial;
  load(ctrl.signal)
    .then(
      (module) => {
        if (!ctrl.signal.aborted) ref = module;
      },
      () => {
        unavailable = true;
      },
    )
    .finally(() => clearTimeout(timer));
  const surface = () => {
    const c = doc.createElement('canvas');
    c.width = c.height = 256;
    return c.getContext('2d');
  };
  const outputs = [surface(), surface()];
  function release() {
    if (trial) for (const r of trial.engines) r.reset();
    trial = null;
  }
  function dispose() {
    clearTimeout(timer);
    ctrl.abort();
    release();
    ref = null;
    for (const g of outputs) g.canvas.width = g.canvas.height = 0;
  }
  function next(state) {
    if (unavailable || ctrl.signal.aborted || !deck.length) return { unavailable: true };
    state.label = 'Porównanie z 0.21.0 · pobieranie wzorca';
    if (!ref) return;
    try {
      const p = deck[rows.length];
      state.label = 'Porównanie z 0.21.0 · ' + p.name;
      trial ??= {
        engines: [
          p.kind === 'contour' ? ref.createMapRenderer() : ref.createRenderer(),
          runtime.renderer(p).fork(),
        ],
        samples: [[], []],
        step: -6,
      };
      const { engines, samples } = trial;
      // Both versions see the same times. Alternate order within each pair.
      for (let i = 0; i < 2; i++) {
        const n = trial.step++,
          t = ((n + 6) * 17 + 0.001) / 30;
        for (let j = 0; j < 2; j++) {
          const side = (n + j + rows.length) & 1,
            r = engines[side],
            g = outputs[side],
            f = { self: true, height: 48, scale: 1, facing: 0 };
          g.setTransform(1, 0, 0, 1, 128, 160);
          g.clearRect(-128, -160, 256, 256);
          const start = now();
          if (!r.paint(g, p, t, false, f) || !r.paint(g, p, t, true, f)) throw Error('stale');
          const elapsed = now() - start;
          if (n >= 0) samples[side].push(elapsed);
        }
      }
      if (trial.step === 72) {
        const medians = samples.map((times) => {
          const rounds = [0, 24, 48].map(
            (start) => times.slice(start, start + 24).reduce((a, b) => a + b) / 24,
          );
          return rounds.sort((a, b) => a - b)[1];
        });
        const [a, b] = outputs.map((g) => new Uint32Array(g.getImageData(0, 0, 256, 256).data.buffer));
        let different = 0;
        for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) different++;
        rows.push({ name: p.name, kind: p.kind, before: medians[0], after: medians[1], different });
        release();
        if (rows.length === deck.length) return { rows };
      }
    } catch {
      return { unavailable: true };
    }
  }
  return { next, dispose };
}

export function pairedReport(lines, result) {
  lines.push('', 'Wersje w jednej sesji • 0.21.0 i bieżąca');
  if (!result?.rows) return lines.push('Porównanie niedostępne • pominięto próbę wersji.');
  lines.push(
    'Dwie warstwy przodem bez postaci i atmosfery. Kolejność naprzemienna, mediana 3 średnich po 24 pary. RGBA ostatniej pary poza czasem.',
  );
  const fmt = (v) => number(v, 3);
  for (const [kind, label] of [
    ['pixel', 'Klasyczne'],
    ['contour', 'Konturowe'],
  ]) {
    const rows = result.rows.filter((x) => x.kind === kind);
    const mean = (key) => rows.reduce((s, x) => s + x[key], 0) / rows.length;
    if (rows.length)
      lines.push(
        label + ' • ' + rows.length + (rows.length === 1 ? ' wzór • ' : ' wzorów • ') + fmt(mean('before')) + ' → ' + fmt(mean('after')) + ' ms',
      );
  }
  lines.push('Wzór | 0.21.0 ms | bieżąca ms | Δ ms | różne piksele');
  for (const r of result.rows)
    lines.push([r.name, fmt(r.before), fmt(r.after), fmt(r.after - r.before), r.different].join(' | '));
}
