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
    pixelMs: 'Pikselowe',
    skyMs: 'Atmosfera mapy',
    sceneMs: 'Obsługa sceny',
    p95: 'Czas klatki P95',
    p99: 'Czas klatki P99',
    deviation: 'Odchylenie czasu klatki',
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
    total: 'Canvas i geometria',
    geometryBytes: 'Tablice geometrii',
    motion: 'Ruch · postacie / atlasy / KiB',

    pixelBytes: 'Wszystkie płótna',
    mapBytes: 'W tym kontury i mapa',
    buffers: 'Zestawy buforów',
    loading: 'Wczytywane',
    errors: 'Błędy zasobów',
  });
  memory.append(
    el(
      'div',
      'note',
      'Tablice geometrii liczymy osobno. Bez pozostałych obiektów JS, kopii przeglądarki i GPU.',
    ),
  );
  const refreshTest = results({ el, button, layout, comparison, version, win, setStatus, test });
  const refreshBench = benchView({ el, button, layout, bench, version, win, setStatus, engine });
  function totalBytes(d) {
    return d.pixelBytes + d.geometryBytes;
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
            pixelMs: ms(d.pixelMs),
            skyMs: (d.skyId ?? '—') + ' · ' + ms(d.skyMs),
            sceneMs: ms(d.sceneMs),
            p95: ms(d.p95),
            p99: ms(d.p99 ?? 0),
            deviation: ms(d.deviation ?? 0),
            worst: ms(d.worst),
            stalls: d.stalls,
          }
        : {
            total: mib(totalBytes(d)),
            motion:
              (d.motionActors ?? 0) +
              ' / ' +
              (d.motionAtlases ?? 0) +
              ' / ' +
              number((d.motionBytes ?? 0) / 1024, 1),
            geometryBytes: number(d.geometryBytes / 1024, 1) + ' KiB',
            pixelBytes: mib(d.pixelBytes),
            mapBytes: mib(d.mapBytes ?? 0),
            buffers: d.buffers,
            loading: d.loading,
            errors: d.errors,
          };
    if (section === 0) {
      fields.pixelMs.previousElementSibling.textContent = 'Pikselowe (' + d.painted + ')';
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
