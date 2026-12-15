import { createStartup } from './startup.js';
import { createCrowd, crowdReference } from './crowd.js';
import { createProbe } from './probe.js';
import { createTrace, traceFrames, consolidate, reference } from './operations.js';

const frames = 120,
  warm = 10,
  cycle = 30000,
  load = 20000,
  cycles = 3,
  rotation = 3000;
const newRound = () => ({ peak: 0, players: 0, patterns: 0, samples: 0, errors: 0, swaps: 0 });
export function createBench({
  doc,
  now,
  catalog,
  settings,
  runtime,
  reset,
  restore,
  version,
  previous,
  persist,
  monitor,
}) {
  const all = [...catalog.values()];
  const hd = all.filter((p) => p.kind === 'hd'),
    pixel = all.filter((p) => p.kind === 'pixel');
  const deck = [];
  for (let i = 0; i < Math.max(hd.length, pixel.length); i++) {
    if (hd[i]) deck.push(hd[i]);
    if (pixel[i]) deck.push(pixel[i]);
  }
  const state = { running: false, progress: 0, count: all.length, reason: '', reports: {} };
  let suite,
    startup,
    crowd,
    trace,
    profileRow,
    last,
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
  function begin(kind, continuation = false) {
    if (state.running) return;
    if (!continuation) {
      suite = kind === 'suite';
      if (suite) {
        kind = 'startup';
        state.reports = {};
      }
      reset();
    }
    if (kind === 'profile') probe = createProbe(doc, now);
    rows = [];
    started = last = now();
    Object.assign(state, { running: true, kind, reason: '', label: 'Przygotowanie…', progress: 0 });
    if (kind === 'startup') {
      try {
        startup = createStartup(doc, now, catalog, runtime, monitor);
      } catch {
        cancel('Nie można wykonać próby spotkania.');
      }
    } else if (kind === 'profile') {
      waiting = null;
    } else if (kind === 'crowd') {
      try {
        crowd = createCrowd(doc, now, catalog, runtime);
      } catch (error) {
        cancel(error.message);
      }
    } else {
      if (continuation) reset();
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
    startup?.dispose();
    startup = null;
    trace?.dispose();
    trace = profileRow = null;
    crowd?.dispose();
    crowd = null;
    probe?.dispose();
    rows = probe = assignments = samples = previousMap = null;
    restore();
  }
  function complete() {
    state.reports[state.kind] = rows;
    if (state.kind === 'startup' && suite) {
      startup.dispose();
      startup = null;
      // The profile clears its own surfaces and can reuse the decoded HD files.
      state.running = false;
      begin('profile', true);
      state.progress = 0.02;
      return;
    }
    if (state.kind === 'profile') {
      state.reports.previous = previous;
      const next = reference(rows, version);
      if (next) {
        previous = { ...next, crowd: previous?.crowd };
        persist?.(previous);
      }
      if (suite) {
        probe.dispose();
        probe = profileRow = trace = samples = null;
        state.running = false;
        delete state.reports.memory;
        delete state.reports.crowd;
        begin('crowd', true);
        state.progress = 0.38;
        return;
      }
    } else if (state.kind === 'crowd') {
      state.reports.priorCrowd = previous?.crowd;
      const snapshot = crowdReference(rows, version);
      if (snapshot) {
        previous = { ...previous, crowd: snapshot };
        persist?.(previous);
      }
      if (suite) {
        crowd.dispose();
        crowd = null;
        state.running = false;
        begin('memory', true);
        state.progress = 0.62;
        return;
      }
    }
    state.progress = 1;
    cancel('');
  }
  function nextProfile(t) {
    const p = all[rows.length];
    if (waiting === null) {
      runtime.setTrial(true);
      runtime.request([p], false);
      waiting = t;
      samples = [[], [], []];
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
        const renderer = runtime.renderer(p);
        if (index < 0) {
          probe.sample(renderer, p, frames + index + warm);
          index++;
          return;
        }
        const span = frames + traceFrames;
        if (index < frames) {
          // Repeat the same cycle three times; split each cycle over 40 callbacks.
          const lane = Math.floor(index / (frames / 3));
          const tick = (index * 3) % frames;
          for (let j = 0; j < 3; j++) samples[lane].push(probe.sample(renderer, p, tick + j));
          index++;
          if (index === frames) profileRow = consolidate(p, samples, runtime.stats());
        } else {
          state.label = label + ' · operacje';
          trace ??= createTrace(doc, renderer, p);
          trace.sample(index - frames);
          index++;
        }
        state.progress =
          (suite ? 0.02 : 0) + ((rows.length + index / span) / all.length) * (suite ? 0.36 : 1);
        if (index < span) return;
        rows.push({ ...profileRow, ops: trace.result() });
      } catch (error) {
        console.warn('[Aura Lab]', p.id, error);
        rows.push({ name: p.name, kind: p.kind, error: 'Błąd rysowania' });
      }
    }
    trace?.dispose();
    trace = profileRow = null;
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
      round.geometryPeak = Math.max(round.geometryPeak ?? 0, s.geometryBytes ?? 0);
      round.lightPeak = Math.max(round.lightPeak ?? 0, s.lightBytes ?? 0);
      round.players = Math.max(round.players, m.painted);
      round.patterns = Math.max(round.patterns, m.paintedGroups);
      round.errors = Math.max(round.errors, s.errors);
      if (time >= cycle) {
        rows.push({
          ...round,
          bytes,
          geometry: s.geometryBytes ?? 0,
          lights: s.lightBytes ?? 0,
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
            m.labelBytes === 0 &&
            (anchor.kind === 'hd' || !(s.lightBytes ?? 0)),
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
    state.progress = (suite ? 0.62 : 0) + (elapsed / (cycles * cycle)) * (suite ? 0.38 : 1);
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
    if (state.kind === 'startup' || state.kind === 'crowd') {
      try {
        const result = (startup ?? crowd).next(state, suite);
        if (result) {
          rows = result;
          complete();
        }
      } catch (error) {
        cancel((startup ? 'Test spotkania przerwany. ' : 'Test tłumu przerwany. ') + error.message);
      }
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
