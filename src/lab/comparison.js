import { samples } from '../engine/timing.js';

// Each block excludes the first second, including intervals crossing its boundary.
// The order balances the average sample time in the two conditions.
const phases = [false, true, true, false];
const block = 6000,
  warmup = 1000;
export function createComparison(now, readMemory) {
  const state = { running: false, reason: '', result: null };
  let first, previous, since, index, enabled, baseline, count;
  // Only aggregated intervals leave the sampler. Never export positions.
  const moving = [samples(), samples()],
    still = [samples(), samples()];
  function cancel(reason = 'Przerwano test.') {
    if (!state.running) return;
    state.running = false;
    state.reason = reason;
    first = null;
    enabled = baseline = null;
  }
  function begin(context = {}, startedAt = now()) {
    state.context = context;
    first = null;
    since = null;
    index = count = 0;
    previous = startedAt;
    for (const s of [...moving, ...still]) s.reset();
    enabled = samples();
    baseline = samples();
    Object.assign(state, { running: true, result: null, reason: '', step: 1, on: false, progress: 0 });
  }
  function check(t = now()) {
    if (state.running && (t < previous || t - previous > 2500))
      cancel('Przerwa w rysowaniu mapy. Powtórz test.');
  }
  function next(t, e, canvas, metrics, cost, zoom) {
    check(t);
    if (!state.running) return true;
    const h = e.hero;
    const x = h?.rx ?? h?.d?.x,
      y = h?.ry ?? h?.d?.y;
    const groupsNow = metrics.paintedGroups ?? metrics.groups;
    const signatureNow = metrics.paintedSignature ?? metrics.signature;
    const applied = metrics.painted ?? metrics.drawn;
    const hdApplied = metrics.paintedHD ?? metrics.hd;
    if (!first) {
      if (!applied || (!state.context.crowd && metrics.drawn !== metrics.visible)) {
        cancel('Poczekaj na wczytanie efektów.');
        return true;
      }
      first = {
        hero: h?.d?.id,
        x,
        y,
        width: canvas?.width,
        height: canvas?.height,
        zoom,
        min: Infinity,
        max: 0,
        total: 0,
        memoryTotal: 0,
        memoryPeak: 0,
        cachedPeak: 0,
        outlines: { hits: 0, misses: 0, missing: 0 },
        draws: 0,
        generated: 0,
        bursts: [],
        groups: groupsNow,
        groupMin: Infinity,
        groupMax: 0,
        groupTotal: 0,
        hd: hdApplied,
        pixel: applied - hdApplied,
        level: metrics.level,
        signature: signatureNow,
        changed: applied !== metrics.visible,
      };
      since = previous = t;
      return false;
    }
    const a = first;
    if (h?.d?.id !== a.hero || a.zoom !== zoom || canvas?.width !== a.width || canvas?.height !== a.height) {
      cancel('Zmieniono postać lub widok mapy.');
      return true;
    }
    const moved =
      Number.isFinite(x) &&
      Number.isFinite(y) &&
      Number.isFinite(a.x) &&
      Number.isFinite(a.y) &&
      (a.x !== x || a.y !== y);
    a.x = x;
    a.y = y;
    if (state.on) {
      if (!applied || (!state.context.crowd && metrics.drawn !== metrics.visible)) {
        cancel('Zmieniła się dostępność aur. Poczekaj na wczytanie efektów.');
        return true;
      }
      if (
        applied !== metrics.visible ||
        a.groups !== groupsNow ||
        a.hd !== hdApplied ||
        a.pixel !== applied - hdApplied ||
        a.signature !== signatureNow ||
        a.level !== metrics.level
      )
        a.changed = true;
    }
    if (previous - since >= warmup && t > previous) {
      if (state.on) {
        a.min = Math.min(a.min, applied);
        a.max = Math.max(a.max, applied);
        a.total += applied;
        a.groupMin = Math.min(a.groupMin, groupsNow);
        a.groupMax = Math.max(a.groupMax, groupsNow);
        a.groupTotal += groupsNow;
        if (metrics.outlines) {
          const { hits, misses } = metrics.outlines;
          a.outlines.hits += hits;
          a.outlines.misses += misses;
          a.outlines.missing += Math.max(0, metrics.pixel - hits - misses);
        }
        a.draws += metrics.layerDraws ?? 0;
        a.generated += metrics.generated ?? 0;
        a.bursts.push(metrics.generated ?? 0);
        if (readMemory) {
          const { total, cached } = readMemory(metrics);
          a.memoryTotal += total;
          a.memoryPeak = Math.max(a.memoryPeak, total);
          a.cachedPeak = Math.max(a.cachedPeak, cached);
        }
      }
      (moved ? moving : still)[Number(state.on)].add(t - previous, state.on ? cost : null);
      (state.on ? enabled : baseline).add(t - previous, state.on ? cost : null);
      count++;
    }
    previous = t;
    if (t - since >= block) {
      if (count < 10) {
        cancel('Za mało klatek do porównania. Powtórz test.');
        return true;
      }
      since = t;
      count = 0;
      if (++index === phases.length) {
        const { min, max, groups, hd, pixel, level, changed } = a;
        const on = enabled.summary();
        a.bursts.sort((x, y) => x - y);
        state.result = {
          context: state.context,
          zoom: a.zoom,
          signature: a.signature,
          off: baseline.summary(),
          on,
          average: a.total / on.frames,
          bursts: { p95: a.bursts[Math.ceil(a.bursts.length * 0.95) - 1] ?? 0, max: a.bursts.at(-1) ?? 0 },
          outlines: a.outlines,
          layers: { draws: a.draws, generated: a.generated, reused: a.draws - a.generated },
          memory: readMemory
            ? { average: a.memoryTotal / on.frames, peak: a.memoryPeak, cachedPeak: a.cachedPeak }
            : null,
          patterns: { min: a.groupMin, max: a.groupMax, average: a.groupTotal / on.frames },
          moving: { off: moving[0].summary(), on: moving[1].summary() },
          still: { off: still[0].summary(), on: still[1].summary() },
          min,
          max,
          groups,
          hd,
          pixel,
          level,
          changed,
        };
        state.running = false;
        first = enabled = baseline = null;
        return true;
      }
      state.step = index + 1;
      state.on = phases[index];
    }
    state.progress = (index + (t - since) / block) / phases.length;
    return state.on;
  }
  function confirm(m) {
    // The last block is blank. Check the first restored scene before showing its result.
    const r = state.result;
    if (
      r &&
      (r.hd !== m.hd ||
        r.pixel !== m.pixel ||
        r.groups !== m.groups ||
        r.signature !== m.signature ||
        m.drawn !== m.visible)
    )
      r.changed = true;
  }
  return { state, begin, next, cancel, check, confirm };
}
