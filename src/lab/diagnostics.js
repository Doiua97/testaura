import { benchView } from './bench-view.js';
import { results, ms, mib, number } from './results.js';
const levels = ['Pełne', 'Zrównoważone', 'Oszczędne'];

export function diagnostics({ root, el, button, layout, stats, comparison, bench, version, win, setStatus }) {
  const state = comparison.state;
  const pages = [el('div'), el('div'), el('div'), el('div')],
    [live, memory, test, engine] = pages;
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
    people: 'Z aurą · Ty + inni',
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
    total: 'Grafiki i Canvas',
    geometryBytes: 'Tablice geometrii',

    decoded: 'Grafiki HD',
    hdBytes: 'Bufory HD',
    lightBytes: 'W tym poświaty HD',
    pixelBytes: 'Pikselowe i obrysy',
    labelBytes: 'Ramki nicków',
    textures: 'Wzory HD w pamięci',
    buffers: 'Zestawy buforów',
    loading: 'Wczytywane',
    errors: 'Błędy zasobów',
  });
  memory.append(
    el(
      'div',
      'note',
      'Poświaty są częścią buforów HD. Tablice geometrii liczymy osobno. Bez pozostałych obiektów JS, kopii przeglądarki i GPU.',
    ),
  );
  const refreshTest = results({ el, button, layout, comparison, version, win, setStatus, test });
  const refreshBench = benchView({ el, button, layout, bench, version, win, setStatus, engine });
  function totalBytes(d) {
    return d.decoded + d.hdBytes + d.pixelBytes + d.labelBytes;
  }
  let section = 0;
  function refresh() {
    if (root.hidden || root.closest('.panel')?.hidden) return;
    const d = stats();
    if (section === 3) return refreshBench(d);
    if (section === 2) {
      refreshTest(d);
      return;
    }
    const values =
      section === 0
        ? {
            fps: number(d.fps),
            ms: ms(d.ms),
            drawn: d.painted + ' / ' + d.visible,
            people: d.painted + ' (' + d.own + ' + ' + (d.painted - d.own) + ')',
            groups: d.paintedGroups,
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
            geometryBytes: number(d.geometryBytes / 1024, 1) + ' KiB',
            lightBytes: mib(d.lightBytes),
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
      fields.hdMs.previousElementSibling.textContent = 'HD (' + d.paintedHD + ')';
      fields.pixelMs.previousElementSibling.textContent = 'Pikselowe (' + (d.painted - d.paintedHD) + ')';
      fields.level.classList.toggle('warning', d.level === 2);
      fields.stalls.classList.toggle('warning', d.stalls > 0);
    }
    for (const [key, value] of Object.entries(values)) {
      if (fields[key].textContent !== String(value)) fields[key].textContent = value;
    }
  }
  const nav = el('div', 'diagnostic-nav');
  const buttons = ['Na żywo', 'Pamięć', 'Test A/B', 'Silnik'].map((name, i) => {
    const b = button('section-button', name, name);
    b.addEventListener('click', () => {
      if (i !== 3) bench.cancel();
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
