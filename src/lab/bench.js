import { createProbe, summarize } from './probe.js';

const frames = 120,
  warm = 10,
  cycle = 30000,
  load = 20000,
  cycles = 3,
  rotation = 3000;
const newRound = () => ({ peak: 0, players: 0, patterns: 0, samples: 0, errors: 0, swaps: 0 });
export function createBench({ doc, now, catalog, settings, runtime, reset, restore }) {
  const all = [...catalog.values()];
  const hd = all.filter((p) => p.kind === 'hd'),
    pixel = all.filter((p) => p.kind === 'pixel');
  const deck = [];
  for (let i = 0; i < Math.max(hd.length, pixel.length); i++) {
    if (hd[i]) deck.push(hd[i]);
    if (pixel[i]) deck.push(pixel[i]);
  }
  const state = { running: false, progress: 0, count: all.length, reason: '', reports: {} };
  let last,
    started,
    rows,
    probe,
    waiting,
    samples,
    index,
    round,
    offset,
    assignments,
    serial,
    anchor,
    previousMap;
  const memory = {
    scale: 100,
    nick: true,
    mapNick: true,
    crowd: true,
    resolve(actor, self) {
      if (!memory.crowd) return self ? anchor : undefined;
      if (self) return deck[offset];
      if (!assignments.has(actor)) assignments.set(actor, ++serial);
      return deck[(assignments.get(actor) + offset) % deck.length];
    },
  };
  function begin(kind) {
    if (state.running) return;
    if (kind === 'profile') probe = createProbe(doc, now);
    reset();
    rows = [];
    started = last = now();
    Object.assign(state, { running: true, kind, reason: '', label: 'Przygotowanie…', progress: 0 });
    if (kind === 'profile') {
      waiting = null;
    } else {
      anchor = catalog.get(settings.id) ?? all[0];
      assignments = new WeakMap();
      serial = 0;
      offset = 0;
      previousMap = null;
      round = newRound();
      memory.crowd = true;
    }
  }
  function cancel(reason = 'Test przerwany.') {
    if (!state.running) return;
    state.running = false;
    state.reason = reason;
    probe?.dispose();
    rows = probe = assignments = samples = previousMap = null;
    restore();
  }
  function complete() {
    state.reports[state.kind] = rows;
    state.progress = 1;
    cancel('');
  }
  function nextProfile(t) {
    const p = all[rows.length];
    if (waiting === null) {
      runtime.reset();
      runtime.request([p], false);
      waiting = t;
      samples = [];
      index = -warm;
    }
    const label = rows.length + 1 + ' / ' + all.length + ' · ' + p.name;
    if (!runtime.ready(p)) {
      state.label = label + ' · ładowanie';
      if (!runtime.failed(p.id) && t - waiting < 10000) return;
      rows.push({ name: p.name, kind: p.kind, error: runtime.failed(p.id) ? 'Błąd zasobu' : 'Limit czasu' });
    } else {
      state.label = label;
      try {
        const result = probe.sample(runtime.renderer(p), p, index < 0 ? frames + index + warm : index);
        if (index >= 0) samples.push(result);
        index++;
        state.progress = (rows.length + samples.length / frames) / all.length;
        if (index < frames) return;
        const s = runtime.stats();
        rows.push(summarize(p, samples, s.activeDecoded + s.hdBytes + s.pixelBytes));
      } catch (error) {
        console.warn('[Aura Lab]', p.id, error);
        rows.push({ name: p.name, kind: p.kind, error: 'Błąd rysowania' });
      }
    }
    waiting = null;
    if (rows.length === all.length) complete();
  }
  function nextMemory(t, e, m) {
    const elapsed = t - started;
    const time = elapsed - rows.length * cycle;
    const map = e.map?.d?.id ?? e.map;
    if (previousMap !== null && map !== previousMap) {
      round.swaps++;
      assignments = new WeakMap();
      serial = 0;
    }
    previousMap = map;
    if (time >= cycle || t - (round.sampled ?? -Infinity) >= 200) {
      const s = runtime.stats();
      const bytes = s.decoded + s.hdBytes + s.pixelBytes + m.labelBytes;
      round.sampled = t;
      round.samples++;
      round.peak = Math.max(round.peak, bytes);
      round.players = Math.max(round.players, m.painted);
      round.patterns = Math.max(round.patterns, m.paintedGroups);
      round.errors = Math.max(round.errors, s.errors);
      if (time >= cycle) {
        rows.push({
          ...round,
          bytes,
          decoded: s.decoded,
          surfaces: s.hdBytes + s.pixelBytes,
          labels: m.labelBytes,
          buffers: s.buffers,
          textures: s.textures,
          loading: s.loading,
          stable:
            m.own === 1 &&
            m.painted === 1 &&
            !s.loading &&
            !s.errors &&
            s.buffers === 1 &&
            s.textures === Number(anchor.kind === 'hd') &&
            m.labelBytes === 0,
        });
        if (rows.length === cycles) return complete();
        round = newRound();
      }
    }
    const pos = elapsed % cycle;
    memory.crowd = pos < load;
    offset = (rows.length * Math.ceil(load / rotation) + Math.floor(pos / rotation)) % deck.length;
    state.label =
      'Cykl ' +
      (rows.length + 1) +
      ' / ' +
      cycles +
      ' · ' +
      (memory.crowd ? 'zmiana aur' : 'własna aura') +
      ' · ' +
      Math.ceil(((memory.crowd ? load : cycle) - pos) / 1000) +
      ' s';
    state.progress = elapsed / (cycles * cycle);
  }
  function check(t = now()) {
    if (state.running && (t < last || t - last > 5000)) cancel('Przerwa w rysowaniu mapy.');
  }
  function step(e, metrics) {
    const t = now();
    check(t);
    if (!state.running) return false;
    last = t;
    if (e.battle?.getShow?.()) {
      cancel('Rozpoczęła się walka.');
      return false;
    }
    if (state.kind === 'profile') {
      nextProfile(t);
      return true;
    }
    nextMemory(t, e, metrics);
    return false;
  }
  return {
    state,
    begin,
    cancel,
    step,
    check,
    get view() {
      return state.running && state.kind === 'memory' ? memory : null;
    },
  };
}
