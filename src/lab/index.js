import { createBench } from './bench.js';
import { contours } from '../auras/contours.js';
import { presets } from '../catalog.js';
import { createEngine } from '../engine/index.js';
import { createMapAdapter } from '../integration/map.js';
import { clientNames } from '../names/client.js';
import { createPanel } from './panel.js';
import { createSeries } from './series.js';
import { simulation } from './simulation.js';

export const version = __VERSION__;
export function start(host) {
  const win = host.client,
    doc = win.document;
  if (win.__doiuaAuraLab) return;
  const catalog = new Map([...presets, ...contours].map((p) => [p.id, p]));
  const groups = [
    ['Aury pikselowe', presets],
    ['Aury konturowe', contours],
  ].filter(([, items]) => items.length);
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const saved = host.load() || {};
  const state = {
    id: saved.id === 'none' || catalog.has(saved.id) ? saved.id : 'p01',
    // Older versions stored absolute sizes. Start the relative slider at neutral once.
    scale: saved.relativeScale === true ? clamp(Number(saved.scale) || 100, 65, 145) : 100,
    silhouette: saved.silhouette !== false,
    ground: saved.ground !== false,
    atmosphere: saved.atmosphere !== false,
    nick: saved.nick !== false,
    open: saved.open === true,
    hidden: saved.hidden === true,
    pos:
      Number.isFinite(saved.pos?.x) && Number.isFinite(saved.pos?.y)
        ? { x: saved.pos.x, y: saved.pos.y }
        : null,
  };
  let benchmark = saved.benchmark;
  const save = () => {
    try {
      const { id, scale, nick, silhouette, ground, atmosphere, open, hidden, pos } = state;
      host.save({
        relativeScale: true,
        id,
        scale,
        nick,
        silhouette,
        ground,
        atmosphere,
        open,
        hidden,
        pos,
        ...(benchmark ? { benchmark } : {}),
      });
    } catch (error) {
      console.warn('[Aura Lab] Zapis:', error);
    }
  };

  state.others = 0;
  state.mode = 'pixel';
  state.outlineOnly = false;
  let gameCanvas = null,
    engine = null,
    api = null,
    event = null,
    tipEvent = null,
    stopped = false,
    fault = false,
    panel,
    interval;
  const menus = [];
  const names = clientNames({ win, doc, state, catalog, getEngine: () => engine });
  const lab = simulation(catalog, state);
  let startupSample = null;
  const clock = () => win.performance.now();
  let compat;
  function load(kind) {
    if (host.splitEffects) return host.loadModule(kind === 'pixel' ? 'classic' : kind);
    return (compat ??= Promise.resolve()
      .then(() => host.loadModule('pixel'))
      .catch((error) => {
        compat = null;
        throw error;
      }));
  }
  const runtime = createEngine({
    requestIdle: win.requestIdleCallback?.bind(win),
    cancelIdle: win.cancelIdleCallback?.bind(win),
    clock,
    loadModule(kind) {
      const sample = startupSample;
      if (!sample) return load(kind);
      const start = clock();
      return Promise.resolve(load(kind)).then((mod) => {
        sample.module = clock() - start;
        return mod;
      });
    },
    notify: () => panel?.setStatus(),
  });
  if (!doc.hidden) {
    const initial = [catalog.get(state.id)];
    runtime.request(initial);
    runtime.anticipate(initial, state.atmosphere);
  }
  const comparison = createSeries({
    doc,
    now: () => win.performance.now(),
    catalog,
    settings: state,
    runtime,
  });
  const bench = createBench({
    version,
    previous: benchmark,
    persist(next) {
      benchmark = next;
      try {
        const values = { ...host.load(), id: state.id, benchmark };
        delete values.mapNick;
        delete values.below;
        host.save(values);
      } catch (error) {
        console.warn('[Aura Lab] Zapis:', error);
      }
    },
    doc,
    now: clock,
    monitor(sample) {
      startupSample = sample;
    },
    catalog,
    settings: state,
    runtime,
    reset() {
      comparison.cancel();
      scene.reset();
    },
    restore() {
      scene.reset();
      if (!stopped && !doc.hidden && engine) runtime.request([catalog.get(state.id)]);
      panel?.setStatus();
    },
  });
  const scene = createMapAdapter({
    diagnosticsEnabled: () => state.open && !state.hidden && state.diagnostics,
    comparison,
    runtime,
    now: () => win.performance.now(),
    resolve: lab.resolve,
    maxOthers: () => doc.hidden || bench.state.running ? 0 : state.others,
    getCanvas: () => gameCanvas,
    settings: state,
    onError: fail,
  });
  function fail(error, p) {
    bench.cancel('Błąd renderowania.');
    comparison.cancel('Błąd renderowania. Sprawdź zasoby.');
    if (!fault) console.error('[Aura Lab]', p?.id, error);
    fault = true;
    panel.setStatus();
  }
  function readStatus() {
    const p = catalog.get(state.id);
    if (fault) return { error: true, text: 'Błąd renderowania efektu.' };
    if (bench.state.running)
      return {
        text:
          bench.state.kind === 'startup'
            ? 'Trwa test startu, obrotów i WebGL 2.'
            : bench.state.kind === 'profile'
              ? 'Trwa profilowanie aur.'
              : bench.state.kind === 'crowd'
                ? 'Trwa test tłumu.'
                : bench.state.kind === 'replay'
                  ? 'Trwa symulacja A/B i próba GPU.'
                  : 'Trwa test pamięci.',
      };
    if (comparison.state.running) return { text: 'Trwa porównanie wydajności.' };
    if (!engine) return { text: 'Oczekiwanie na klienta NI…' };
    if (runtime.hasErrors()) return { error: true, text: 'Nie udało się wczytać części efektów.' };
    if (!p) return { text: state.others ? 'Symulacja aktywna.' : 'Aura wyłączona.' };
    if (!runtime.ready(p)) return { text: 'Wczytywanie aury…' };
    return { text: state.others ? 'Podgląd i symulacja aktywne.' : 'Podgląd aktywny.' };
  }
  function change() {
    bench.cancel();
    comparison.cancel('Zmieniono ustawienia. Uruchom test ponownie.');
    scene.clear();
    runtime.cancelPreparation();
    if (!doc.hidden && engine) {
      const current = catalog.get(state.id);
      runtime.request([current]);
      const upcoming = [];
      if (state.others) {
        let count = 0;
        const all = engine.others?.getAll?.();
        for (const actor of engine.renderer?.getList?.() ?? []) {
          if (!actor || actor === engine.hero) continue;
          const id = actor.d?.id;
          if (!id || (engine.others?.getById?.(id) ?? all?.[id]) !== actor) continue;
          const p = lab.resolve(actor, false);
          if (p && p !== current) upcoming.push(p);
          if (!state.outlineOnly) runtime.anticipateActor(actor, p);
          if (++count >= state.others) break;
        }
      }
      if (!state.outlineOnly) {
        if (current) runtime.anticipate([current], state.atmosphere);
        if (upcoming.length) runtime.anticipate(upcoming, false);
      }
    }
    panel?.setStatus();
  }
  panel = createPanel({
    win,
    doc,
    version,
    state,
    save,
    groups,
    catalog,
    refreshNick: names.refreshNick,
    change,
    resetError: () => {
      fault = false;
      scene.retry();
    },
    shuffle: lab.shuffle,
    comparison,
    bench,
    stats: () => ({
      ...scene.metrics,
      ...runtime.stats(),
      fault,
      connected: Boolean(engine),
    }),
    readStatus,
  });
  function onDraw() {
    if (stopped || doc.hidden || win.Engine !== engine) {
      scene.clear();
      return;
    }
    try {
      if (bench.state.running && bench.step(engine)) return;
      const testing = comparison.state.running;
      scene.draw(engine);
      if (testing) comparison.confirm(scene.metrics);
    } catch (error) {
      scene.clear();
      fail(error);
    }
  }
  function detach() {
    scene.disconnectPlayers();
    try {
      if (api && event) api.removeCallbackFromEvent(event, onDraw);
    } catch {}
    try {
      if (api && tipEvent) api.removeCallbackFromEvent(tipEvent, names.onTip);
    } catch {}
    const old = engine;
    api = event = tipEvent = engine = null;
    bench.cancel('Rozłączono klienta.');
    names.disconnectChat();
    names.removeNick();
    scene.reset();
    try {
      old?.hero?.updateTip?.();
    } catch {}
  }
  function connect() {
    const e = win.Engine,
      a = win.API;
    if (engine && (e !== engine || a !== api)) detach();
    if (
      !e?.allInit ||
      !e.hero?.d?.id ||
      !e.renderer?.add ||
      !e.renderer?.getList ||
      !e.apiData?.CALL_DRAW_ADD_TO_RENDERER ||
      !a?.addCallbackToEvent ||
      !a?.removeCallbackFromEvent
    )
      return;
    if (e === engine && a === api) return;
    engine = e;
    api = a;
    event = e.apiData.CALL_DRAW_ADD_TO_RENDERER;
    try {
      api.addCallbackToEvent(event, onDraw);
      scene.connectPlayers(e, api);
      tipEvent = e.apiData.AFTER_CHARACTER_TIP_UPDATE || null;
      if (tipEvent) api.addCallbackToEvent(tipEvent, names.onTip);
      fault = false;
      change();
      names.refreshNick();
    } catch (error) {
      detach();
      fail(error);
    }
  }
  function visibility() {
    if (doc.hidden) {
      bench.cancel('Ukryto kartę.');
      scene.pause(engine?.hero);
    } else poll();
  }
  function poll() {
    if (stopped || doc.hidden) return;
    comparison.check();
    bench.check();
    gameCanvas = doc.querySelector('#GAME_CANVAS');
    if (!gameCanvas || !doc.body) {
      if (engine) detach();
      return;
    }
    panel.build();
    connect();
    if (engine)
      try {
        names.connectChat(engine);
      } catch (error) {
        console.warn('[Aura Lab] Czat:', error);
      }
    names.syncNick();
    panel.setStatus();
  }
  function stop() {
    if (stopped) return;
    stopped = true;
    win.clearInterval(interval);
    doc.removeEventListener('visibilitychange', visibility);
    win.removeEventListener('resize', panel.layout);
    win.removeEventListener('pagehide', stop);
    detach();
    runtime.dispose();
    names.dispose();
    panel.dispose();
    for (const id of menus) host.unmenu?.(id);
    delete win.__doiuaAuraLab;
  }
  win.__doiuaAuraLab = true;
  try {
    if (host.menu) {
      menus.push(host.menu('Aura Lab: otwórz / zamknij panel', panel.openMenu));
      menus.push(host.menu('Aura Lab: ukryj / pokaż przycisk', panel.toggleHidden));
      menus.push(host.menu('Aura Lab: przywróć pozycję', panel.reset));
    }
    doc.addEventListener('visibilitychange', visibility);
    win.addEventListener('resize', panel.layout);
    win.addEventListener('pagehide', stop, { once: true });
    poll();
    interval = win.setInterval(poll, 1000);
    return stop;
  } catch (err) {
    stop();
    throw err;
  }
}
