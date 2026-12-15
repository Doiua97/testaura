const levels = ['Pełne', 'Zrównoważone', 'Oszczędne'];

const ms = (v) => v.toFixed(2).replace('.', ',') + ' ms';
const mib = (v) => (v / 1048576).toFixed(2).replace('.', ',') + ' MiB';
const number = (v) => v.toFixed(1).replace('.', ',');
function delta(result) {
  const n = Math.round((result.on.fps - result.off.fps) * 10) / 10;
  return (n >= 0.05 ? '+' : '') + number(n) + ' FPS';
}
function formatReport(r, version) {
  const values = (title, s) =>
    [
      title + ' • ' + s.frames + ' klatek w ' + number(s.seconds) + ' s',
      number(s.fps) + ' FPS • P95 ' + ms(s.p95) + ' • max ' + ms(s.worst),
      'Klatki ≥50 ms  ' + s.stalls,
    ].join('\n');
  return [
    'Aura Lab ' + version + ' • pomiar mapy A/B',
    values('Bez aur', r.off),
    values('Z aurami', r.on),
    'Różnica  ' + delta(r),
    'Aury na starcie  ' + r.hd + ' HD i ' + r.pixel + ' pikselowych • ' + r.groups + ' wzorów',
    'Liczba aur  ' + (r.min === r.max ? r.min : r.min + '–' + r.max) + ' • tempo  ' + levels[r.level],
    'Skala aur  ' +
      r.context.scale +
      '% • powiększenie mapy  ' +
      Math.round(r.zoom * 100) +
      '% • ramki  ' +
      (r.context.mapLabels ? 'wł.' : 'wył.'),
    'Pamięć na starcie (szacunek)  ' + mib(r.context.total) + ' • bufory  ' + r.context.buffers + ' zest.',
    'JS na klatkę  ' +
      ms(r.on.ms) +
      ' • HD ' +
      ms(r.on.hdMs) +
      ' • pikselowe ' +
      ms(r.on.pixelMs) +
      ' • scena ' +
      ms(r.on.sceneMs),
    r.changed ? 'Skład aur lub tempo zmieniły się podczas próby. Wynik orientacyjny.' : '',
    'Czas JS nie obejmuje pracy GPU.',
  ]
    .filter(Boolean)
    .join('\n');
}
export function diagnostics({ root, el, button, layout, stats, comparison, version, win, setStatus }) {
  const state = comparison.state;
  const pages = [el('div'), el('div'), el('div')],
    [live, memory, test] = pages;
  const fields = {};
  function rows(container, items) {
    for (const [key, name] of Object.entries(items)) {
      const row = el('div', 'metric'),
        value = el('b', '', '—');
      value.dataset.metric = key;
      row.append(el('span', '', name), value);
      container.append(row);
      fields[key] = value;
    }
  }
  rows(live, {
    fps: 'Klatki klienta / s',
    ms: 'Obsługa aur / klatkę',
    drawn: 'Rysowane / wybrane',
    level: 'Tempo innych aur',
    groups: 'Różne aury',
    hdMs: 'HD',
    pixelMs: 'Pikselowe',
    sceneMs: 'Obsługa sceny',
    p95: 'Czas klatki P95',
    worst: 'Najdłuższa klatka',
    stalls: 'Klatki ≥50 ms',
    skipped: 'Poza ekranem',
  });
  live.append(
    el(
      'div',
      'note',
      'P95 oznacza czas, w którym mieści się 95% klatek klienta. Pomiary JS nie obejmują pracy GPU.',
    ),
  );
  rows(memory, {
    total: 'Łącznie · szacunek',
    decoded: 'Grafiki HD',
    hdBytes: 'Bufory HD',
    pixelBytes: 'Pikselowe i obrysy',
    labelBytes: 'Ramki nicków',
    textures: 'Komplety HD w pamięci',
    buffers: 'Zestawy buforów',
    loading: 'Wczytywane',
    errors: 'Błędy zasobów',
  });
  memory.append(
    el(
      'div',
      'note',
      'Szacunek obejmuje zdekodowane grafiki i zachowane bufory Canvas. Nie uwzględnia kopii przeglądarki ani GPU.',
    ),
  );
  const help = el(
    'div',
    'test-help',
    'Stań w miejscu na ok. 24 s. Cztery etapy porównają mapę bez aur i z aurami. Podgląd wróci automatycznie.',
  );
  const info = el('div', 'test-info');
  info.setAttribute('role', 'status');
  const progress = el('progress', 'progress');
  progress.max = 1;
  progress.setAttribute('aria-label', 'Postęp testu');
  const action = button('action primary', 'Rozpocznij test', 'Uruchom lub zatrzymaj test na mapie');
  action.id = 'compare';
  const table = el('div', 'results');
  const copy = button('action', 'Kopiuj wynik', 'Kopiuj pomiar bez danych graczy');
  copy.id = 'copy-result';
  const manual = el('textarea', 'report');
  manual.setAttribute('aria-label', 'Wynik do skopiowania');
  manual.readOnly = true;
  manual.rows = 5;
  manual.hidden = true;
  const note = el('div', 'note', 'Wynik zostaje w tej karcie do kolejnego testu lub odświeżenia gry.');
  test.append(help, info, progress, table, action, copy, manual, note);
  let shown = null;
  function showResult(r) {
    const row = (name, a, b) => {
      table.append(el('span', '', name), el('b', '', String(a)), el('b', '', String(b)));
    };
    table.replaceChildren();
    row('Mapa', 'Bez aur', 'Z aurami');
    for (const [key, name, format] of [
      ['fps', 'FPS', number],
      ['p95', 'P95', ms],
      ['worst', 'Maks.', ms],
      ['stalls', '≥50 ms', String],
    ])
      row(name, format(r.off[key]), format(r.on[key]));
    table.append(
      el('div', 'result-meta', 'Aury na starcie  ·  ' + r.hd + ' HD i ' + r.pixel + ' pikselowych'),
      el('div', 'result-meta', 'JS / klatkę  ·  ' + ms(r.on.ms)),
      el('div', 'result-meta', 'HD ' + ms(r.on.hdMs) + '  ·  Pikselowe ' + ms(r.on.pixelMs)),
    );
    if (r.changed)
      table.append(
        el(
          'div',
          'result-meta warning',
          'Liczba lub rodzaj aur albo tempo uległy zmianie. Wynik jest orientacyjny.',
        ),
      );
    manual.value = formatReport(r, version);
    copy.textContent = 'Kopiuj wynik';
    manual.hidden = true;
    shown = r;
  }
  action.addEventListener('click', () => {
    if (state.running) comparison.cancel();
    else {
      const d = stats();
      if (!ready(d)) {
        refresh();
        return;
      }
      manual.hidden = true;
      comparison.begin({ scale: d.scale, mapLabels: d.mapLabels, buffers: d.buffers, total: totalBytes(d) });
    }
    setStatus();
    layout();
  });
  copy.addEventListener('click', async () => {
    const result = shown;
    try {
      await win.navigator.clipboard.writeText(manual.value);
      if (result === shown) copy.textContent = 'Skopiowano';
    } catch {
      if (result !== shown || state.running) return;
      manual.hidden = false;
      copy.textContent = 'Zaznaczono · skopiuj Ctrl+C';
      layout();
      manual.select();
    }
  });
  function totalBytes(d) {
    return d.decoded + d.hdBytes + d.pixelBytes + d.labelBytes;
  }
  const ready = (d) => d.drawn && d.drawn === d.visible && !d.loading && !d.errors && !d.fault;
  function refreshTest(d) {
    const r = state.result,
      running = state.running;
    help.hidden = Boolean(r) || running;
    progress.hidden = !running;
    table.hidden = copy.hidden = !r;
    action.disabled = !running && !ready(d);
    action.textContent = running ? 'Przerwij test' : r ? 'Powtórz test' : 'Rozpocznij test';
    if (r && shown !== r) showResult(r);
    progress.value = state.progress || 0;
    info.textContent = running
      ? 'Etap ' +
        state.step +
        ' / 4 · ' +
        (state.on ? 'z aurami' : 'bez aur') +
        ' · ' +
        Math.ceil(24 * (1 - state.progress)) +
        ' s'
      : r
        ? 'Różnica po włączeniu  ' + delta(r)
        : state.reason ||
          (action.disabled ? 'Wybierz aurę i poczekaj na jej wczytanie.' : 'Gotowe do pomiaru');
  }
  let section = 0;
  function refresh() {
    if (root.hidden || root.closest('.panel')?.hidden) return;
    const d = stats();
    if (section === 2) {
      refreshTest(d);
      return;
    }
    const values =
      section === 0
        ? {
            fps: number(d.fps),
            ms: ms(d.ms),
            drawn: d.drawn + ' / ' + d.visible,
            groups: d.groups,
            level: levels[d.level],
            skipped: d.skipped,
            hdMs: ms(d.hdMs),
            pixelMs: ms(d.pixelMs),
            sceneMs: ms(d.sceneMs),
            p95: ms(d.p95),
            worst: ms(d.worst),
            stalls: d.stalls,
          }
        : {
            total: mib(totalBytes(d)),
            decoded: mib(d.decoded),
            hdBytes: mib(d.hdBytes),
            pixelBytes: mib(d.pixelBytes),
            labelBytes: mib(d.labelBytes),
            textures: d.textures,
            buffers: d.buffers,
            loading: d.loading,
            errors: d.errors,
          };
    if (section === 0) {
      fields.hdMs.previousElementSibling.textContent = 'HD (' + d.hd + ')';
      fields.pixelMs.previousElementSibling.textContent = 'Pikselowe (' + d.pixel + ')';
      fields.level.classList.toggle('warning', d.level === 2);
      fields.stalls.classList.toggle('warning', d.stalls > 0);
    }
    for (const [key, value] of Object.entries(values)) {
      if (fields[key].textContent !== String(value)) fields[key].textContent = value;
    }
  }
  const nav = el('div', 'diagnostic-nav');
  const buttons = ['Na żywo', 'Pamięć', 'Test A/B'].map((name, i) => {
    const b = button('section-button', name, name);
    b.addEventListener('click', () => {
      if (i !== 2 && state.running) {
        comparison.cancel();
        setStatus();
      }
      select(i);
      refresh();
      layout();
    });
    nav.append(b);
    return b;
  });
  function select(index) {
    section = index;
    pages.forEach((p, i) => {
      p.hidden = i !== section;
      buttons[i].setAttribute('aria-pressed', String(i === section));
    });
  }
  root.append(nav, ...pages);
  select(0);
  return refresh;
}
