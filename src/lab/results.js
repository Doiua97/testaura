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
    ' FPS • 1% low ' +
    number(s.low) +
    ' FPS • P95 ' +
    ms(s.p95) +
    ' • P99 ' +
    ms(s.p99 ?? 0) +
    ' • odch. ' +
    ms(s.deviation ?? 0) +
    ' • ≥33,33 ms ' +
    (s.slow ?? 0) +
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
      (c.synthetic ? 'Symulacja +9 • ' : '') +
        c.hero +
        (c.baseScale == null
          ? ' • skala ' + c.scale + '%'
          : ' • suwak ' + c.scale + '% • baza ' + c.baseScale + '% • skala własnej aury ' +
            String(Math.round(c.scale * c.baseScale) / 100).replace('.', ',') + '%') +
        ' • mapa ' +
        Math.round(r.zoom * 100) +
        '%',
      'Canvas ' + (c.width ?? '–') + '×' + (c.height ?? '–') + ' • DPR ' + c.dpr,
      'Start  pikselowe ' + r.pixel + ' • wzory ' + r.groups + ' • tempo ' + levels[r.level],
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
        ' • pikselowe ' +
        ms(a.pixelMs) +
        ' • atmosfera ' +
        ms(a.skyMs ?? 0) +
        ' • scena ' +
        ms(a.sceneMs),
      'Δ P95 ' +
        ms(a.p95 - r.off.p95) +
        ' • Δ P99 ' +
        ms(a.p99 - r.off.p99) +
        ' • JS P95 / P99 / maks. ' +
        [a.js95, a.js99, a.jsMax].map((x) => ms(x ?? 0)).join(' / '),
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
      'Pamięć na starcie (szacunek)  ' + mib(c.total) + ' • zestawy ' + c.buffers,
      'Bufory Canvas  średnio ' + mib(r.memory.average) + ' • maks. ' + mib(r.memory.peak),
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
  const intro = el('div');
  help.append(
    el('strong', '', '6 automatycznych prób'),
    intro,
    el('div', '', '4   Sam obrys sylwetki'),
    el('div', '', '5–6   Grupa z różnymi aurami i z jednym wzorem'),
    el(
      'div',
      'note',
      'Możesz chodzić po tej samej mapie. Zostaw panel otwarty na ok. 2 min 35 s. Gdy jesteś sam, dodamy 9 symulowanych aur.',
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
        if (r.context.synthetic) notes.add('Grupa symulowana • 9 dodatkowych aur.');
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
    if (!help.hidden)
      intro.textContent = comparison.contour
        ? '1–3   Sylwetka, dodanie podłoża, pełna atmosfera'
        : '1–3   Własna aura w skali 65%, 100% i 145%';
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
