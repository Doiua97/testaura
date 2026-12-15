function visible(e, h) {
  return (
    !!h?.imgLoaded &&
    !h.isHide?.() &&
    !e.rajCharacterHide?.checkHideObject?.(h) &&
    !e.rajMassObjectHide?.checkMassObjectsHide?.(h) &&
    !e.rajCharacterImageChangerManager?.checkHideObject?.(h)
  );
}
function position(h) {
  let w = h.fw,
    height = h.fh,
    x = h.getCharacterLeft?.(),
    y = h.getCharacterTop?.();
  if (![x, y, w, height].every(Number.isFinite) && typeof h.drawIcon === 'function') {
    let best = 0;
    h.drawIcon(
      {
        globalAlpha: 1,
        save() {},
        restore() {},
        fillRect() {},
        strokeRect() {},
        fillText() {},
        drawImage(img, sx, sy, sw, sh, dx, dy, dw, dh) {
          if (arguments.length === 9 && sh > best) {
            best = sh;
            x = dx;
            y = dy;
            w = dw;
            height = dh;
          }
        },
      },
      true,
    );
  }
  const order = h.getOrder?.(),
    rx = h.rx,
    ry = h.ry;
  if (![x, y, w, height, order, rx, ry].every(Number.isFinite) || w <= 0 || height <= 0) return null;
  return { x: Math.round(x + w / 2), y: Math.round(y + height - 2), height, order, rx, ry };
}
function isOther(e, h) {
  const id = h?.d?.id ?? h?.getId?.();
  if (!id || !e.others) return false;
  if (typeof e.others.getById === 'function') return e.others.getById(id) === h;
  const actors = e.others.getAll?.();
  return actors?.[id] === h || actors?.get?.(id) === h || (Array.isArray(actors) && actors.includes(h));
}

// The host supplies the selection policy. Only actors present in the native render list qualify.
export function createMapAdapter({ runtime, now, resolve, settings, onError }) {
  let slots = [],
    mapKey = null,
    metrics = { fps: 0, ms: 0, visible: 0, drawn: 0 },
    elapsed = 0,
    frames = 0,
    since = 0;
  const broken = new Set();
  function timeJob(job) {
    const before = now();
    try {
      return job();
    } finally {
      elapsed += now() - before;
    }
  }
  function slot() {
    const item = { frame: null };
    const layer = (kind) => ({
      getOrder() {
        return this.order;
      },
      draw(g) {
        const f = item.frame;
        if (!f || broken.has(f.p.id)) return;
        const r = runtime.renderer(f.p);
        if (!r) return;
        timeJob(() => {
          g.save();
          try {
            if (kind === 'name') r.drawName(g, f, settings.below);
            else {
              g.translate(f.x, f.y);
              g.scale(f.scale, f.scale);
              r.paint(g, f.p, f.t, kind === 'front', f);
            }
          } catch (error) {
            broken.add(f.p.id);
            onError(error, f.p);
          } finally {
            g.restore();
          }
        });
      },
    });
    Object.assign(item, { back: layer('back'), front: layer('front'), name: layer('name') });
    return item;
  }
  function clear() {
    for (const item of slots) item.frame = null;
    metrics.visible = metrics.drawn = 0;
  }
  function reset(keep) {
    clear();
    slots = [];
    broken.clear();
    runtime.reset(keep);
    mapKey = null;
    frames = elapsed = since = metrics.fps = metrics.ms = 0;
  }
  function draw(e) {
    clear();
    const current = resolve(e.hero, true);
    const key = e.map?.d?.id ?? e.map;
    if (mapKey !== null && key !== mapKey) reset(current);
    mapKey = key;
    const tm = now();
    if (!since) since = tm;
    if (tm - since >= 750) {
      metrics.fps = Math.round((frames * 1000) / (tm - since));
      metrics.ms = elapsed / Math.max(1, frames);
      since = tm;
      frames = elapsed = 0;
    }
    frames++;
    const wanted = current ? [current] : [];
    if (!e.map?.getDrawable?.() || e.battle?.getShow?.()) {
      runtime.request(wanted);
      return;
    }
    const list = e.renderer.getList();
    const listLength = list.length;
    const consider = (h, p) => {
      if (!p || broken.has(p.id) || !visible(e, h)) return false;
      const pos = position(h);
      if (!pos) return false;
      if (h !== e.hero) wanted.push(p);
      metrics.visible++;
      if (!runtime.ready(p)) return true;
      const i = metrics.drawn++,
        item = slots[i] ?? (slots[i] = slot());
      const nick = String(h.getNick?.() || h.d?.nick || '');
      item.frame = {
        ...pos,
        hero: h,
        p,
        t: tm / 1000,
        scale: (Math.max(0.8, Math.min(1.5, pos.height / 48)) * settings.scale) / 100,
        nick,
      };
      for (const l of [item.back, item.front, item.name]) {
        l.rx = pos.rx;
        l.ry = pos.ry;
      }
      item.back.order = pos.order - 0.01;
      item.front.order = pos.order + 0.01;
      item.name.order =
        e.nightController?.getNightOpacity?.() === 1
          ? (e.renderer.getFullBlackNightDataDrawerWithoutSort?.() ?? 20001)
          : (e.renderer.getHighestOrderWithoutSort?.() ?? 20007);
      e.renderer.add(item.back, item.front);
      if (settings.nick && settings.mapNick && nick) e.renderer.add(item.name);
      return true;
    };
    if (e.hero && list.includes(e.hero)) consider(e.hero, current);
    if (settings.others > 0) {
      let count = 0;
      const seen = new Set();
      for (let index = 0; index < listLength && count < settings.others; index++) {
        const h = list[index];
        if (h === e.hero || seen.has(h)) continue;
        try {
          if (!isOther(e, h)) continue;
          seen.add(h);
          if (consider(h, resolve(h, false))) count++;
        } catch {
          continue;
        }
      }
    }
    runtime.request(wanted);
  }
  return {
    draw: (e) => timeJob(() => draw(e)),
    clear,
    reset,
    metrics,
    retry() {
      broken.clear();
      runtime.retry();
    },
  };
}
