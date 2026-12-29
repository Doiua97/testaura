import { immersion, waterOpacity } from '../engine/outfit.js';
import { createPlayers } from './players.js';
import { paintMotion, paintReaction } from '../engine/dynamics.js';
import { createPoseClock } from '../engine/motion.js';
import { createFacing } from '../engine/facing.js';
import { spriteCell } from '../engine/layout.js';
import { samples } from '../engine/timing.js';
import { createCadence } from '../engine/cadence.js';

function shown(e, h) {
  return (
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
  w ??= spriteCell.width;
  height ??= spriteCell.height;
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
  const players = createPlayers(runtime, (h) => {
    if (maxOthers() !== Infinity || settings.outlineOnly || !h.imgLoaded || trial || testView?.()) return;
    const preset = resolve(h, false);
    if (preset && runtime.ready(preset)) runtime.anticipateActor?.(h, preset);
  });
  let approaches = new WeakMap();
  let mapKey = null,
    previous = null,
    since = null;
  const slots = [],
    wanted = [],
    seen = new Set(),
    broken = new Set(),
    anchor = {};
  const facing = createFacing(), poses = createPoseClock();
  const cadence = createCadence();
  const sample = samples(),
    cost = { scene: 0, pixel: 0, sky: 0 };
  let slotPeak = 0,
    pruneAt = 0,
    trial = null;
  let detailed = false,
    measuring = false,
    phase = 0;
  const metrics = {
    ...sample.summary(),
    outlines: {
      reads: 0,
      tints: 0,
      shared: 0,
      hits: 0,
      misses: 0,
      evicted: 0,
      returns: 0,
      denied: 0,
      grown: 0,
    },
    layerDraws: 0,
    generated: 0,
    painted: 0,
    paintedGroups: 0,
    paintedSignature: 0,
    own: 0,
    selfDrawn: false,
    pixel: 0,
    signature: 0,
    visible: 0,
    drawn: 0,
    groups: 0,
    level: 0,
    skipped: 0,
  };
  // The viewport follows the local assignment, independently of sprite culling.
  let dynamics, ownMotion;
  let theme = null,
    skyTime = 0,
    skyFailed = false;
  const sky = {
    getAlwaysDraw: () => true,
    getOrder() {
      return this.order;
    },
    draw(g) {
      if (!theme || skyFailed) return;
      const before = measuring ? now() : 0;
      g.save();
      try {
        const scale = g.getTransform?.();
        const w = g.canvas.width / (scale?.a || 1),
          h = g.canvas.height / (scale?.d || 1);
        if (ownMotion) {
          g.save();
          try {
            runtime.renderer(theme).sky(g, theme, skyTime, w, h);
          } finally {
            g.restore();
          }
          paintReaction(g, ownMotion, w, h);
        } else runtime.renderer(theme).sky(g, theme, skyTime, w, h);
        metrics.skies++;
      } catch (error) {
        skyFailed = true;
        onError(error, theme);
      } finally {
        g.restore();
        if (measuring) cost.sky += now() - before;
      }
    },
  };
  function slot() {
    // The map already isolates every draw with save/restore, including errors.
    const f = { hero: null, isolated: true };
    const layer = (kind) => ({
      foreground: kind === 'front' || kind === 'over',
      getOrder() {
        return this.order;
      },
      draw(g) {
        if (!f.hero || broken.has(f.p.id)) return;
        const before = measuring ? now() : 0;
        let fresh;
        g.save();
        try {
          const y = f.y + f.sink;
          if (f.scale === 1) g.translate(f.x, y);
          else if (g.transform) g.transform(f.scale, 0, 0, f.scale, f.x, y);
          else {
            g.translate(f.x, y);
            g.scale(f.scale, f.scale);
          }
          if (f.opacity < 1) g.globalAlpha *= f.opacity;
          // The floor follows the feet below the waterline, even on a faded player.
          if (kind === 'ground' && f.submerged) g.globalAlpha *= waterOpacity;
          if (kind === 'over') {
            paintMotion(g, f, kind);
            if (detailed) metrics.layerDraws++;
            return;
          }
          if (f.motion) g.save();
          try {
            fresh =
              kind === 'ground'
                ? f.renderer.ground(g, f.p, f.t, f)
                : f.renderer.paint(g, f.p, f.t, kind === 'front', f);
          } finally {
            if (f.motion) g.restore();
          }
          if (f.motion) paintMotion(g, f, kind);
          if (fresh === null) return;
          if (detailed) {
            if (fresh) metrics.generated++;
            metrics.layerDraws++;
          }
          // Count an actor once after a successful aura layer.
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
          }
        } catch (error) {
          broken.add(f.p.id);
          onError(error, f.p);
        } finally {
          g.restore();
          if (measuring) {
            const dt = now() - before;
            cost.pixel += dt;
            if (fresh && dt > 0) f.group.sampleMs += dt;
          }
        }
      },
    });
    return {
      f,
      back: layer('back'),
      front: layer('front'),
      ground: layer('ground'),
      layer,
    };
  }
  function clear() {
    slotPeak = Math.max(slotPeak, metrics.drawn);
    for (let i = 0; i < metrics.drawn; i++) {
      const f = slots[i].f;
      f.action = f.motion = f.prepared = f.hero = f.group = f.renderer = null;
    }
    metrics.paintedGroups = metrics.paintedSignature = metrics.painted = metrics.own = 0;
    metrics.layerDraws = metrics.generated = 0;
    if (detailed) {
      const o = metrics.outlines;
      o.reads = o.tints = o.shared = o.hits = o.misses = o.evicted = o.returns = o.denied = o.grown = 0;
    }
    metrics.selfDrawn = false;
    metrics.pixel =
      metrics.signature =
      metrics.visible =
      metrics.drawn =
      metrics.groups =
      metrics.skipped =
        0;
    ownMotion = null;
    theme = null;
    metrics.skies = 0;
    metrics.skyId = null;
    seen.clear();
    wanted.length = 0;
    cadence.begin();
  }
  function resetClock() {
    sample.reset();
    since = previous = null;
    Object.assign(metrics, sample.summary());
    metrics.level = 0;
    cost.scene = cost.pixel = cost.sky = 0;
    dynamics?.clear();
    dynamics = null;
    facing.clear();
    poses.clear();
    approaches = new WeakMap();
    cadence.reset();
    slotPeak = pruneAt = 0;
  }
  function reset(keep) {
    comparison?.cancel('Zmieniono mapę lub postać. Powtórz test.');
    clear();
    resetClock();
    slots.length = 0;
    broken.clear();
    skyFailed = false;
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
        cadence.feedback(metrics.fps, metrics.ms, metrics.p95, metrics.deviation);
        sample.reset();
        since = tm;
      }
    }
    cost.scene = cost.pixel = cost.sky = 0;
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
      return;
    }
    const list = e.renderer.getList(),
      length = list.length;
    const hasHero = e.hero && list.includes(e.hero) && position(e.hero, anchor);
    const width = canvas?.width / zoom || Infinity,
      height = canvas?.height / zoom || Infinity;
    const selfShown = current && e.hero && shown(e, e.hero);
    let classicCount = 0;
    const consider = (h, self, virtual = false) => {
      if (!virtual && (!h?.imgLoaded || !(self ? selfShown : shown(e, h)))) return false;
      const item = slots[metrics.drawn] ?? (slots[metrics.drawn] = slot()),
        f = item.f;
      if (self) Object.assign(f, anchor);
      else if (!position(h, f)) return false;
      const factor = Math.max(0.8, Math.min(1.5, f.height / spriteCell.height));
      // Retain partially visible rings and ornaments at the edges.
      const p = self ? current : choose(h, false);
      if (!p || broken.has(p.id)) return false;
      const pad =
        p.kind === 'contour'
          ? Math.ceil(180 * factor) + 20
          : Math.max(136, Math.ceil((126 * factor * (view.scale ?? 85)) / 100) + 20);
      if (
        f.x + pad < 0 ||
        f.x - pad > width ||
        f.y + pad < 0 ||
        f.y - Math.max(pad, f.height + 60) > height
      ) {
        // Warm an approaching pattern only from an already loaded module.
        // This path neither changes visibility nor requests an off-screen module.
        if (!self && !experiment && !view.outlineOnly && !p.outlineOnly && runtime.anticipate) {
          const gap = Math.max(
            -f.x - pad,
            f.x - pad - width,
            -f.y - pad,
            f.y - Math.max(pad, f.height + 60) - height,
          );
          if (gap > 96) approaches.delete(h);
          else if (runtime.ready(p)) {
            const entry = approaches.get(h);
            if (!entry || entry.p !== p) approaches.set(h, { p, gap, done: false });
            else {
              if (!entry.done && gap < entry.gap) {
                entry.done = true;
                if (runtime.renderer(p)?.has?.(p.id) === false) runtime.anticipate([p], false);
                runtime.anticipateActor?.(h, p);
              }
              entry.gap = gap;
            }
          }
        }
        metrics.skipped++;
        return false;
      }
      if (!self && !experiment) {
        approaches.delete(h);
        runtime.arrived?.(h);
      }
      f.outlineOnly = !!(p.outlineOnly || view.outlineOnly);
      f.ground = view.ground !== false;
      f.underlay = false;
      f.silhouette = view.silhouette !== false;
      f.scale = f.outlineOnly ? 1 : p.kind === 'contour' ? factor : (factor * (view.scale ?? 85)) / 100;
      const distance = hasHero && !self ? Math.sqrt((f.x - anchor.x) ** 2 + (f.y - anchor.y) ** 2) / 32 : 0;
      immersion(e.map, h, f);
      f.self = self;
      f.facing = !f.outlineOnly && settings.directional !== false ? facing.get(h, f.rx, f.ry) : 0;
      f.group = cadence.add(p, distance, self, f);
      metrics.visible++;
      if (!runtime.ready(p)) return true;
      f.painted = false;
      f.outlines = detailed ? metrics.outlines : null;
      f.p = p;
      f.renderer = runtime.renderer(p);
      f.hero = h;
      f.opacity = !self && selfDrawn && distance < 1.25 ? 0.48 + (0.52 * distance) / 1.25 : 1;
      if (Number.isFinite(h.warShadowOpacity)) f.opacity *= Math.max(0, Math.min(1, h.warShadowOpacity));
      if (!f.outlineOnly && p.kind === 'pixel') classicCount++;
      metrics.drawn++;
      metrics.pixel++;
      return true;
    };
    let selfDrawn = false;
    if (current && hasHero) {
      consider(e.hero, true);
      metrics.selfDrawn = selfDrawn = metrics.drawn > 0;
    }
    if (trial?.virtual && hasHero) {
      for (const h of trial.virtual.place(Math.floor((tm - trial.origin) * 0.06), width, height)) {
        h.rx = anchor.rx + (h.x - anchor.x) / 32;
        h.ry = anchor.ry + (h.y - anchor.y) / 32;
        consider(h, false, true);
      }
    } else if (limit > 0 && e.others) {
      const actors = typeof e.others.getById === 'function' ? null : e.others.getAll?.();
      let count = 0;
      for (let i = 0; i < length && count < limit; i++) {
        const h = list[i];
        if (h === e.hero || seen.has(h)) continue;
        try {
          if (!players.has(e, h, actors)) continue;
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
    runtime.request(wanted);
    poses.begin();
    let staged;
    const terrain = e.map.getOrder?.() ?? 0;
    for (let i = 0; i < metrics.drawn; i++) {
      const { f, back, front, ground } = slots[i];
      f.t = f.group.time;
      if (f.p.art && !f.outlineOnly) poses.track(f, tm);
      const fx = f.p.effects;
      if (fx && !f.outlineOnly && runtime.dynamics) {
        const body = view.silhouette !== false;
        const sky = f.self && view.atmosphere !== false && fx.atmosphere;
        if (
          sky ||
          (f.ground && (fx.trail || fx.stages)) ||
          (body && (fx.stages || fx.inertia || fx.orbit || fx.companion || fx.transform))
        ) {
          if (!dynamics) {
            dynamics = runtime.dynamics();
            dynamics.begin();
          }
          f.motion = dynamics.track(f, tm, body, Boolean(sky));
          if (sky) ownMotion = f;
        }
      }
      back.rx = front.rx = f.rx;
      back.ry = front.ry = f.ry;
      back.order = f.order - 0.01;
      front.order = f.order + 0.01;
      if (f.p.kind === 'contour' && !f.outlineOnly) {
        // Ground under the actors, ornament and alpha outline immediately behind the wearer.
        // NI sorts the opaque terrain at 0 and its first markers at 0.09.
        back.order = terrain + 0.02;
        front.order = f.order - 0.005;
        if (view.silhouette !== false && f.renderer.stage) {
          staged = f.renderer;
          staged.stage(f.hero);
        }
        if (f.ground && view.silhouette !== false) e.renderer.add(back, front);
        else if (f.ground) e.renderer.add(back);
        else if (view.silhouette !== false) e.renderer.add(front);
        if (f.motion && fx.orbit && view.silhouette !== false) {
          const over = (slots[i].near ??= slots[i].layer('over'));
          over.motionOverlay = true;
          over.rx = f.rx;
          over.ry = f.ry;
          over.order = f.order + 0.01;
          e.renderer.add(over);
        }
      } else if (f.outlineOnly) e.renderer.add(back);
      else {
        if (f.ground && f.renderer.ground) {
          ground.rx = f.rx;
          ground.ry = f.ry;
          ground.order = terrain + 0.02;
          e.renderer.add(ground);
        }
        if (view.silhouette === false) continue;
        f.unscaled = zoom === 1;
        f.pack = classicCount >= 16;
        // Unknown dynamic drawIcon sources stay on the live path.
        if (f.pack && !f.p.art && f.renderer.stageClassic && (f.hero.img || f.hero.sprite)) f.renderer.stageClassic(f);
        e.renderer.add(back, front);
      }
    }
    if (staged) {
      const stats = detailed ? metrics.outlines : null;
      const mark = stats?.timer?.now();
      staged.batch(stats);
      if (mark !== undefined) stats.timer.batch = stats.timer.now() - mark;
    }
    if (
      selfShown &&
      !current.outlineOnly &&
      !view.outlineOnly &&
      view.atmosphere !== false &&
      !skyFailed &&
      !broken.has(current.id) &&
      runtime.ready(current) &&
      runtime.renderer(current)?.sky
    ) {
      theme = current;
      skyTime = tm / 1000;
      metrics.skyId = current.id;
      sky.rx = e.hero.rx ?? 0;
      sky.ry = e.hero.ry ?? 0;
      // Atmosphere belongs behind the floor, actors, names and map markers.
      sky.order = terrain + 0.01;
      e.renderer.add(sky);
    }
  }
  return {
    connectPlayers: players.connect,
    disconnectPlayers: players.disconnect,
    draw(e) {
      const start = now();
      dynamics?.begin();
      try {
        draw(e, start);
      } finally {
        if (dynamics && !dynamics.finish()) dynamics = null;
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
      skyFailed = false;
      runtime.retry();
    },
  };
}
