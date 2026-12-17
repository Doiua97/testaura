import { createReplay } from './replay.js';
import { createRig } from './rig.js';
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
  const deck = all.slice().sort((a, b) => (a.kind === b.kind ? 0 : a.kind === 'contour' ? -1 : 1));
  const state = { running: false, progress: 0, count: all.length, reason: '', reports: {} };
  let suite,
    replay,
    rig,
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
    anchor,
    previousMap;
  const memory = {
    crowd: true,
    resolve(actor, self) {
      if (!memory.crowd) return self ? anchor : undefined;
      return deck[(actor.slot + offset) % deck.length];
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
    } else if (kind === 'replay') {
      replay = createReplay(doc, now, catalog, runtime, state.preview);
    } else {
      if (continuation) reset();
      runtime.request(deck);
      anchor = catalog.get(settings.id) ?? all[0];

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
    rig?.dispose();
    rig = null;
    replay?.dispose();
    replay = null;
    startup?.dispose();
    startup = null;
    trace?.dispose();
    trace = profileRow = null;
    crowd?.dispose();
    crowd = null;
    probe?.dispose();
    rows = probe = samples = previousMap = null;
    restore();
  }
  function complete() {
    state.reports[state.kind] = rows;
    if (state.kind === 'startup' && suite) {
      startup.dispose();
      startup = null;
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
        begin('replay', true);
        state.progress = 0.62;
        return;
      }
    }
    if (state.kind === 'replay' && suite) {
      replay.dispose();
      replay = null;
      state.running = false;
      begin('memory', true);
      state.progress = 0.82;
      return;
    }
    state.progress = 1;
    cancel('');
  }
  function nextProfile(t) {
    const p = all[rows.length];
    if (waiting === null) {
      runtime.setTrial(true);
      runtime.request([p]);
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
  function nextMemory(t, e) {
    if (!rig) {
      if (!deck.every((p) => runtime.ready(p))) {
        if (runtime.hasErrors() || t - started > 15000) throw Error('Nie można przygotować testu pamięci.');
        return;
      }
      rig = createRig(doc, runtime, now, {
        count: deck.length,
        width: 960,
        height: 540,
        resolve: memory.resolve,
      });
      started = t;
    }
    rig.render(memory.crowd ? Math.floor((t - started) * 0.06) : 0, memory.crowd, true, t);
    const m = rig.metrics;
    const elapsed = t - started;
    const time = elapsed - rows.length * cycle;
    const map = e.map?.d?.id ?? e.map;
    if (previousMap !== null && map !== previousMap) {
      round.swaps++;
    }
    previousMap = map;
    if (time >= cycle || t - (round.sampled ?? -Infinity) >= 200) {
      const s = runtime.stats();
      const bytes = s.pixelBytes;
      round.sampled = t;
      round.samples++;
      round.peak = Math.max(round.peak, bytes);
      round.geometryPeak = Math.max(round.geometryPeak ?? 0, s.geometryBytes ?? 0);
      round.players = Math.max(round.players, m.painted);
      round.patterns = Math.max(round.patterns, m.paintedGroups);
      round.errors = Math.max(round.errors, s.errors);
      const stable = m.own === 1 && m.painted === 1 && !s.loading && !s.errors && s.buffers === 1;
      if (time >= load && stable) round.recovered ??= time - load;
      const heap = doc.defaultView?.performance?.memory?.usedJSHeapSize;
      if (Number.isFinite(heap)) {
        round.heapPeak = Math.max(round.heapPeak ?? 0, heap);
        round.heapEnd = heap;
      }
      if (time >= cycle) {
        rows.push({
          ...round,
          bytes,
          geometry: s.geometryBytes ?? 0,
          surfaces: s.pixelBytes,
          buffers: s.buffers,
          loading: s.loading,
          stable,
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
    state.progress = (suite ? 0.82 : 0) + (elapsed / (cycles * cycle)) * (suite ? 0.18 : 1);
  }
  function check(t = now()) {
    if (state.running && (t < last || t - last > 5000)) cancel('Przerwa w rysowaniu mapy.');
  }
  function step(e) {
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
    if (startup || crowd || replay) {
      try {
        const result = (startup ?? crowd ?? replay).next(state, suite);
        if (result) {
          rows = result;
          complete();
        }
      } catch (error) {
        cancel(
          (startup
            ? 'Test spotkania przerwany. '
            : replay
              ? 'Symulacja przerwana. '
              : 'Test tłumu przerwany. ') + error.message,
        );
      }
      return true;
    }
    try {
      nextMemory(t, e);
    } catch (error) {
      cancel('Test pamięci przerwany. ' + error.message);
    }
    return true;
  }
  return {
    state,
    begin,
    cancel,
    step,
    check,
  };
}
