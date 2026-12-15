import { HD_SCALE, scaleFor } from '../engine/layout.js';
import { createComparison } from './comparison.js';

export const scenarios = [
  ['HD ' + HD_SCALE + '%', 'hd', HD_SCALE],
  ['HD z ramką', 'hd', HD_SCALE, false, true],
  ['Pikselowa 100%', 'pixel', 100],
  ['Grupa HD', 'hd', HD_SCALE, true],
  ['Grupa pikselowa', 'pixel', 100, true],
  ['Mieszane', 'mixed', 100, true],
  ['Ta sama HD', 'same', HD_SCALE, true],
  ['Mix z ramkami', 'mixed', 100, true, true],
];

// A separate assignment table keeps the live simulation and its seed untouched.
export function makeProfiles(catalog, id) {
  const selected = catalog.get(id);
  const hd = selected?.kind === 'hd' ? selected : catalog.get('abyss');
  const pixel = selected?.kind === 'pixel' ? selected : catalog.get('p01');
  // Shuffle each family once, without replacement. Slot zero is always the hero.
  function deck(hero) {
    const cards = [...catalog.values()].filter((p) => p.kind === hero.kind && p !== hero);
    for (let i = cards.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [cards[i], cards[j]] = [cards[j], cards[i]];
    }
    return [hero, ...cards];
  }
  const hdDeck = deck(hd),
    pixelDeck = deck(pixel);
  const width = Math.min(hdDeck.length, pixelDeck.length);
  function ranks() {
    const slots = new Map();
    return (actor) => {
      const key = actor.d?.id ?? actor.getId?.() ?? actor;
      if (!slots.has(key)) slots.set(key, slots.size + 1);
      return slots.get(key);
    };
  }
  // Match exactly which actors share work in tests 4 and 5, even after reordering.
  const paired = ranks(),
    mixed = ranks();
  const pickHD = (actor) => hdDeck[paired(actor) % width];
  const pickPixel = (actor) => pixelDeck[paired(actor) % width];
  function mix(actor) {
    const n = mixed(actor);
    return n % 2 ? pixelDeck[((n - 1) / 2) % pixelDeck.length] : hdDeck[(n / 2) % hdDeck.length];
  }
  return scenarios.map(([title, mode, scale, crowd = false, frames = false], i) => {
    const hero = mode === 'pixel' ? pixel : hd;
    const pick = mode === 'mixed' ? mix : mode === 'hd' ? pickHD : pickPixel;
    return {
      number: i + 1,
      title,
      hero,
      mode,
      scale,
      crowd,
      nick: frames,
      mapNick: frames,
      resolve(actor, self) {
        if (self || mode === 'same') return hero;
        return crowd ? pick(actor, false) : undefined;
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
  if (p.mode === 'mixed' && (!m.hd || !m.pixel)) return 'W grupie brakuje jednego rodzaju aury.';
  if (p.mapNick && !m.names) return 'Brak ramek nicków.';
  return '';
}

export function createSeries({ now, catalog, settings, runtime }) {
  function memory(m) {
    const stats = runtime.stats();
    const surfaces = stats.pixelBytes + stats.hdBytes + m.labelBytes;
    return {
      total: stats.activeDecoded + surfaces,
      cached: (stats.decoded ?? stats.activeDecoded) + surfaces,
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
    if (runtime.hasErrors()) return skip('Nie udało się wczytać grafik.');
    if (!state.measuring) {
      if (t - started > 30000) return skip('Przekroczono czas przygotowania.');
      const missing = !own
        ? 'Brak widocznej własnej postaci.'
        : profile.crowd && painted < 2
          ? 'Brak innych widocznych graczy.'
          : unavailable(profile, m);
      // A stable scene always waits for its textures. With continuous churn, measure
      // what was actually painted as soon as the minimum for this scenario is met.
      if (roster && (m.signature !== roster.signature || m.visible !== roster.visible)) lastChange = t;
      roster = { signature: m.signature, visible: m.visible };
      const churn =
        profile.crowd && !missing && t - started >= 4500 && lastChange !== null && t - lastChange < 2000;
      if ((m.drawn !== m.visible || runtime.loading()) && !churn) {
        state.phase = 'Wczytywanie grafik';
        readySince = missingSince = null;
        return true;
      }
      if (missing) {
        readySince = null;
        missingSince ??= t;
        if (t - missingSince >= 3000) return skip(missing);
        state.phase = profile.crowd ? 'Oczekiwanie na graczy' : 'Oczekiwanie na postać';
        return true;
      }
      missingSince = null;
      readySince ??= t;
      state.phase = 'Rozgrzewanie buforów';
      if (t - readySince < 1200) return true;
      const stats = memory(m);
      pair.begin(
        {
          crowd: profile.crowd,
          scale: scaleFor(profile.hero, profile.scale),
          mixed: profile.mode === 'mixed',
          mapLabels: profile.mapNick,
          frames: m.names,
          hero: profile.hero.name,
          buffers: stats.buffers,
          total: stats.total,
          labelBytes: m.labelBytes,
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
    get profile() {
      return profile;
    },
  };
}
