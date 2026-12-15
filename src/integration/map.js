import { createFacing } from '../engine/facing.js';
import { scaleFor, HD_SCALE } from '../engine/layout.js';
import { samples } from '../engine/timing.js';
import { createLabels } from '../engine/labels.js';
import { createCadence } from '../engine/cadence.js';

function visible(e, h) {
  return (
    !!h?.imgLoaded &&
    !h.isHide?.() &&
    !e.rajCharacterHide?.checkHideObject?.(h) &&
    !e.rajMassObjectHide?.checkMassObjectsHide?.(h) &&
    !e.rajCharacterImageChangerManager?.checkHideObject?.(h)
  );
}

function position(h, f) {
  let w = h.fw,
    height = h.fh,
    x = h.getCharacterLeft?.(),
    y = h.getCharacterTop?.();
  if (
    (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(w) || !Number.isFinite(height)) &&
    typeof h.drawIcon === 'function'
  ) {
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
  if (!(w > 0 && height > 0)) return false;
  f.x = Math.round(x + w / 2);
  f.y = Math.round(y + height - 2);
  f.height = height;
  f.order = h.getOrder?.();
  f.rx = h.rx;
  f.ry = h.ry;
  return (
    Number.isFinite(f.x) &&
    Number.isFinite(f.y) &&
    Number.isFinite(f.order) &&
    Number.isFinite(f.rx) &&
    Number.isFinite(f.ry)
  );
}

function isOther(e, h, actors) {
  const id = h?.d?.id ?? h?.getId?.();
  if (!id || !e.others) return false;
  if (typeof e.others.getById === 'function') return e.others.getById(id) === h;
  return actors?.[id] === h || actors?.get?.(id) === h || (Array.isArray(actors) && actors.includes(h));
}

export function createMapAdapter({
  runtime,
  now,
  resolve,
  settings,
  onError,
  comparison,
  testView,
  diagnosticsEnabled = false,
  getCanvas = () => null,
  maxOthers = () => Infinity,
}) {
  let mapKey = null,
    previous = null,
    since = null;
  const slots = [],
    wanted = [],
    seen = new Set(),
    broken = new Set(),
    anchor = {};
  const facing = createFacing();
  const cadence = createCadence(),
    labels = createLabels();
  const sample = samples(),
    cost = { scene: 0, hd: 0, pixel: 0 };
  let slotPeak = 0,
    pruneAt = 0,
    cacheNames = false,
    trial = null;
  let detailed = false,
    measuring = false,
    phase = 0;
  const metrics = {
    ...sample.summary(),
    outlines: { hits: 0, misses: 0 },
    layerDraws: 0,
    generated: 0,
    painted: 0,
    paintedGroups: 0,
    paintedSignature: 0,
    own: 0,
    paintedHD: 0,
    selfDrawn: false,
    names: 0,
    hd: 0,
    pixel: 0,
    signature: 0,
    labelBytes: 0,
    visible: 0,
    drawn: 0,
    groups: 0,
    level: 0,
    skipped: 0,
  };
  function slot() {
    // The map already isolates every draw with save/restore, including errors.
    const f = { hero: null, isolated: true };
    const layer = (kind) => ({
      getOrder() {
        return this.order;
      },
      draw(g) {
        if (!f.hero || broken.has(f.p.id)) return;
        const before = measuring ? now() : 0;
        g.save();
        try {
          if (kind === 'name') {
            f.renderer.drawName(g, f, settings.below);
            if (f.labels) metrics.labelBytes = labels.size();
          } else {
            if (f.scale === 1) g.translate(f.x, f.y);
            else if (g.transform) g.transform(f.scale, 0, 0, f.scale, f.x, f.y);
            else {
              g.translate(f.x, f.y);
              g.scale(f.scale, f.scale);
            }
            if (f.opacity < 1) g.globalAlpha *= f.opacity;
            const fresh = f.renderer.paint(g, f.p, f.t, kind === 'front', f);
            if (detailed) {
              if (fresh) metrics.generated++;
              metrics.layerDraws++;
            }
            // Count an actor once after a successful aura layer. A label alone is not an aura.
            if (!f.painted) {
              f.painted = true;
              metrics.painted++;
              if (!f.group.painted) {
                f.group.painted = true;
                metrics.paintedGroups++;
                if (detailed)
                  metrics.paintedSignature =
                    (metrics.paintedSignature + Math.imul(f.group.phase + 1, f.group.phase + 1)) | 0;
              }
              if (f.self) metrics.own = 1;
              if (f.p.kind === 'hd') metrics.paintedHD++;
            }
          }
        } catch (error) {
          broken.add(f.p.id);
          onError(error, f.p);
        } finally {
          g.restore();
          if (measuring) {
            const dt = now() - before;
            if (f.p.kind === 'hd') cost.hd += dt;
            else cost.pixel += dt;
          }
        }
      },
    });
    return { f, back: layer('back'), front: layer('front'), name: layer('name') };
  }
  function clear() {
    slotPeak = Math.max(slotPeak, metrics.drawn);
    for (let i = 0; i < metrics.drawn; i++) {
      const f = slots[i].f;
      f.hero = f.group = f.renderer = null;
      f.nick = '';
    }
    metrics.paintedGroups = metrics.paintedSignature = metrics.painted = metrics.paintedHD = metrics.own = 0;
    metrics.layerDraws = metrics.generated = 0;
    if (detailed) metrics.outlines.hits = metrics.outlines.misses = 0;
    metrics.names = 0;
    metrics.selfDrawn = false;
    metrics.hd =
      metrics.pixel =
      metrics.signature =
      metrics.visible =
      metrics.drawn =
      metrics.groups =
      metrics.skipped =
        0;
    seen.clear();
    wanted.length = 0;
    cadence.begin();
  }
  function resetClock() {
    sample.reset();
    since = previous = null;
    Object.assign(metrics, sample.summary());
    metrics.level = 0;
    cost.scene = cost.hd = cost.pixel = 0;
    facing.clear();
    cadence.reset();
    labels.clear();
    metrics.labelBytes = 0;
    slotPeak = pruneAt = 0;
    cacheNames = false;
  }
  function reset(keep) {
    comparison?.cancel('Zmieniono mapę lub postać. Powtórz test.');
    clear();
    resetClock();
    slots.length = 0;
    broken.clear();
    trial = null;
    runtime.reset(keep);
    mapKey = null;
  }
  function pause(hero) {
    comparison?.cancel('Ukryto kartę. Powtórz test.');
    clear();
    resetClock();
    trial = null;
    slots.length = 0;
    runtime.suspend(hero ? resolve(hero, true) : undefined);
  }

  function prune(tm) {
    labels.prune();
    runtime.prune?.(tm);
    // Let the largest recent crowd keep its slots for a sweep, release an idle tail.
    const retain = Math.max(slotPeak, metrics.drawn) + 4;
    if (slots.length > retain) slots.length = retain;
    slotPeak = 0;
  }
  function draw(e, tm) {
    const key = e.map?.d?.id ?? e.map;
    const temporary = testView?.();
    detailed = Boolean(
      temporary ||
        comparison?.state.running ||
        (typeof diagnosticsEnabled === 'function' ? diagnosticsEnabled() : diagnosticsEnabled),
    );
    const selected = temporary?.resolve ?? resolve;
    if (mapKey !== null && key !== mapKey) reset(selected(e.hero, true));
    mapKey = key;
    if (!e.map?.getDrawable?.() || e.battle?.getShow?.()) {
      comparison?.cancel('Mapa jest niedostępna lub trwa walka.');
      if (trial) {
        trial = null;
        runtime.setTrial(false);
        resetClock();
      }
      const current = selected(e.hero, true);
      clear();
      if (current) wanted.push(current);
      runtime.request(wanted);
      if (since !== null || metrics.fps) resetClock();
      if (tm >= pruneAt) {
        prune(tm);
        pruneAt = tm + 800;
      }
      return;
    }
    const canvas = getCanvas();
    const zoom = e.zoomManager?.getActualZoom?.() || 1;
    let enabled = true;
    if (comparison?.state.running) {
      enabled = comparison.next(tm, e, canvas, metrics, cost, zoom);
      if (enabled && tm >= pruneAt) {
        prune(tm);
        pruneAt = tm + 800;
      }
      // A test never feeds its hidden stages into normal adaptation or evicts warm assets.
      previous = since = null;
      sample.reset();
    } else {
      if (previous !== null && (tm < previous || tm - previous > 2500)) resetClock();
      if (previous !== null) sample.add(tm - previous, measuring ? cost : null);
      previous = tm;
      since ??= tm;
      if (tm - since >= 800) {
        prune(tm);
        Object.assign(metrics, sample.summary());
        cadence.feedback(metrics.fps, metrics.ms, metrics.p95);
        sample.reset();
        since = tm;
      }
    }
    cost.scene = cost.hd = cost.pixel = 0;
    clear();
    const nextTrial = comparison?.profile ?? null;
    if (nextTrial !== trial) {
      trial = nextTrial;
      runtime.setTrial(Boolean(trial));
      resetClock();
    }
    if (!enabled) return;
    const experiment = trial ?? temporary;
    const view = experiment ?? settings;
    const choose = experiment?.resolve ?? resolve;
    const current = choose(e.hero, true);
    if (current) wanted.push(current);
    const limit = experiment ? (experiment.crowd ? Infinity : 0) : maxOthers();
    if (!current && !limit) {
      runtime.request(wanted);
      labels.clear();
      metrics.labelBytes = 0;
      return;
    }
    const list = e.renderer.getList(),
      length = list.length;
    const hasHero = e.hero && list.includes(e.hero) && position(e.hero, anchor);
    const width = canvas?.width / zoom || Infinity,
      height = canvas?.height / zoom || Infinity;
    const withNames = view.nick && view.mapNick;
    const consider = (h, self) => {
      if (!visible(e, h)) return false;
      const item = slots[metrics.drawn] ?? (slots[metrics.drawn] = slot()),
        f = item.f;
      if (self) Object.assign(f, anchor);
      else if (!position(h, f)) return false;
      const factor = Math.max(0.8, Math.min(1.5, f.height / 48));
      // Retain partially visible rings, ornaments and wide nameplates at the edges.
      const pad = Math.max(136, Math.ceil((126 * factor * Math.max(HD_SCALE, view.scale ?? 100)) / 100) + 20);
      if (
        f.x + pad < 0 ||
        f.x - pad > width ||
        f.y + pad < 0 ||
        f.y - Math.max(pad, f.height + 60) > height
      ) {
        metrics.skipped++;
        return false;
      }
      const p = self ? current : choose(h, false);
      if (!p || broken.has(p.id)) return false;
      f.scale = (factor * scaleFor(p, view.scale)) / 100;
      const distance = hasHero && !self ? Math.sqrt((f.x - anchor.x) ** 2 + (f.y - anchor.y) ** 2) / 32 : 0;
      f.self = self;
      f.facing = p.kind === 'pixel' && settings.directional !== false ? facing.get(h, f.rx, f.ry) : 0;
      f.group = cadence.add(p, distance, self, f);
      metrics.visible++;
      if (!runtime.ready(p)) return true;
      f.painted = false;
      f.outlines = detailed ? metrics.outlines : null;
      f.p = p;
      f.renderer = runtime.renderer(p);
      f.hero = h;
      f.opacity = !self && selfDrawn && distance < 1.25 ? 0.48 + (0.52 * distance) / 1.25 : 1;
      f.nick = withNames && runtime.nameReady?.(p) !== false ? String(h.getNick?.() || h.d?.nick || '') : '';
      if (f.nick) metrics.names++;
      metrics.drawn++;
      if (p.kind === 'hd') metrics.hd++;
      else metrics.pixel++;
      return true;
    };
    let selfDrawn = false;
    if (current && hasHero) {
      consider(e.hero, true);
      metrics.selfDrawn = selfDrawn = metrics.drawn > 0;
    }
    if (limit > 0 && e.others) {
      const actors = typeof e.others.getById === 'function' ? null : e.others.getAll?.();
      let count = 0;
      for (let i = 0; i < length && count < limit; i++) {
        const h = list[i];
        if (h === e.hero || seen.has(h)) continue;
        try {
          if (!isOther(e, h, actors)) continue;
          seen.add(h);
          if (consider(h, false)) count++;
        } catch {
          continue;
        }
      }
    }
    metrics.groups = cadence.active.length;
    metrics.level = cadence.schedule(tm, metrics.visible);
    for (const group of cadence.active) {
      if (group.p !== current) wanted.push(group.p);
      // Order-independent fingerprint of the active preset mix, local to this scene.
      if (detailed) metrics.signature = (metrics.signature + Math.imul(group.phase + 1, group.phase + 1)) | 0;
    }
    runtime.request(wanted, withNames);
    cacheNames = withNames && metrics.drawn >= (cacheNames ? 6 : 8);
    if (!cacheNames && labels.size()) labels.clear();
    metrics.labelBytes = labels.size();
    const order = withNames
      ? e.nightController?.getNightOpacity?.() === 1
        ? (e.renderer.getFullBlackNightDataDrawerWithoutSort?.() ?? 20001)
        : (e.renderer.getHighestOrderWithoutSort?.() ?? 20007)
      : 0;
    for (let i = 0; i < metrics.drawn; i++) {
      const { f, back, front, name } = slots[i];
      f.t = f.group.time;
      f.labels = cacheNames && f.hero !== e.hero ? labels : null;
      f.labelFrame = Math.floor(tm * 0.06);
      back.rx = front.rx = name.rx = f.rx;
      back.ry = front.ry = name.ry = f.ry;
      back.order = f.order - 0.01;
      front.order = f.order + 0.01;
      name.order = order;
      e.renderer.add(back, front);
      if (f.nick && f.hero !== e.hero) e.renderer.add(name);
    }
    if (selfDrawn && slots[0].f.nick) e.renderer.add(slots[0].name);
  }
  return {
    draw(e) {
      const start = now();
      try {
        draw(e, start);
      } finally {
        // One in five frames samples the full crowd cost for adaptation.
        // Five is coprime with all animation periods. Keep frame intervals continuous.
        phase = (phase + 1) % 5;
        measuring = detailed || (phase === 0 && metrics.drawn > Number(metrics.selfDrawn));
        cost.scene = measuring ? now() - start : 0;
      }
    },
    clear,
    pause,
    reset,
    metrics,
    retry() {
      broken.clear();
      runtime.retry();
    },
  };
}
