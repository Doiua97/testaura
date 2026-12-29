import { createMapAdapter } from '../integration/map.js';
import { encounters, walkingSheet } from './encounters.js';
import { regression } from './operations.js';
import { number, mib } from './results.js';

// Freeze the workload across catalogue additions. Bump the protocol if the work changes.
const protocol = 6,
  warm = 24,
  frames = 48,
  runs = 3;
const pixelIds = ['p01'];
const family = ['Wspólna aura', 'Obrysy bez obrotów', 'Obroty', 'Obroty i obrysy', 'Różny wzrost'];
export function scenarios(catalog) {
  const pixel = pixelIds.map((id) => catalog.get(id));
  const sets = [[pixel[0]], pixel, pixel, pixel, pixel];
  return [50, 100, 200].flatMap((count) =>
    sets.map((patterns, mode) => ({
      key: count + '-' + mode,
      count,
      patterns,
      mode,
      turn: mode === 2 || mode === 3,
      label: count + ' · ' + family[mode],
    })),
  );
}
export function mapScenarios(catalog) {
  const themes = ['p42', 'p43', 'p44', 'p45', 'p46', 'p47'].map((id) => catalog.get(id));
  if (!themes.every(Boolean)) return [];
  return [50, 100, 200].map((count, j) => ({
    key: count + '-5',
    mode: 5,
    count,
    turn: true,
    patterns: themes.slice(j * 2).concat(themes.slice(0, j * 2)),
    label: count + ' · 6 żywych aur i mapa',
  }));
}
export function layersFor(test, canvas, runtime, sheet) {
  let time = 0;
  const { count, patterns, mode, encounter = false } = test;
  const distinct = new Set(patterns).size;
  const walking = encounter || mode === 1 || mode === 3 || mode === 5;
  const pixelWearers = walking ? count : 0;
  // Check counters after the timed section and format only the failed measurement.
  function check(name, actual, expected) {
    if (actual === expected) return;
    const label = test.label ?? test.key ?? count;
    throw Error('Niepełna scena tłumu • ' + label + ' • ' + name + ' ' + actual + '/' + expected);
  }
  let probes = 0,
    pose = 0;
  function drawIcon(g) {
    probes++;
    g.drawImage(sheet, 32 * pose, 0, 32, 48, 0, 0, 32, 48);
  }
  const columns = Math.ceil(Math.sqrt(count * 1.25)),
    rows = Math.ceil(count / columns);
  const mid = Math.floor(rows / 2) * columns + Math.floor(columns / 2);
  const people = Array.from({ length: count }, (_, i) => {
    const slot = i === 0 ? mid : i === mid ? 0 : i;
    const x = encounter ? 508 + 64 * i : 88 + ((slot % columns) * 904) / (columns - 1),
      y = encounter ? 425 : 144 + (Math.floor(slot / columns) * 630) / (rows - 1);
    return {
      d: { id: i + 1, nick: encounter ? 'Gracz ' + (i + 1) : '' },
      ...(walking ? { drawIcon } : {}),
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
        if (b) queue.push(a, b);
        else queue.push(a);
      },
    },
  };
  const scene = createMapAdapter({
    diagnosticsEnabled: () => true,
    runtime,
    now: () => time,
    getCanvas: () => canvas,
    // Preserve protocol 3 for the classic animation benchmark. The A/B replay includes all scenery.
    settings: { directional: !!test.turn, scale: 100, ground: mode === 5, atmosphere: mode === 5 },
    resolve: (actor) => actor.pattern,
    onError: () => {
      fault = true;
    },
  });
  return {
    move(tick) {
      time = (600 + tick) / 0.06 + 0.001;
      queue.length = 0;
      if (walking) {
        probes = 0;
        pose = Math.floor(Math.max(tick, 0) / 6) % 3;
        if (count === 2) people[1].imgLoaded = tick >= 0;
      }
      for (let i = 0; i < people.length; i++) {
        const actor = people[i];
        if (test.turn) actor.dir = 'SENW'[(Math.floor(tick / 12) + i) % 4];
        actor.rx = (actor.x + (((tick + 7 * i) % 32) - 16) * 0.75) / 32;
        actor.ry = (actor.y + (((tick + 5 * i) % 24) - 12) * 0.5) / 32;
      }
    },
    draw(g) {
      scene.draw(source);
      for (const layer of queue) layer.draw(g);
    },
    outlines: scene.metrics.outlines,
    pixelWearers,
    verify() {
      const m = scene.metrics;
      const skies = Number(mode === 5);
      const layers = (2 + skies) * count;
      check('błąd rysowania', Number(fault), 0);
      check('własna postać', m.own, 1);
      check('postacie', m.painted, count);
      check('wzory', m.paintedGroups, distinct);
      check('warstwy', m.layerDraws, layers);
      check('pominięte', m.skipped, 0);
      check('odczyty stroju', probes, pixelWearers);
      check('kolejka', queue.length, layers + skies);
      check('atmosfery', m.skies, skies);
      if (skies) check('atmosfera właściciela', m.skyId, people[0].pattern.id);
      if (walking) check('obrysy', m.outlines.hits + m.outlines.misses, count);
      check('tempo', m.level, encounter || test.compass ? 0 : 1);
      return m.generated;
    },
  };
}
const median = (values) => [...values].sort((a, b) => a - b)[1];
const mean = (values) => values.reduce((a, b) => a + b, 0) / values.length;
const p95 = (values) => [...values].sort((a, b) => a - b)[Math.ceil(values.length * 0.95) - 1];
function result(test, passes, generated, peak, geo) {
  const means = passes.map(mean),
    times = passes.flat();
  return {
    key: test.key,
    label: test.label,
    groups: new Set(test.patterns).size,
    count: test.count,
    ms: median(means),
    low: Math.min(...means),
    high: Math.max(...means),
    p95: median(passes.map(p95)),
    p99: times.slice().sort((a, b) => a - b)[Math.ceil(times.length * 0.99) - 1],
    max: Math.max(...times),
    over: times.filter((t) => t > 1000 / 60).length,
    draws: (test.mode === 5 ? 3 : 2) * test.count * times.length,
    generated: generated.reduce((a, b) => a + b, 0),
    burst: p95(generated),
    peak,
    geo,
  };
}
export function createCrowd(doc, now, catalog, runtime) {
  const cases = scenarios(catalog).concat(mapScenarios(catalog));
  const crowdCount = cases.length;
  const walk = encounters(catalog);
  cases.push(...walk);
  let sheet, hits, misses, entry;
  const all = cases
    .find((s) => s.mode === 3)
    .patterns.concat(cases.find((s) => s.mode === 5)?.patterns ?? []);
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
    passes,
    generated;
  const rows = [];
  const started = now();
  try {
    runtime.setTrial(true);
    runtime.request(all);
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
      if (test.encounter || test.mode === 1 || test.mode === 3 || test.mode === 5) sheet ??= walkingSheet(doc);
      if (!tick) {
        if (!step) {
          passes = [[], [], []];
          generated = [];
          entry = [];
          hits = misses = 0;
          peak = geo = 0;
        }
        runtime.setTrial(true);
        scene = layersFor(test, canvas, runtime, sheet);
        // Warm only the hero before measuring the arrival of another wearer.
        if (test.encounter && test.count === 2) {
          scene.move(-1);
          scene.draw(g);
        }
      }
      state.label =
        (test.encounter
          ? 'Spotkania ' + (rows.length + 1 - crowdCount) + '/4'
          : 'Tłum ' + (rows.length + 1) + '/' + crowdCount) +
        ' · ' +
        test.label +
        ' · ' +
        (run + 1) +
        '/3';
      scene.move(tick);
      g.clearRect(0, 0, canvas.width, canvas.height);
      const start = now();
      scene.draw(g);
      const dt = now() - start;
      if (!tick && test.encounter) entry.push(dt);
      const count = scene.verify();
      if (test.encounter) {
        const o = scene.outlines;

        if (tick >= warm) {
          hits += o.hits;
          misses += o.misses;
        }
      }
      if (tick >= warm) {
        passes[run].push(dt);
        generated.push(count);
        const s = runtime.stats();
        peak = Math.max(peak, s.pixelBytes);
        geo = Math.max(geo, s.geometryBytes);
      }
      step++;
      const part = (rows.length + step / length) / cases.length;
      state.progress = suite ? 0.38 + part * 0.24 : part;
      if (step === length) {
        const row = result(test, passes, generated, peak, geo);
        if (test.encounter) {
          row.encounter = true;
          row.entry = median(entry);
          row.hits = hits;
          row.misses = misses;
          row.bitmap = !!sheet.close;
          if (!row.bitmap) row.key += '.canvas';
        }
        rows.push(row);
        step = 0;
        if (rows.length === cases.length) return rows;
      }
    },
    dispose() {
      if (sheet?.close) sheet.close();
      else if (sheet) sheet.width = 0;
      sheet = null;
      canvas.width = canvas.height = 0;
      scene = null;
      runtime.setTrial(false);
    },
  };
}
export function crowdReference(rows, version) {
  const main = rows.filter((r) => !r.encounter),
    walk = rows.filter((r) => r.encounter);
  if (
    (main.length !== family.length * 3 && main.length !== (family.length + 1) * 3) ||
    (walk.length !== 0 && walk.length !== 4) ||
    rows.some((r) => !(r.ms > 0) || ![r.ms, r.low, r.high, r.p95, r.peak, r.generated].every(Number.isFinite))
  )
    return;
  return {
    protocol,
    version,
    rows: main.map((r) => [r.key, r.ms, r.low, r.high, r.p95, r.peak, r.generated]),
    encounters: walk.map((r) => [r.key, r.ms, r.low, r.high, r.p95, r.peak, r.generated]),
  };
}
export function crowdDelta(row, previous) {
  if (previous?.protocol !== protocol || !Array.isArray(previous.rows)) return;
  const list = row.encounter ? previous.encounters : previous.rows;
  if (!Array.isArray(list)) return;
  const ref = list.find((r) => Array.isArray(r) && r[0] === row.key);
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
  const walk = rows.filter((r) => r.encounter);
  const main = rows.filter((r) => !r.encounter);
  const compared = rows.some((r) => crowdDelta(r, previous));
  lines.push(
    '',
    'Tłum syntetyczny • ' +
      main.length +
      '/' +
      (main.some((r) => r.key.endsWith('-5')) ? 18 : 15) +
      ' • protokół ' +
      protocol +
      ' • ' +
      runs +
      ' × (' +
      warm +
      ' rozgrzewki + ' +
      frames +
      ' klatek)',
    '1080 × 850 • zegar 60 Hz • 100% skali bazowej • tempo zrównoważone • obrysy na klatkach 32 × 48 w próbie z obrotami i obrysami',
    '6 żywych aur i mapa obejmuje podłoże, ruch postaci i jedną atmosferę. Licznik warstw dotyczy postaci.',
    'Czas JS sceny i warstw w ms. Mediany średnich i P95, maksimum ze 144 klatek. Płótno testowe wyłączone z pamięci.',
    'Postacie i tryb | wzory | średnia (zakres) / P95 / P99 / maks. | >16,67 ms | nowe / rysowane / P95 nowych | szczyt MiB / geometria KiB',
  );
  for (const r of main)
    lines.push(
      [
        r.label,
        r.groups,
        f(r.ms) + ' (' + f(r.low) + '–' + f(r.high) + ') / ' + f(r.p95) + ' / ' + f(r.p99) + ' / ' + f(r.max),
        r.over,
        r.generated + ' / ' + r.draws + ' / ' + r.burst,
        number(r.peak / 1048576, 3) + ' / ' + number(r.geo / 1024),
      ].join(' | '),
    );
  if (walk.length) {
    lines.push(
      '',
      'Ruch i spotkania • ' +
        walk.length +
        '/4 • obrysy pikselowe • pełne tempo • ' +
        (walk[0].bitmap ? 'ImageBitmap' : 'Canvas'),
      'Wejście to mediana pierwszej klatki z 3 prób po załadowaniu modułu. Przy dwóch graczach własna aura jest już widoczna.',
      'Scena | wejście ms | średnia / P95 / P99 / maks. w ruchu ms | >16,67 ms w ruchu | szczyt MiB | obrysy po rozgrzewce nowe / ponowne',
    );
    for (const r of walk)
      lines.push(
        [
          r.label,
          number(r.entry, 3),
          [r.ms, r.p95, r.p99, r.max].map((v) => number(v, 3)).join(' / '),
          r.over,
          number(r.peak / 1048576, 3),
          r.misses + ' / ' + r.hits,
        ].join(' | '),
      );
  }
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
