import { createMapAdapter } from '../integration/map.js';
import { regression } from './operations.js';
import { number, mib } from './results.js';

// Freeze the workload across catalogue additions. Bump the protocol if the work changes.
const protocol = 1,
  warm = 24,
  frames = 48,
  runs = 3;
const hdIds =
  'whisper elements wraith guardian dunes nocturne abyss astral blood dragon ice time phoenix storm reaper grove rider'.split(
    ' ',
  );
const pixelIds = Array.from({ length: 20 }, (_, i) => 'p' + String(i + 1).padStart(2, '0'));
const family = ['Wspólna HD', 'HD', 'Pikselowe', 'Mieszane', 'Różny wzrost'];
export function scenarios(catalog) {
  const hd = hdIds.map((id) => catalog.get(id)),
    pixel = pixelIds.map((id) => catalog.get(id));
  const mix = pixel.flatMap((p, i) => (i < hd.length ? [hd[i], p] : [p]));
  const sets = [[catalog.get('nocturne')], hd, pixel, mix, mix];
  return [50, 100, 200].flatMap((count) =>
    sets.map((patterns, mode) => ({
      key: count + '-' + mode,
      count,
      patterns,
      mode,
      label: count + ' · ' + family[mode],
    })),
  );
}
function layersFor(test, canvas, runtime) {
  let time = 0;
  const { count, patterns, mode } = test;
  const columns = Math.ceil(Math.sqrt(count * 1.25)),
    rows = Math.ceil(count / columns);
  const mid = Math.floor(rows / 2) * columns + Math.floor(columns / 2);
  const people = Array.from({ length: count }, (_, i) => {
    const slot = i === 0 ? mid : i === mid ? 0 : i;
    const x = 88 + ((slot % columns) * 904) / (columns - 1),
      y = 144 + (Math.floor(slot / columns) * 630) / (rows - 1);
    return {
      d: { id: i + 1 },
      pattern: patterns[(i * 13) % patterns.length],
      imgLoaded: true,
      fw: 32,
      fh: mode === 4 && i ? [40, 48, 56][i % 3] : 48,
      rx: 0,
      ry: 0,
      x,
      y,
      getCharacterLeft() {
        return this.rx * 32 - 16;
      },
      getCharacterTop() {
        return this.ry * 32 - this.fh + 2;
      },
      getOrder() {
        return this.ry;
      },
    };
  });
  const queue = [];
  let fault = false;
  const source = {
    map: { getDrawable: () => true },
    hero: people[0],
    others: { getById: (id) => people[id - 1] },
    renderer: {
      getList: () => people,
      add: (a, b) => {
        queue.push(a, b);
      },
    },
  };
  const scene = createMapAdapter({
    diagnosticsEnabled: () => true,
    runtime,
    now: () => time,
    getCanvas: () => canvas,
    settings: { scale: 100, nick: false, mapNick: false },
    resolve: (actor) => actor.pattern,
    onError: () => {
      fault = true;
    },
  });
  return {
    move(tick) {
      time = (600 + tick) / 0.06 + 0.001;
      queue.length = 0;
      for (let i = 0; i < people.length; i++) {
        const actor = people[i];
        actor.rx = (actor.x + (((tick + 7 * i) % 32) - 16) * 0.75) / 32;
        actor.ry = (actor.y + (((tick + 5 * i) % 24) - 12) * 0.5) / 32;
      }
    },
    draw(g) {
      scene.draw(source);
      for (const layer of queue) layer.draw(g);
    },
    verify() {
      const m = scene.metrics;
      if (
        fault ||
        m.own !== 1 ||
        m.painted !== count ||
        m.paintedGroups !== patterns.length ||
        m.layerDraws !== 2 * count ||
        m.skipped ||
        m.level !== 1
      )
        throw Error('Niepełna scena tłumu');
      return m.generated;
    },
  };
}
const median = (values) => [...values].sort((a, b) => a - b)[1];
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const p95 = (values) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
function result(test, passes, generated, peak, geo, lights) {
  const means = passes.map(mean),
    times = passes.flat();
  return {
    key: test.key,
    label: test.label,
    groups: test.patterns.length,
    count: test.count,
    ms: median(means),
    low: Math.min(...means),
    high: Math.max(...means),
    p95: median(passes.map(p95)),
    max: Math.max(...times),
    over: times.filter((t) => t > 1000 / 60).length,
    draws: 2 * test.count * times.length,
    generated: generated.reduce((a, b) => a + b, 0),
    burst: p95(generated),
    peak,
    geo,
    lights,
  };
}
export function createCrowd(doc, now, catalog, runtime) {
  const cases = scenarios(catalog);
  const all = cases.find((s) => s.mode === 3).patterns;
  if (all.some((p) => !p)) throw Error('Brak wzoru w scenariuszu');
  const canvas = doc.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 850;
  const g = canvas.getContext('2d');
  if (!g) {
    canvas.width = 0;
    throw Error('Brak powierzchni testowej');
  }
  let loaded = false,
    scene,
    step = 0,
    peak = 0,
    geo = 0,
    lights = 0,
    passes,
    generated;
  const rows = [];
  const started = now();
  try {
    runtime.setTrial(true);
    runtime.request(all, false);
  } catch (error) {
    canvas.width = 0;
    throw error;
  }
  const length = runs * (warm + frames);
  return {
    next(state, suite) {
      if (!loaded) {
        if (runtime.hasErrors() || now() - started > 30000)
          throw Error('Nie udało się wczytać zestawu tłumu');
        state.label = 'Tłum · ładowanie wzorów';
        if (!all.every(runtime.ready) || runtime.loading()) return;
        loaded = true;
      }
      const test = cases[rows.length],
        tick = step % (warm + frames),
        run = Math.floor(step / (warm + frames));
      if (!tick) {
        if (!step) {
          passes = [[], [], []];
          generated = [];
          peak = geo = lights = 0;
        }
        // Keep loaded textures, rebuild all layers and the cadence for each identical pass.
        runtime.setTrial(true);
        scene = layersFor(test, canvas, runtime);
      }
      state.label =
        'Tłum ' + (rows.length + 1) + '/' + cases.length + ' · ' + test.label + ' · ' + (run + 1) + '/3';
      scene.move(tick);
      g.clearRect(0, 0, canvas.width, canvas.height);
      const start = now();
      scene.draw(g);
      const dt = now() - start;
      const count = scene.verify();
      if (tick >= warm) {
        passes[run].push(dt);
        generated.push(count);
        const s = runtime.stats();
        peak = Math.max(peak, s.activeDecoded + s.hdBytes + s.pixelBytes);
        geo = Math.max(geo, s.geometryBytes);
        lights = Math.max(lights, s.lightBytes);
      }
      step++;
      const part = (rows.length + step / length) / cases.length;
      state.progress = suite ? 0.38 + part * 0.24 : part;
      if (step === length) {
        rows.push(result(test, passes, generated, peak, geo, lights));
        step = 0;
        if (rows.length === cases.length) return rows;
      }
    },
    dispose() {
      canvas.width = canvas.height = 0;
      scene = null;
      runtime.setTrial(false);
    },
  };
}
export function crowdReference(rows, version) {
  if (
    rows.length !== family.length * 3 ||
    rows.some((r) => !(r.ms > 0) || ![r.ms, r.low, r.high, r.p95, r.peak, r.generated].every(Number.isFinite))
  )
    return;
  return {
    protocol,
    version,
    rows: rows.map((r) => [r.key, r.ms, r.low, r.high, r.p95, r.peak, r.generated]),
  };
}
export function crowdDelta(row, previous) {
  if (previous?.protocol !== protocol || !Array.isArray(previous.rows)) return;
  const ref = previous.rows.find((r) => Array.isArray(r) && r[0] === row.key);
  if (ref?.length !== 7 || !ref.slice(1).every(Number.isFinite) || ref[1] <= 0 || row.ms <= 0) return;
  return {
    ms: row.ms - ref[1],
    p95: row.p95 - ref[4],
    memory: row.peak - ref[5],
    work: row.generated - ref[6],
    slower: regression(row.ms, row.low, ref[1], ref[3], 0.15),
  };
}
export function crowdReport(lines, rows, previous) {
  const f = (t) => number(t, 2);
  const compared = rows.some((r) => crowdDelta(r, previous));
  lines.push(
    '',
    'Tłum syntetyczny • ' +
      rows.length +
      '/15 • protokół ' +
      protocol +
      ' • ' +
      runs +
      ' × (' +
      warm +
      ' rozgrzewki + ' +
      frames +
      ' klatek)',
    '1080 × 850 • zegar 60 Hz • HD 70% • pikselowe 100% • tempo zrównoważone • same aury, bez postaci, obrysów i ramek',
    'Czas JS sceny i warstw w ms. Mediany średnich i P95, maksimum ze 144 klatek. Poświaty zawarte w buforach. Płótno testowe wyłączone z pamięci.',
    'Postacie i tryb | wzory | średnia (zakres) / P95 / maks. | >16,67 ms | nowe / rysowane / P95 nowych | szczyt MiB / geometria KiB / poświaty KiB',
  );
  for (const r of rows)
    lines.push(
      [
        r.label,
        r.groups,
        f(r.ms) + ' (' + f(r.low) + '–' + f(r.high) + ') / ' + f(r.p95) + ' / ' + f(r.max),
        r.over,
        r.generated + ' / ' + r.draws + ' / ' + r.burst,
        number(r.peak / 1048576, 3) + ' / ' + number(r.geo / 1024) + ' / ' + number(r.lights / 1024),
      ].join(' | '),
    );
  if (!compared) {
    lines.push('Brak wcześniejszej porównywalnej serii tłumu.');
    return;
  }
  lines.push(
    'Tłum względem ' +
      previous.version +
      ' • sygnał spowolnienia przy wzroście o min. 10% i 0,15 ms z rozłącznymi zakresami.',
    'Scena | Δ średnia ms | Δ P95 ms | Δ pamięć | Δ nowe warstwy',
  );
  for (const r of rows) {
    const d = crowdDelta(r, previous);
    if (d)
      lines.push(
        [r.label, f(d.ms), f(d.p95), mib(d.memory), d.work].join(' | ') +
          (d.slower ? ' • sprawdź spowolnienie' : '') +
          (d.work ? ' • zmieniony nakład pracy' : ''),
      );
  }
}
