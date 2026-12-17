import { createPool } from './pool.js';
import { createOutlines } from './outlines.js';
import { surface, observe } from './surface.js';
import { updateLayer } from './frame.js';
import { createArt } from '../effects/map/art.js';
import { createSky } from '../effects/map/sky.js';

export function createMapRenderer(reserve) {
  const art = createArt(),
    sky = createSky(art);
  const pool = createPool(6, 1024 * 1024);
  const buffer = (w, h) => surface(w, h).getContext('2d');
  const outlines = createOutlines(buffer, reserve);
  function render(active, layer, t, decoration) {
    const g = layer.g;
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.save();
    try {
      g.imageSmoothingEnabled = false;
      g.translate(layer.x, layer.y);
      art.layer(g, active.p, t, decoration);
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
        fresh = updateLayer(active, layer, t, decoration, frame, render);
        ctx.drawImage(layer.g.canvas, -layer.x, -layer.y);
      }
      if (only || decoration) {
        const o = outlines.get(frame.hero, p, frame.outlines, only);
        if (o) {
          if (frame.scale !== 1) ctx.scale(1 / frame.scale, 1 / frame.scale);
          ctx.globalAlpha *= only ? 0.82 + 0.16 * Math.sin(3 * t) : 0.78;
          ctx.drawImage(o.g.canvas, -Math.round(o.w / 2) - o.pad, 2 - o.h - o.pad);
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
    bytes: () => pool.bytes() + outlines.bytes() + sky.bytes() + art.surfaceBytes(),
    geometryBytes: () => sky.geometry() + art.bytes(),
    reset() {
      pool.clear();
      outlines.clear();
      sky.clear();
      art.clear();
    },
    prune(t) {
      pool.prune(t);
      outlines.prune();
      sky.prune();
      if (!pool.size()) art.clear();
      else art.prune();
    },
  };
}
