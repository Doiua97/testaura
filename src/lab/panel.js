import panelCss from './panel.css';
import tabsCss from './tabs.css';
import { tabs } from './tabs.js';
export function createPanel({
  win,
  doc,
  version,
  state,
  save,
  groups,
  catalog,
  refreshNick,
  change,
  resetError,
  shuffle,
  stats,
  comparison,
  bench,
  readStatus,
}) {
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  let ui,
    panel,
    toggle,
    status,
    outlineCheck,
    sizeRow,
    scaleReset,
    scaleInput,
    sizeText,
    select,
    nickCheck,
    retry,
    refreshStats;
  function setStatus() {
    if (!status) return;
    const { text, error } = readStatus();
    status.textContent = text;
    if (retry) retry.hidden = !error;
    refreshStats?.();
  }
  function el(tag, cls = '', text = '') {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }
  function button(cls, text, title) {
    const b = el('button', cls, text);
    b.type = 'button';
    b.title = title;
    return b;
  }
  function bounds(x, y, w, h, vw, vh) {
    return {
      x: Math.round(clamp(x, 0, Math.max(0, vw - w))),
      y: Math.round(clamp(y, 0, Math.max(0, vh - h))),
    };
  }
  function layout(pos = state.pos) {
    if (!ui?.isConnected || state.hidden) return;
    const r = toggle.getBoundingClientRect(),
      vw = win.innerWidth,
      vh = win.innerHeight;
    const p = bounds(pos?.x ?? 14, pos?.y ?? Math.max(0, vh - r.height - 94), r.width, r.height, vw, vh);
    ui.style.left = p.x + 'px';
    ui.style.top = p.y + 'px';
    if (state.open) {
      panel.style.maxWidth = Math.max(80, vw - 8) + 'px';
      panel.style.maxHeight = 'none';
      const up = Math.max(0, p.y - 7),
        down = Math.max(0, vh - p.y - r.height - 7),
        above = up >= panel.scrollHeight || up >= down;
      panel.style.top = above ? 'auto' : 'calc(100% + 7px)';
      panel.style.bottom = above ? 'calc(100% + 7px)' : 'auto';
      panel.style.maxHeight = Math.max(0, above ? up : down) + 'px';
      panel.style.left = Math.min(0, vw - p.x - panel.getBoundingClientRect().width - 4) + 'px';
    }
    return p;
  }
  function setOpen(value, persist = true) {
    if (!value) {
      comparison.cancel();
      bench.cancel();
    }
    state.open = Boolean(value);
    panel.hidden = !state.open;
    toggle.setAttribute('aria-expanded', String(state.open));
    if (state.open) setStatus();
    layout();
    if (persist) save();
  }
  function setHidden(value) {
    if (value) {
      comparison.cancel();
      bench.cancel();
    }
    state.hidden = Boolean(value);
    ui.hidden = state.hidden;
    if (state.hidden) state.open = false;
    panel.hidden = !state.open;
    toggle.setAttribute('aria-expanded', String(state.open));
    layout();
    save();
  }
  function drag(handle) {
    let session = null,
      moved = false;
    const finish = (e) => {
      if (!session || session.id !== e.pointerId) return;
      if (moved) {
        const r = toggle.getBoundingClientRect();
        state.pos = { x: r.left, y: r.top };
        save();
      }
      session = null;
      if (handle.hasPointerCapture?.(e.pointerId)) handle.releasePointerCapture(e.pointerId);
    };
    handle.addEventListener('pointerdown', (e) => {
      moved = false;
      if (
        e.button !== 0 ||
        e.isPrimary === false ||
        (e.target.closest?.('button,input,select') && e.target !== handle)
      )
        return;
      const r = toggle.getBoundingClientRect();
      session = { id: e.pointerId, x: e.clientX, y: e.clientY, left: r.left, top: r.top };
      handle.setPointerCapture?.(e.pointerId);
    });
    handle.addEventListener('pointermove', (e) => {
      if (!session || session.id !== e.pointerId) return;
      const dx = e.clientX - session.x,
        dy = e.clientY - session.y;
      if (!moved && Math.hypot(dx, dy) < 5) return;
      moved = true;
      layout({ x: session.left + dx, y: session.top + dy });
      e.preventDefault();
    });
    for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture'])
      handle.addEventListener(ev, finish);
    return () => {
      const was = moved;
      moved = false;
      return was;
    };
  }
  function setScale(v, persist = false) {
    sizeRow.hidden = catalog.get(state.id)?.kind !== 'pixel' || state.outlineOnly;
    scaleInput.hidden = scaleInput.disabled = sizeRow.hidden;
    if (sizeRow.hidden) return;
    state.scale = clamp(Number(v) || 100, 65, 145);
    sizeText.textContent = 'Wielkość ' + state.scale + '% · baza ' + catalog.get(state.id).baseScale + '%';
    scaleInput.value = String(state.scale);
    if (persist) save();
  }
  function controls() {
    select.value = state.id;
    setScale(state.scale);
    nickCheck.checked = state.nick;
    outlineCheck.disabled = !catalog.has(state.id);
    outlineCheck.checked = state.outlineOnly;
    for (const key of ['silhouette', 'ground', 'atmosphere'])
      ui.shadowRoot.getElementById('aura-' + key).disabled = state.outlineOnly;
    change();
    ui.style.setProperty('--al-accent', catalog.get(state.id)?.c || '#a68a56');
    setStatus();
  }
  function resetPosition() {
    if (!ui) return;
    state.pos = null;
    setHidden(false);
    setOpen(true);
    layout();
    save();
  }
  function build() {
    if (ui?.isConnected) return;
    ui = el('div');
    ui.id = 'doiua-aura-lab';
    ui.style.cssText =
      'position:fixed;left:0;top:0;z-index:2147482000;pointer-events:none;width:max-content;--al-accent:#a68a56;';
    const shadow = ui.attachShadow({ mode: 'open' }),
      style = el('style');
    style.textContent = panelCss + tabsCss;
    panel = el('section', 'panel');
    const head = el('div', 'head');
    head.title = 'Przeciągnij, aby przesunąć panel';
    const title = el('strong', '', 'Aura Lab · ' + version),
      close = button('close', '×', 'Zamknij panel');
    close.setAttribute('aria-label', 'Zamknij panel');
    head.append(title, close);
    const label = el('label', '', 'Aura');
    label.htmlFor = 'aura-select';
    select = el('select');
    select.id = 'aura-select';
    const off = el('option', '', 'Brak aury');
    off.value = 'none';
    select.append(off);
    for (const [name, items] of groups) {
      const group = el('optgroup');
      group.label = name;
      for (const p of items) {
        const opt = el('option', '', p.scene ? p.id.slice(1) + ' · ' + p.name : p.name);
        opt.value = p.id;
        group.append(opt);
      }
      select.append(group);
    }
    sizeRow = el('div', 'size');
    sizeText = el('label');
    sizeText.htmlFor = 'aura-size';
    scaleReset = button('reset', '100%', 'Przywróć rozmiar bazowy aury');
    sizeRow.append(sizeText, scaleReset);
    scaleInput = el('input');
    scaleInput.type = 'range';
    scaleInput.id = 'aura-size';
    scaleInput.min = '65';
    scaleInput.max = '145';
    scaleInput.step = '5';
    const check = (text) => {
      const label = el('label', 'check');
      const input = el('input');
      input.type = 'checkbox';
      label.append(input, doc.createTextNode(text));
      return { label, input };
    };
    const extra = ['silhouette', 'ground', 'atmosphere'].map((key, i) => {
      const item = check(['Sylwetka konturowa', 'Podłoże pod postaciami', 'Atmosfera tylko mojej aury'][i]);
      item.input.id = 'aura-' + key;
      item.input.checked = state[key];
      item.input.addEventListener('change', () => {
        state[key] = item.input.checked;
        save();
        controls();
        layout();
      });
      return item.label;
    });
    const nick = check('Animowany nick, poziom i profesja'),
      outline = check('Sam obrys postaci');
    nickCheck = nick.input;
    outlineCheck = outline.input;
    status = el('div', 'status');
    status.setAttribute('role', 'status');
    const note = el('div', 'note', 'Podgląd lokalny • bez zmian na serwerze');
    const reset = button('reset', 'Przywróć pozycję panelu', 'Przywróć pozycję panelu');
    toggle = button('toggle', '✦ Aury', 'Kliknij, aby otworzyć lub zamknąć. Przeciągnij, aby przesunąć.');
    close.addEventListener('click', () => setOpen(false));
    drag(head);
    const dragged = drag(toggle);
    toggle.addEventListener('click', (e) => {
      if (e.detail !== 0 && dragged()) return;
      setOpen(!state.open);
    });
    reset.addEventListener('click', resetPosition);
    scaleReset.addEventListener('click', () => setScale(100, true));
    select.addEventListener('change', () => {
      state.id = catalog.has(select.value) ? select.value : 'none';
      if (state.id === 'none' || catalog.get(state.id)?.kind === 'contour') state.outlineOnly = false;
      resetError();
      save();
      controls();
      layout();
      refreshNick();
    });
    scaleInput.addEventListener('input', () => setScale(scaleInput.value));
    scaleInput.addEventListener('change', save);
    nickCheck.addEventListener('change', () => {
      state.nick = nickCheck.checked;
      save();
      controls();
      layout();
      refreshNick();
    });
    outlineCheck.addEventListener('change', () => {
      state.outlineOnly = outlineCheck.checked;
      controls();
      layout();
    });
    for (const ev of [
      'click',
      'pointerdown',
      'pointermove',
      'pointerup',
      'pointercancel',
      'mousedown',
      'mouseup',
      'dblclick',
      'contextmenu',
      'wheel',
      'keydown',
      'keyup',
    ])
      shadow.addEventListener(ev, (e) => e.stopPropagation());
    retry = button('action', 'Spróbuj ponownie', 'Ponów wczytywanie efektu');
    retry.addEventListener('click', () => {
      if (state.id === 'none') state.outlineOnly = false;
      resetError();
      change();
      setStatus();
    });
    refreshStats = tabs({
      panel,
      el,
      button,
      head,
      fields: [label, select, sizeRow, scaleInput, outline.label, ...extra, nick.label],
      foot: [status, retry, note, reset],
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
    });
    shadow.append(style, toggle, panel);
    doc.documentElement.append(ui);
    controls();
    ui.hidden = state.hidden;
    setOpen(state.open && !state.hidden, false);
    layout();
  }

  function openMenu() {
    build();
    if (state.hidden) {
      setHidden(false);
      setOpen(true);
    } else setOpen(!state.open);
  }
  return {
    build,
    openMenu,
    toggleHidden() {
      build();
      setHidden(!state.hidden);
    },
    reset() {
      build();
      resetPosition();
    },
    layout: () => layout(),
    setStatus,
    dispose() {
      ui?.remove();
    },
  };
}
