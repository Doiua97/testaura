import { actors } from './actors.js';
import { createComparison } from './comparison.js';

export const scenarios = [
  ['Pikselowa 65%', 'pixel', 65],
  ['Pikselowa 100%', 'pixel', 100],
  ['Pikselowa 145%', 'pixel', 145],
  ['Sam obrys postaci', 'outline', 100],
  ['Grupa pikselowa', 'pixel', 100, true],
  ['Wspólna aura', 'same', 100, true],
];

// A separate assignment table keeps the live simulation and its seed untouched.
export function makeProfiles(catalog, id) {
  const hero = catalog.get(id) ?? catalog.get('p01');
  // With only one classic, compare a mixed group against the shared-pattern trial.
  const others = [...catalog.values()].filter((p) => p !== hero);
  const family = others.filter((p) => p.kind === hero.kind);
  const mixed = hero.kind === 'pixel' && !family.length && others.length > 0;
  const fixed = [hero, ...(mixed ? others : family)];
  const cards = fixed.slice();
  for (let i = cards.length - 1; i > 1; i--) {
    const j = 1 + Math.floor(Math.random() * i);
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  function ranks() {
    const slots = new Map();
    return (actor) => {
      const key = actor.d?.id ?? actor.getId?.() ?? actor;
      if (!slots.has(key)) slots.set(key, slots.size + 1);
      return slots.get(key);
    };
  }
  const rank = ranks();
  const plan =
    hero.kind === 'contour'
      ? [
          ['Sylwetka', 'body', 100],
          ['Sylwetka i podłoże', 'ground', 100],
          ['Pełna aura z atmosferą', 'full', 100],
          ['Sam obrys postaci', 'outline', 100],
          ['Grupa konturowa', 'full', 100, true],
          ['Wspólna aura', 'same', 100, true],
        ]
      : scenarios;
  return plan.map(([title, mode, scale, crowd = false], i) => {
    return {
      number: i + 1,
      title: mixed && crowd && mode === 'pixel' ? 'Grupa mieszana' : title,
      hero,
      mode,
      scale,
      crowd,
      outlineOnly: mode === 'outline',
      ground: mode !== 'body',
      atmosphere: mode === 'full' || mode === 'same' || mode === 'pixel',
      resolve(actor, self) {
        if (self || mode === 'same') return hero;
        if (actor?.virtualWearer) return fixed[(actor.slot + 1) % fixed.length];
        return crowd ? cards[rank(actor) % cards.length] : undefined;
      },
    };
  });
}
function snapshot(e, canvas, zoom) {
  return [e.hero?.d?.id, canvas?.width, canvas?.height, zoom];
}
function unavailable(p, m) {
  if (!m.selfDrawn) return 'Brak widocznej własnej postaci.';
  if (p.crowd && m.drawn < 2) return 'Brak innych widocznych graczy.';
  return '';
}

export function createSeries({ doc, now, catalog, settings, runtime }) {
  function memory() {
    const stats = runtime.stats();
    const surfaces = stats.pixelBytes;
    return {
      total: surfaces,
      buffers: stats.buffers,
    };
  }
  const pair = createComparison(now, memory);
  const state = { running: false, rows: [], reason: '', progress: 0, total: scenarios.length };
  let roster, lastChange;
  let profiles, profile, anchor, previous, started, readySince, pending, retries, missingSince;
  function cancel(reason = 'Przerwano serię.') {
    if (!state.running) return;
    pair.cancel();
    state.running = false;
    state.reason = reason;
    for (const p of profiles) p.virtual?.dispose();
    profile = profiles = anchor = pending = null;
  }
  function prepare(retry = false) {
    roster = lastChange = null;
    started = readySince = missingSince = null;
    pending = null;
    if (!retry) retries = 0;
    state.progress = state.rows.length / state.total;
    profile = profiles[state.rows.length];
    state.title = profile.title;
    state.people = null;
    state.patterns = 0;
    state.phase = retry ? 'Ponowne przygotowanie' : 'Przygotowanie';
    state.measuring = false;
  }
  function begin() {
    if (state.running) return;
    profiles = makeProfiles(catalog, settings.id);
    anchor = null;
    previous = now();
    Object.assign(state, { running: true, reason: '', rows: [] });
    prepare();
  }
  function finish(data) {
    state.rows.push({ number: profile.number, title: profile.title, ...data });
    if (state.rows.length === state.total) {
      cancel('');
      state.progress = 1;
    } else prepare();
  }
  function skip(reason) {
    pair.cancel();
    finish({ skipped: reason });
    return true;
  }
  function check(t = now()) {
    if (state.running && (t < previous || t - previous > 2500))
      cancel('Przerwa w rysowaniu mapy. Seria zatrzymana.');
  }
  function next(t, e, canvas, m, cost, zoom) {
    check(t);
    if (!state.running) return true;
    previous = t;
    if (!anchor) anchor = snapshot(e, canvas, zoom);
    else if (
      e.hero?.d?.id !== anchor[0] ||
      canvas?.width !== anchor[1] ||
      canvas?.height !== anchor[2] ||
      zoom !== anchor[3]
    ) {
      cancel('Zmieniono postać lub powiększenie albo rozmiar mapy. Seria zatrzymana.');
      return true;
    }
    // Readiness and costs describe the frame that finished before this callback.
    if (started === null) {
      started = t;
      return true;
    }
    const painted = m.painted ?? m.drawn,
      own = m.own ?? Number(m.selfDrawn);
    if (!state.measuring || pair.state.on) {
      state.people = painted;
      state.patterns = m.paintedGroups ?? m.groups;
      state.own = own;
    }
    if (runtime.hasErrors()) return skip('Nie udało się wczytać modułu.');
    if (!state.measuring) {
      if (t - started > 30000) return skip('Przekroczono czas przygotowania.');
      const missing = !own
        ? 'Brak widocznej własnej postaci.'
        : profile.crowd && painted < 2
          ? 'Brak innych widocznych graczy.'
          : unavailable(profile, m);
      // A stable scene waits for its module. With continuous churn, measure
      // what was actually painted as soon as the minimum for this scenario is met.
      if (roster && (m.signature !== roster.signature || m.visible !== roster.visible)) lastChange = t;
      roster = { signature: m.signature, visible: m.visible };
      const churn =
        profile.crowd && !missing && t - started >= 4500 && lastChange !== null && t - lastChange < 2000;
      if ((m.drawn !== m.visible || runtime.loading()) && !churn) {
        state.phase = 'Wczytywanie modułu';
        readySince = missingSince = null;
        return true;
      }
      if (missing) {
        readySince = null;
        missingSince ??= t;
        if (doc && own && profile.crowd && !profile.virtual && t - missingSince >= 300) {
          profile.virtual = actors(doc, 9);
          profile.origin = t;
          missingSince = null;
          return true;
        }
        if (t - missingSince >= 3000) return skip(missing);
        state.phase = profile.crowd ? 'Oczekiwanie na graczy' : 'Oczekiwanie na postać';
        return true;
      }
      missingSince = null;
      readySince ??= t;
      state.phase = 'Rozgrzewanie buforów';
      if (t - readySince < 1200) return true;
      const stats = memory();
      pair.begin(
        {
          crowd: profile.crowd,
          synthetic: !!profile.virtual,
          width: canvas?.width,
          height: canvas?.height,
          dpr: doc?.defaultView?.devicePixelRatio ?? 1,
          scale: profile.scale,
          baseScale: profile.outlineOnly ? undefined : profile.hero.baseScale,
          hero: profile.hero.name,
          buffers: stats.buffers,
          total: stats.total,
        },
        t,
      );
      state.measuring = true;
    } else if (pair.state.on) {
      // A player entering or leaving is a change in workload, not a reason to reset the clock.
      if (!own) {
        pair.cancel();
        if (retries++ === 0) {
          prepare(true);
          return true;
        }
        return skip('Brak widocznej własnej postaci.');
      }
    }
    const show = pair.next(t, e, canvas, m, cost, zoom);
    if (pair.state.running) {
      state.phase =
        'Etap ' +
        pair.state.step +
        ' / 4 · ' +
        (pair.state.on ? 'z aurami' : 'bez aur') +
        ' · ' +
        Math.ceil(24 * (1 - pair.state.progress)) +
        ' s';
      state.progress = (state.rows.length + pair.state.progress) / state.total;
    } else if (pair.state.result) pending = pair.state.result;
    else return skip(pair.state.reason);
    return show;
  }
  function confirm(m) {
    if (!pending) return;
    if (profile.crowd && pending.max < 2) {
      skip('Brak innych widocznych graczy podczas pomiaru.');
      return;
    }
    pair.confirm(m);
    if (unavailable(profile, m)) pending.changed = true;
    finish({ result: pending });
  }
  return {
    state,
    begin,
    next,
    check,
    cancel,
    confirm,
    get contour() {
      return catalog.get(settings.id)?.kind === 'contour';
    },
    get profile() {
      return profile;
    },
  };
}
