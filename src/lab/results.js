import { HD_SCALE } from '../engine/layout.js';
const levels = ['pełne', 'zrównoważone', 'oszczędne'];
export const number = (v, places = 1) => v.toFixed(places).replace('.', ',');
export const ms = (v) => number(v, 2) + ' ms';
export const mib = (v) => number(v / 1048576, 2) + ' MiB';
const range = (r, subtract = 0) =>
  r.min === r.max ? String(r.min - subtract) : r.min - subtract + '–' + (r.max - subtract);
const delta = (r) => {
  const d = Math.round((r.on.fps - r.off.fps) * 10) / 10;
  return (d > 0 ? '+' : '') + number(d);
};
export function formatReport(state, version) {
  const values = (title, s) =>
    title +
    '  ' +
    number(s.fps) +
    ' FPS • P95 ' +
    ms(s.p95) +
    ' • max ' +
    ms(s.worst) +
    ' • ≥50 ms  ' +
    s.stalls +
    ' • ' +
    s.frames +
    ' kl. / ' +
    number(s.seconds) +
    ' s';
  const breakdown = (title, { on, off }) => {
    const fps = (s) => (s.frames ? number(s.fps) + ' FPS (' + s.frames + ' kl.)' : '–');
    return (
      title + '  bez aur ' + fps(off) + ' • z aurami ' + fps(on) + ' • JS ' + (on.frames ? ms(on.ms) : '–')
    );
  };
  const lines = [
    'Aura Lab ' +
      version +
      ' • seria A/B • ' +
      state.rows.filter((row) => row.result).length +
      '/' +
      state.total +
      ' pomiarów',
    state.reason || 'Wyniki z jednej mapy, bez aur i z aurami.',
  ];
  for (const { number: i, title, result: r, skipped } of state.rows) {
    lines.push('', i + '. ' + title);
    if (!r) {
      lines.push('Pominięto • ' + skipped);
      continue;
    }
    const c = r.context,
      a = r.on;
    lines.push(
      c.hero +
        ' • skala ' +
        (c.mixed ? 'HD ' + HD_SCALE + '% i pikselowe 100%' : c.scale + '%') +
        ' • mapa ' +
        Math.round(r.zoom * 100) +
        '% • ramki ' +
        (c.mapLabels ? 'wł. (' + c.frames + ')' : 'wył.'),
      'Start  HD ' +
        r.hd +
        ' • pikselowe ' +
        r.pixel +
        ' • wzory ' +
        r.groups +
        ' • tempo ' +
        levels[r.level],
      'Gracze z aurą  ' + range(r) + ' • średnio ' + number(r.average) + ' • Ty 1 • pozostali ' + range(r, 1),
      'Różne wzory w pomiarze  ' + range(r.patterns) + ' • średnio ' + number(r.patterns.average, 2),
      values('Bez aur', r.off),
      values('Z aurami', a),
      breakdown('Ruch', r.moving),
      breakdown('Bez zmiany pozycji', r.still),
      'Różnica  ' +
        delta(r) +
        ' FPS • JS / klatkę ' +
        ms(a.ms) +
        ' • HD ' +
        ms(a.hdMs) +
        ' • pikselowe ' +
        ms(a.pixelMs) +
        ' • scena ' +
        ms(a.sceneMs),
      'Warstwy aur  rysowania ' +
        r.layers.draws +
        ' • wygenerowane ' +
        r.layers.generated +
        ' • użyte ponownie ' +
        r.layers.reused +
        (r.layers.draws ? ' (' + number((100 * r.layers.reused) / r.layers.draws) + '%)' : ''),
      'Nowe warstwy / klatkę  średnio ' +
        number(r.layers.generated / a.frames, 2) +
        ' • P95 ' +
        r.bursts.p95 +
        ' • maks. ' +
        r.bursts.max,
      'Pamięć na starcie (szacunek)  ' +
        mib(c.total) +
        ' • zestawy ' +
        c.buffers +
        ' • ramki ' +
        mib(c.labelBytes),
      'Aktywne grafiki i bufory  średnio ' +
        mib(r.memory.average) +
        ' • maks. ' +
        mib(r.memory.peak) +
        ' • maks. z zapasem grafik ' +
        mib(r.memory.cachedPeak),
    );
    if (r.outlines && (r.outlines.hits || r.outlines.misses || r.outlines.missing))
      lines.push(
        'Obrysy pikselowe  nowe ' +
          r.outlines.misses +
          ' • użyte ponownie ' +
          r.outlines.hits +
          ' • bez obrysu ' +
          r.outlines.missing,
      );
    if (r.changed) lines.push('* Zmienił się skład lub tempo aur. Wynik orientacyjny.');
  }
  lines.push('', 'Czas JS nie obejmuje pracy GPU.');
  return lines.join('\n');
}

export function results({ el, button, layout, comparison, version, win, setStatus, test }) {
  const state = comparison.state;
  const help = el('div', 'test-help');
  help.append(
    el('strong', '', '8 automatycznych prób'),
    el('div', '', '1–3   HD ' + HD_SCALE + '% bez ramki i z ramką, potem pikselowa 100%'),
    el('div', '', '4–5   Wszyscy gracze z aurami HD, potem pikselowymi'),
    el('div', '', '6–8   Aury mieszane, identyczne i mieszane z ramkami'),
    el(
      'div',
      'note',
      'Możesz chodzić po tej samej mapie. Zostaw panel otwarty na ok. 3 min 25 s. Symulacja włączy się sama.',
    ),
  );
  const info = el('div', 'test-info');
  info.setAttribute('role', 'status');
  const phase = el('div', 'phase'),
    population = el('div', 'population');
  const progress = el('progress', 'progress');
  progress.max = 1;
  progress.setAttribute('aria-label', 'Postęp serii');
  const action = button('action primary', 'Rozpocznij test', 'Uruchom lub zatrzymaj serię');
  action.id = 'compare';
  const table = el('div', 'results');
  const warnings = el('div', 'note');
  const copy = button('action', 'Kopiuj raport', 'Skopiuj wyniki wszystkich prób bez danych graczy');
  copy.id = 'copy-result';
  const manual = el('textarea', 'report');
  manual.setAttribute('aria-label', 'Wyniki do skopiowania');
  manual.readOnly = true;
  manual.rows = 5;
  manual.hidden = true;
  test.append(help, info, phase, population, progress, copy, manual, table, warnings, action);
  let shown = null;
  function showRows() {
    const row = (name, players, a, b) => {
      table.append(el('span', '', name), el('b', '', players), el('b', '', a), el('b', '', b));
    };
    table.replaceChildren();
    row('Próba', 'Osób', 'FPS bez → z', 'JS (ms)');
    const notes = new Set();
    for (const { number: i, title, result: r, skipped } of state.rows) {
      const label = i + '. ' + title;
      if (r) {
        row(
          label + (r.changed ? ' *' : ''),
          range(r),
          number(r.off.fps) + ' → ' + number(r.on.fps),
          number(r.on.ms, 2),
        );
        if (r.changed) notes.add('* Zmiana składu lub tempa aur.');
      } else {
        row(label, '–', 'pominięto', '–');
        notes.add(skipped);
      }
    }
    warnings.textContent = [...notes].join(' ');
    manual.value = formatReport(state, version);
    manual.hidden = true;
    copy.textContent = 'Kopiuj raport';
    shown = state.rows;
  }
  action.addEventListener('click', () => {
    if (state.running) comparison.cancel();
    else {
      manual.hidden = true;
      comparison.begin();
    }
    setStatus();
    layout();
  });
  copy.addEventListener('click', async () => {
    const result = shown;
    try {
      await win.navigator.clipboard.writeText(manual.value);
      if (result === shown && !state.running) copy.textContent = 'Skopiowano';
    } catch {
      if (result !== shown || state.running) return;
      manual.hidden = false;
      copy.textContent = 'Zaznaczono · skopiuj Ctrl+C';
      layout();
      manual.select();
    }
  });
  return function refreshTest(d) {
    const running = state.running;
    const hasRows = !running && state.rows.length > 0;
    help.hidden = running || hasRows;
    progress.hidden = phase.hidden = population.hidden = !running;
    table.hidden = copy.hidden = warnings.hidden = !hasRows;
    action.disabled = !running && (!d.connected || d.fault);
    action.textContent = running ? 'Przerwij test' : hasRows ? 'Powtórz test' : 'Rozpocznij test';
    info.hidden = !running && !hasRows && !state.reason && !action.disabled;
    if (running) {
      info.textContent = 'Próba ' + (state.rows.length + 1) + ' / ' + state.total + ' · ' + state.title;
      phase.textContent = state.phase;
      population.textContent =
        state.people === null
          ? 'Wykrywanie postaci…'
          : 'Ostatnio z aurą  ' +
            state.people +
            '  ·  Ty ' +
            state.own +
            '  ·  Inni ' +
            (state.people - state.own) +
            ' · Wzory ' +
            state.patterns;
      progress.value = state.progress;
    } else if (hasRows) {
      info.textContent =
        state.reason ||
        'Ukończone próby  ' + state.rows.filter((item) => item.result).length + ' / ' + state.total;
      if (shown !== state.rows) showRows();
    } else
      info.textContent = state.reason || (d.fault ? 'Sprawdź błąd renderowania.' : 'Oczekiwanie na mapę.');
  };
}
