import { outlineTrial, outlineReport } from './outline-trial.js';
import { breakdown, breakdownReport } from './breakdown.js';
import { createPreparation } from '../engine/preparation.js';
import { createRig } from './rig.js';
import { createGpu } from './gpu.js';
import { samples } from '../engine/timing.js';
import { ms, mib, number } from './results.js';

const phases = [false, true, true, false],
  warm = 8,
  length = 60;
const targets = {
  1: [0.3, 0.6],
  2: [0.5, 0.8],
  5: [0.6, 1],
  10: [1, 1.5],
  20: [1.5, 2.5],
  50: [2.5, 4],
  100: [3.5, 5],
  200: [5, 7],
};
function primaryAura(catalog) {
  return catalog.get('p42') ?? [...catalog.values()].find((p) => p !== catalog.get('p01')) ?? catalog.get('p01');
}
export function scenarios(catalog, w, h) {
  const cases = [],
    hero = primaryAura(catalog),
    pixel = catalog.get('p01');
  const mix = [hero, pixel, ...[...catalog.values()].filter((p) => p !== hero && p !== pixel)];
  function add(title, count = 1, patterns = [hero], settings = {}, move = true, width = 1280, height = 720) {
    cases.push({
      title,
      count,
      width,
      height,
      settings,
      move,
      patterns,
      resolve: (a) => (patterns.length ? patterns[a.slot % patterns.length] : undefined),
    });
  }
  add('Bez przypisania', 1, []);
  add('Obrys', 1, [hero], { outlineOnly: true });
  add('Sylwetka', 1, [hero], { ground: false, atmosphere: false });
  add('Podłoże i sylwetka', 1, [hero], { atmosphere: false });
  add('Sama atmosfera', 1, [hero], { silhouette: false, ground: false });
  add('Pełna • postój', 1, [hero], {}, false);
  add('Pełna • ruch');
  for (const p of catalog.values()) if (p.kind === 'contour' && p !== hero) add(p.name, 1, [p]);
  add(pixel.name, 1, [pixel]);
  for (const p of catalog.values()) if (p.kind === 'pixel' && p.effects && p !== pixel) add(p.name, 1, [p]);
  for (const n of [2, 5, 10, 20, catalog.size, 50, 100, 200]) add('Mix ' + n, n, mix);
  add('Wspólna ×10', 10);
  add('Wspólna ×200', 200);
  for (const [count, styles] of [
    [50, 4],
    [100, 8],
    [200, 8],
    [200, 200],
  ]) {
    add('Stroje ' + styles + ' ×' + count, count, mix);
    cases.at(-1).styles = styles;
  }
  for (const styles of [8, 200]) {
    add('Różne fazy ' + styles + ' ×200', 200, mix);
    Object.assign(cases.at(-1), { styles, stagger: true });
  }
  for (const [x, y] of [
    [1920, 1080],
    [2560, 1440],
  ])
    add('Pełna • ruch', 1, [hero], {}, true, x, y);
  if (
    w >= 320 &&
    h >= 200 &&
    w <= 4096 &&
    h <= 4096 &&
    w * h <= 4194304 &&
    !cases.some((c) => c.width === w && c.height === h)
  )
    add('Widok klienta', 1, [hero], {}, true, w, h);
  for (const c of cases)
    c.rounds =
      (c.count === 200 && c.patterns.length > 1) ||
      (c.count === 20 && c.patterns.length > 1) ||
      c.width === 1920
        ? 3
        : 1;
  return cases;
}

export function createReplay(doc, now, catalog, runtime, preview) {
  const game = doc.querySelector('#GAME_CANVAS'),
    w = game?.width ?? 0,
    h = game?.height ?? 0;
  const tests = scenarios(catalog, w, h),
    all = [...catalog.values()],
    rows = [];
  const start = now(),
    result = { rows, w, h, heroName: primaryAura(catalog)?.name, dpr: doc.defaultView?.devicePixelRatio ?? 1 };
  runtime.setTrial(true);
  runtime.request(all);
  const total = tests.reduce((n, x) => n + x.rounds, 0);
  let rig,
    gpu,
    c,
    phase,
    tick,
    last,
    previous,
    on,
    off,
    stats,
    round,
    completed = 0,
    primer,
    trial,
    parts;
  function finish() {
    rows.push({ ...stats, on: on.summary(), off: off.summary() });
    rig.dispose();
    rig = null;
    primer = null;
  }
  function next(state, suite) {
    const t = now();
    if (!rig && rows.length === 0 && !all.every((p) => runtime.ready(p))) {
      if (runtime.hasErrors() || t - start > 15000) throw Error('Nie udało się przygotować wzorów.');
      return;
    }
    if (rows.length === tests.length) {
      if (!result.breakdown) {
        parts ??= breakdown(doc, runtime, now, tests);
        result.breakdown = parts.next(state);
        if (!result.breakdown) return;
        parts.dispose();
        parts = null;
        return;
      }
      if (!result.atlas) {
        const pixels = all.filter((p) => p.kind === 'pixel');
        const renderer = runtime.renderer(pixels[0]);
        if (renderer?.atlas) {
          trial ??= outlineTrial(doc, now, renderer, pixels, preview);
          result.atlas = trial.next(state);
          if (!result.atlas) return;
          trial.dispose();
          trial = null;
          return;
        }
      }
      state.label = 'GPU • składanie warstw WebGL 2';
      gpu ??= createGpu(doc, now, runtime, catalog.get('p42'));
      result.gpu = gpu.next();
      if (result.gpu) return result;
      return;
    }
    if (primer) {
      if (primer.size) {
        const before = now();
        // Warm an older animation tick, never give the prepared scene its measured frame for free.
        primer.step(8 - primer.size / 60, null, 1);
        const dt = now() - before;
        stats.prep += dt;
        stats.prepMax = Math.max(stats.prepMax, dt);
      } else {
        const cost = rig.render(0, c.move, true);
        stats.prepared = cost.scene + cost.pixel + cost.sky;
        finish();
      }
      return;
    }
    if (!rig) {
      c = tests[rows.length];
      rig = createRig(doc, runtime, now, { ...c, preview });
      stats = {
        title: c.title,
        rounds: c.rounds,
        styles: c.styles ?? 1,
        reserve: 0,
        width: c.width,
        height: c.height,
        count: c.count,
        peak: 0,
        geometry: 0,
        draws: 0,
        generated: 0,
        bursts: [],
        skies: 0,
        reads: 0,
        atlasPages: 0,
        atlasUpdates: 0,
        atlasReuse: 0,
        tints: 0,
        shared: 0,
        coldReads: 0,
        hits: 0,
        misses: 0,
        maxMisses: 0,
        evicted: 0,
        returns: 0,
        denied: 0,
        grown: 0,
        groups: 0,
        painted: 0,
        levels: [0, 0, 0],
      };
      on = samples(true);
      off = samples();
      round = 0;
      phase = 0;
      tick = -warm;
      previous = null;
    }
    // Attribute the next real callback gap to the draw that preceded it.
    if (previous) {
      if (previous.cold) stats.entryGap = t - last;
      else {
        const gap = t - last;
        (previous.enabled ? on : off).add(gap, previous.cost);
        if (previous.enabled) {
          const js = previous.cost.pixel + previous.cost.sky + previous.cost.scene;
          if (!stats.worstGap || gap > stats.worstGap.gap || js > stats.worstJS.js) {
            const event = {
              js,
              gap,
              round: round + 1,
              frame: (phase - 1) * length + tick,
              generated: rig.metrics.generated,
              misses: rig.metrics.outlines.misses,
              grown: rig.metrics.outlines.grown,
            };
            if (!stats.worstGap || gap > stats.worstGap.gap) stats.worstGap = event;
            if (!stats.worstJS || js > stats.worstJS.js) stats.worstJS = event;
          }
        }
      }
      previous = null;
    }
    if (tick === length) {
      tick = -warm;
      if (++phase === phases.length) {
        completed++;
        if (++round < c.rounds) {
          phase = 0;
          rig.dispose();
          rig = createRig(doc, runtime, now, { ...c, preview });
          return;
        }
        stats.bursts.sort((a, b) => a - b);
        stats.burst = stats.bursts[Math.ceil(0.95 * stats.bursts.length) - 1];
        delete stats.bursts;
        if (c.count >= 50 && !c.styles && c.patterns.length > 1) {
          state.label = 'Przygotowanie warstw • ' + c.title;
          rig.dispose();
          rig = createRig(doc, runtime, now, { ...c, preview });
          runtime.request(c.patterns);
          primer = createPreparation({ renderer: (p) => runtime.renderer(p), clock: now });
          for (const p of c.patterns) primer.add(p);
          stats.prep = stats.prepMax = 0;
        } else finish();
        return;
      }
    }
    const enabled = phases[phase],
      cold = phase === 1 && tick === -warm;
    state.label =
      'A/B ' +
      (rows.length + 1) +
      '/' +
      tests.length +
      ' · ' +
      c.title +
      ' · ' +
      (round + 1) +
      '/' +
      c.rounds +
      ' · ' +
      (phase + 1) +
      '/4';
    state.progress =
      (suite ? 0.62 : 0) +
      ((completed + (phase + (tick + warm) / (length + warm)) / 4) / total) * (suite ? 0.2 : 1);
    last = t;
    const cost = rig.render(
      round * 2 * (length + warm) + tick + warm + (phase >= 2 ? length + warm : 0),
      c.move,
      enabled,
    );
    if (cold && round === 0) {
      stats.coldReads = rig.metrics.outlines.reads;
      stats.entry = cost.pixel + cost.sky + cost.scene;
      previous = { cold: true };
    }
    if (tick >= 0) {
      previous = { enabled, cost: enabled ? cost : null };
      if (enabled) {
        const m = rig.metrics;
        const sky = !!c.patterns[0] && !c.settings.outlineOnly && c.settings.atmosphere !== false;
        if (
          m.skies !== Number(sky) ||
          m.painted !== (c.patterns[0] && c.settings.silhouette !== false ? c.count : 0)
        )
          throw Error('Niepełna scena ' + c.title);
        stats.levels[m.level]++;
        stats.groups = Math.max(stats.groups, m.paintedGroups);
        stats.painted = m.painted;
        stats.draws += m.layerDraws;
        stats.generated += m.generated;
        stats.skies += m.skies;
        stats.bursts.push(m.generated);
        stats.reads += m.outlines.reads;
        stats.tints += m.outlines.tints;
        stats.shared += m.outlines.shared;
        stats.hits += m.outlines.hits;
        stats.misses += m.outlines.misses;
        stats.maxMisses = Math.max(stats.maxMisses, m.outlines.misses);
        stats.evicted += m.outlines.evicted;
        stats.returns += m.outlines.returns;
        stats.denied += m.outlines.denied;
        stats.grown += m.outlines.grown;
        if (tick % 10 === 0 || tick === length - 1) {
          const pack = runtime.renderer(catalog.get('p01'))?.atlas?.stats();
          if (pack) {
            stats.atlasPages = Math.max(stats.atlasPages, pack.pages);
            if (tick === length - 1 && phase === 2) {
              stats.atlasUpdates += pack.updates;
              stats.atlasReuse += pack.reuses;
            }
          }
          const s = runtime.stats();
          stats.peak = Math.max(stats.peak, s.pixelBytes);
          stats.reserve = Math.max(stats.reserve, s.walkReserve ?? 0);
          stats.geometry = Math.max(stats.geometry, s.geometryBytes);
        }
      }
    }
    tick++;
  }
  return {
    next,
    dispose() {
      rig?.dispose();
      parts?.dispose();
      trial?.dispose();
      gpu?.dispose();
    },
  };
}
export function replayReport(lines, { rows, w, h, dpr, heroName, gpu, atlas, breakdown: parts }) {
  lines.push(
    '',
    'Symulacja A/B • ' + rows.length + ' scen • Canvas klienta ' + w + '×' + h + ' • DPR ' + dpr,
    'A/B/B/A • 8 klatek rozgrzewki + 60 próbek na etap. Ten sam ruch i postacie 32×48. Mix 20, mieszane grupy 200 i 1080p po 3 serie. Różne fazy przesuwają krok i zwrot w czasie. Stroje korzystają z niezależnych arkuszy. Animacja 60 Hz.' + (heroName ? ' Pełna aura • ' + heroName + '.' : ''),
    'Odstępy wywołań klienta z podglądem symulacji obejmują całą grę. JS obejmuje obsługę sceny i warstw. Bez kosztu sortowania, postaci i transferu GPU.',
    'Cel JS • pierwszy próg / dopuszczalny w ms. Ostrzeżenie przy spadku >1 FPS lub wzroście P95 >0,5 ms. Powtórz próbę przed oceną.',
  );
  for (const r of rows) {
    const { on: a, off: b } = r,
      df = a.fps - b.fps,
      dp = a.p95 - b.p95,
      target = targets[r.painted];
    const flags = [];
    if (target && a.ms > target[1]) flags.push('JS ponad budżetem');
    if (df < -1 || dp > 0.5) flags.push(df < -3 || dp > 2 ? 'duża zmiana płynności' : 'sprawdź płynność');
    if (a.frames !== 120 * r.rounds || b.frames !== 120 * r.rounds) flags.push('niepełna próbka czasu');
    const timing = (s) =>
      [
        s.frames,
        number(s.fps),
        number(s.low),
        ...[s.p95, s.p99, s.worst, s.deviation].map((x) => number(x, 2)),
        s.slow,
        s.stalls,
      ].join('/');
    lines.push(
      '',
      r.title +
        ' • ' +
        r.width +
        '×' +
        r.height +
        ' • aury ' +
        r.painted +
        ' • grupy ' +
        r.groups +
        ' • arkusze ' +
        r.styles +
        ' • serie ' +
        r.rounds +
        (flags.length ? ' • ' + flags.join(', ') : ''),
      'Bez → z (kl./FPS/1% low/P95/P99/max/odch. ms/≥33,33/≥50) ' + timing(b) + ' → ' + timing(a),
      'Δ FPS ' +
        number(df) +
        ' • Δ P95 ' +
        ms(dp) +
        ' • Δ P99 ' +
        ms(a.p99 - b.p99) +
        ' • wejście JS / odstęp ' +
        ms(r.entry) +
        ' / ' +
        ms(r.entryGap),
      'JS śr./P95/P99/max ' +
        [a.ms, a.js95, a.js99, a.jsMax].map(ms).join('/') +
        (target ? ' • cel ' + target.map(ms).join('/') : '') +
        ' • scena/piksele/atmosfera ' +
        [a.sceneMs, a.pixelMs, a.skyMs].map(ms).join('/'),
      'Nowe/rysowane ' +
        r.generated +
        '/' +
        r.draws +
        (r.draws ? ' • ponowne ' + number(100 * (1 - r.generated / r.draws)) + '%' : '') +
        ' • P95 nowych ' +
        r.burst +
        ' • obrysy nowe/trafienia ' +
        r.misses +
        '/' +
        r.hits +
        ' • tła ' +
        r.skies +
        ' • tempo pełne/zrówn./oszcz. ' +
        r.levels.join('/') +
        ' • szczyt buforów ' +
        mib(r.peak) +
        ' • geometria ' +
        mib(r.geometry) +
        ' • rezerwa kroków ' +
        number(r.reserve / 1024, 1) +
        ' KiB',
    );
    if (r.hits + r.misses)
      lines.push(
        'Obrysy • trafienia ' +
          number((100 * r.hits) / (r.hits + r.misses), 2) +
          '% • maks. nowych na klatkę ' +
          r.maxMisses +
          ' • zastąpienia ' +
          r.evicted +
          ' • powroty po wyparciu ' +
          r.returns +
          ' • brak miejsca ' +
          r.denied +
          ' • rozszerzenia ' +
          r.grown,
      );
    if (r.atlasUpdates)
      lines.push(
        'Atlas klasyczny • maks. stron ' +
          r.atlasPages +
          ' • zapisy z rozgrzewką ' +
          r.atlasUpdates +
          ' • z gotowej maski ' +
          r.atlasReuse,
      );
    if (r.tints || r.reads || r.coldReads)
      lines.push(
        'Kontury • odczyty przy pierwszym wejściu ' +
          r.coldReads +
          ' • w pomiarze ' +
          r.reads +
          ' • współdzielone kształty przy generowaniu ' +
          r.shared +
          ' • kolorowania ' +
          r.tints,
      );
    if (r.worstJS && (r.count >= 50 || a.slow)) {
      const describe = (e) =>
        'seria ' +
        e.round +
        ' kl. ' +
        e.frame +
        ' • JS ' +
        ms(e.js) +
        ' • kolejny odstęp ' +
        ms(e.gap) +
        ' • warstwy/obrysy/rozszerzenia ' +
        [e.generated, e.misses, e.grown].join('/');
      lines.push('Najdroższa klatka JS • ' + describe(r.worstJS));
      if (r.worstGap !== r.worstJS) lines.push('Najdłuższy odstęp • ' + describe(r.worstGap));
    }
    if (r.prepared != null)
      lines.push(
        'Wejście po przygotowaniu ' +
          ms(r.prepared) +
          ' • praca przed wejściem razem / maks. na etap ' +
          ms(r.prep) +
          ' / ' +
          ms(r.prepMax),
      );
  }
  if (parts) breakdownReport(lines, parts);
  outlineReport(lines, atlas);
  lines.push(
    '',
    'GPU • WebGL 2 • próba kontrolna składania gotowych tekstur, poza Canvas 2D gry. Możliwy renderer programowy. Bez generowania i przesyłania tekstur.',
  );
  if (gpu.reason) lines.push('Brak pomiaru GPU • ' + gpu.reason);
  else
    for (const row of gpu.rows)
      lines.push(
        row.label +
          ' • ' +
          row.count +
          ' próbek • mediana / P95 ' +
          number(row.median, 3) +
          ' / ' +
          number(row.p95, 3) +
          ' ms',
      );
}
