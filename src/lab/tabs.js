export function tabs({ panel, el, button, head, fields, foot, state, layout, shuffle, change, stats }) {
  const wrap = el('div', 'tabs');
  const aura = el('div'),
    sim = el('div'),
    diag = el('div');
  aura.append(...fields);
  const check = el('input');
  check.type = 'checkbox';
  check.id = 'simulate';
  const label = el('label', 'check');
  label.htmlFor = check.id;
  label.append(check, el('span', '', 'Symuluj aury innych graczy'));
  const controls = el('fieldset', 'sim-controls');
  const range = el('input');
  range.type = 'range';
  range.min = '1';
  range.max = '32';
  range.value = '8';
  range.id = 'limit';
  const count = el('label');
  count.htmlFor = range.id;
  const mode = el('select');
  mode.id = 'sim-mode';
  const which = el('label', '', 'Dobór aur');
  which.htmlFor = mode.id;
  for (const [key, text] of [
    ['mixed', 'Losowe • wszystkie'],
    ['pixel', 'Losowe • pikselowe'],
    ['hd', 'Losowe • HD'],
    ['same', 'Taka jak moja'],
  ]) {
    const opt = el('option', '', text);
    opt.value = key;
    mode.append(opt);
  }
  const random = button('action', 'Losuj ponownie', 'Zmień lokalne przypisania');
  const update = () => {
    state.others = check.checked ? Number(range.value) : 0;
    state.mode = mode.value;
    controls.disabled = !check.checked;
    count.textContent = 'Limit innych graczy: ' + range.value;
    random.disabled = state.mode === 'same';
  };
  const apply = () => {
    update();
    change();
  };
  check.addEventListener('change', apply);
  range.addEventListener('input', apply);
  mode.addEventListener('change', apply);
  random.addEventListener('click', () => {
    shuffle();
    change();
  });
  controls.append(which, mode, count, range, random);
  sim.append(
    label,
    controls,
    el('div', 'note', 'Tylko na Twoim ekranie. Po odświeżeniu gry symulacja jest wyłączona.'),
  );
  update();
  const fieldsByKey = {};
  for (const [key, name] of Object.entries({
    fps: 'Klatki klienta / s',
    ms: 'Obsługa aur / klatkę',
    drawn: 'Rysowane / wybrane',
    textures: 'Komplety HD w pamięci',
    decoded: 'Grafiki HD (szacunek)',
    buffers: 'Zestawy buforów',
    loading: 'Wczytywane',
    errors: 'Błędy zasobów',
  })) {
    const row = el('div', 'metric'),
      value = el('b', '', '—');
    row.append(el('span', '', name), value);
    diag.append(row);
    fieldsByKey[key] = value;
  }
  diag.append(
    el(
      'div',
      'note',
      'Czas CPU obejmuje obsługę rysowania w JS. Rozmiar HD to szacunek samych tekstur po dekodowaniu.',
    ),
  );
  function refresh() {
    if (diag.hidden || panel.hidden) return;
    const data = stats();
    const values = {
      ...data,
      ms: data.ms.toFixed(2) + ' ms',
      drawn: data.drawn + ' / ' + data.visible,
      decoded: (data.decoded / 1048576).toFixed(2) + ' MiB',
    };
    for (const [key, field] of Object.entries(fieldsByKey)) field.textContent = String(values[key]);
  }
  const pages = [aura, sim, diag];
  const buttons = ['Aury', 'Symulacja', 'Diagnostyka'].map((name, index) => {
    const b = button('tab', name, name);
    b.addEventListener('click', () => {
      activate(index);
      layout();
    });
    wrap.append(b);
    return b;
  });
  function activate(index) {
    pages.forEach((p, i) => {
      p.hidden = i !== index;
      buttons[i].setAttribute('aria-pressed', String(i === index));
    });
    refresh();
  }
  panel.append(head, wrap, ...pages, ...foot);
  activate(0);
  return refresh;
}
