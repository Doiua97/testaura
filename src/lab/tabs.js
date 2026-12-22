import { contours } from '../auras/contours.js';
import { diagnostics } from './diagnostics.js';
export function tabs({
  panel,
  el,
  button,
  head,
  fields,
  foot,
  state,
  layout,
  shuffle,
  change,
  stats,
  comparison,
  bench,
  version,
  win,
  setStatus,
}) {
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
  range.max = '201';
  range.value = range.max;
  range.id = 'limit';
  const count = el('label');
  count.htmlFor = range.id;
  const mode = el('select');
  mode.id = 'sim-mode';
  const which = el('label', '', 'Dobór aur');
  which.htmlFor = mode.id;
  for (const [key, text] of [
    ['pixel', 'Losowe • pikselowe'],
    ['contour', 'Losowe • konturowe'],
    ['mixed', 'Losowe • wszystkie'],
    ['same', 'Taka jak moja'],
  ]) {
    if (!contours.length && (key === 'contour' || key === 'mixed')) continue;
    const opt = el('option', '', text);
    opt.value = key;
    mode.append(opt);
  }
  const random = button('action', 'Losuj ponownie', 'Zmień lokalne przypisania');
  const update = () => {
    const all = range.value === range.max;
    state.others = check.checked ? (all ? Infinity : Number(range.value)) : 0;
    state.mode = mode.value;
    controls.disabled = !check.checked;
    count.textContent = all ? 'Wszyscy widoczni gracze' : 'Limit innych graczy: ' + range.value;
    range.setAttribute('aria-valuetext', count.textContent);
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
  const refresh = diagnostics({
    root: diag,
    el,
    button,
    layout,
    stats,
    comparison,
    bench,
    version,
    win,
    setStatus,
  });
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
    state.diagnostics = index === 2;
    if (index !== 2) bench.cancel();
    if (index !== 2 && comparison.state.running) {
      comparison.cancel();
      setStatus();
    }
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
