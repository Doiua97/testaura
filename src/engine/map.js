import { recipes } from '../auras/contours.js';
import { createSilhouettes } from './silhouette.js';
import { createPool } from './pool.js';
import { createOutlines } from './outlines.js';
import { surface, observe } from './surface.js';
import { updateLayer } from './frame.js';
import { createArt } from '../effects/map/art.js';
import { createSky } from '../effects/map/sky.js';

export function createMapRenderer(reserve) {
  const art = createArt(recipes),
    sky = createSky(art, recipes);
  const pool = createPool(6, 1024 * 1024);
  const buffer = (w, h) => surface(w, h).getContext('2d');
  const shapes = createSilhouettes();
  const outlines = createOutlines(buffer, reserve, shapes);
  function overlay() {
    return {
      g: buffer(96, 100),
      style: {
        tick: 0,
        width: new Float32Array(256),
        band(palette, span, lum = 0.43) {
          this.palette = palette;
          this.lum = lum;
          // Preserve the mean radius and animation phase. Remove independent
          // per-pixel jitter and soften the highest angular frequencies.
          const bias = (span(0, 0, 0, 1) - span(0, 0, 0, 0)) / 2;
          let mean = 0;
          for (let i = 0; i < 256; i++) {
            const value = span(i / 256, 0, 0, 0) + bias;
            this.width[i] = value;
            mean += value;
          }
          mean /= 256;
          for (let i = 0; i < 256; i++)
            this.width[i] = Math.round(16 * (mean + 0.62 * (this.width[i] - mean)));
          this.tick++;
        },
      },
    };
  }
  function render(active, layer, t, decoration) {
    const g = layer.g;
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.save();
    try {
      g.imageSmoothingEnabled = false;
      g.translate(layer.x, layer.y);
      art.layer(g, active.p, t, decoration, layer.live ? layer.overlay : null);
    } finally {
      g.restore();
    }
  }
  function paint(ctx, p, t, decoration, frame) {
    const only = frame.outlineOnly;
    if (only && decoration) return null;
    if (!only && !decoration && frame.ground === false) return null;
    if (!frame.isolated) ctx.save();
    try {
      ctx.imageSmoothingEnabled = false;
      let fresh = false;
      frame.iconDX = frame.iconDY = 0;
      const o =
        only || decoration ? outlines.get(frame.hero, p, frame.outlines, only, frame.self, frame) : null;
      if (frame.iconDX || frame.iconDY) ctx.translate(frame.iconDX / frame.scale, frame.iconDY / frame.scale);
      if (!only) {
        const group = frame.group;
        let active = group?.surface;
        if (!active) {
          active = pool.get(p.id, () => ({ p, layers: [{}, {}] }));
          if (group) group.surface = active;
        }
        const layer = active.layers[Number(decoration)];
        if (!layer.g) {
          if (decoration) Object.assign(layer, { x: 68, y: 76, g: buffer(136, 104), tick: -1 });
          else {
            const [x, y, h] = art.extent(p);
            Object.assign(layer, { x, y, g: buffer(x * 2, h), tick: -1 });
          }
        }
        layer.idle = null;
        // The scenery and ornament are shared. Insert the actual animated
        // silhouette between them, without baking a generic torso into the tile.
        const live = decoration && !!frame.hero;
        if (live) layer.overlay ??= overlay();
        layer.live = live;
        fresh = updateLayer(active, layer, t, decoration, frame, render, live ? 1 : 0);
        ctx.drawImage(layer.g.canvas, -layer.x, -layer.y);
        if (live) {
          if (o?.field) {
            if (frame.scale !== 1) {
              ctx.save();
              ctx.scale(1 / frame.scale, 1 / frame.scale);
            }
            shapes.draw(ctx, o, layer.overlay.style, -16, -46, frame.outlines);
            if (frame.scale !== 1) ctx.restore();
          }
          if (layer.overlay.attachment) {
            const dir = o?.directions ? (o.sy / 48) % 4 : (frame.facing ?? 0);
            art.attachment(ctx, layer.overlay, dir);
          }
          ctx.drawImage(layer.overlay.g.canvas, -48, -76);
        }
      }
      if (only || decoration) {
        if (o?.field) return fresh;
        if (o) {
          if (frame.scale !== 1) ctx.scale(1 / frame.scale, 1 / frame.scale);
          ctx.globalAlpha *= only ? 0.82 + 0.16 * Math.sin(3 * t) : 0.78;
          ctx.drawImage(o.g.canvas, -Math.round(o.w / 2) + o.x, 2 - o.h + o.y);
          if (only) return o.generated;
        } else if (only) return null;
      }
      return fresh;
    } finally {
      if (!frame.isolated) ctx.restore();
    }
  }
  return {
    paint,
    prepareActor: outlines.prepareActor,
    stage: shapes.stage,
    batch: shapes.batch,
    observe,
    fork: createMapRenderer,
    sky: sky.paint,
    prepareSky: sky.prepare,
    has: pool.has,
    prepare(p, time) {
      if (pool.has(p.id) || !pool.room()) return false;
      const frame = { scale: 1, height: 48, self: false, isolated: true };
      const sink = { drawImage() {}, imageSmoothingEnabled: false };
      paint(sink, p, time, false, frame);
      paint(sink, p, time, true, frame);
      return true;
    },
    layers: pool.size,
    setActiveCount: pool.setActiveCount,
    bytes: () =>
      pool.bytes() +
      outlines.bytes() -
      outlines.fieldBytes() +
      shapes.bytes() +
      sky.bytes() +
      art.surfaceBytes(),
    geometryBytes: () => sky.geometry() + art.bytes() + shapes.geometry() + pool.auxiliaryBytes(),
    reset() {
      pool.clear();
      outlines.clear();
      shapes.clear();
      sky.clear();
      art.clear();
    },
    prune(t) {
      pool.prune(t);
      outlines.prune();
      shapes.prune();
      sky.prune();
      if (!pool.size()) {
        art.clear();
        shapes.clear();
      } else art.prune();
    },
  };
}
