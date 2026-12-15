import { samples } from '../engine/timing.js';

// Each block excludes the first second, including intervals crossing its boundary.
// The order balances the average sample time in the two conditions.
const phases = [false, true, true, false];
const block = 6000,
  warmup = 1000;
export function createComparison(now) {
  const state = { running: false, reason: '', result: null };
  let first, previous, since, index, enabled, baseline, count;
  function cancel(reason = 'Przerwano test.') {
    if (!state.running) return;
    state.running = false;
    state.reason = reason;
    first = null;
    enabled = baseline = null;
  }
  function begin(context = {}) {
    state.context = context;
    first = null;
    since = null;
    index = count = 0;
    previous = now();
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
    if (!first) {
      if (!metrics.drawn || metrics.drawn !== metrics.visible) {
        cancel('Poczekaj na wczytanie efektów.');
        return true;
      }
      first = {
        hero: h?.d?.id,
        x: h?.rx,
        y: h?.ry,
        width: canvas?.width,
        height: canvas?.height,
        zoom,
        min: metrics.drawn,
        max: metrics.drawn,
        groups: metrics.groups,
        hd: metrics.hd,
        pixel: metrics.pixel,
        level: metrics.level,
        signature: metrics.signature,
        changed: false,
      };
      since = previous = t;
      return false;
    }
    const a = first;
    if (
      h?.d?.id !== a.hero ||
      h?.rx !== a.x ||
      h?.ry !== a.y ||
      a.zoom !== zoom ||
      canvas?.width !== a.width ||
      canvas?.height !== a.height
    ) {
      cancel('Zmieniła się pozycja lub widok mapy. Powtórz test na postoju.');
      return true;
    }
    if (state.on) {
      if (!metrics.drawn || metrics.drawn !== metrics.visible) {
        cancel('Zmieniła się dostępność aur. Poczekaj na wczytanie efektów.');
        return true;
      }
      a.min = Math.min(a.min, metrics.drawn);
      a.max = Math.max(a.max, metrics.drawn);
      if (
        a.groups !== metrics.groups ||
        a.hd !== metrics.hd ||
        a.pixel !== metrics.pixel ||
        a.signature !== metrics.signature ||
        a.level !== metrics.level
      )
        a.changed = true;
    }
    if (previous - since >= warmup && t > previous) {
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
        state.result = {
          context: state.context,
          zoom: a.zoom,
          signature: a.signature,
          off: baseline.summary(),
          on: enabled.summary(),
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
