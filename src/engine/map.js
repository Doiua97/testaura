import { createPool } from './pool.js';
import { createOutlines } from './outlines.js';
import { surface, observe } from './surface.js';
import { updateLayer } from './frame.js';
import { createArt } from '../effects/map/art.js';
import { createSky } from '../effects/map/sky.js';

// Max extents of the 240 floor frames with padding. Origin at the feet.
const extents = {
  c07: [172, 124, 184],
  c08: [140, 148, 208],
  c09: [156, 116, 182],
  c10: [140, 116, 174],
  c11: [156, 176, 242],
  c12: [170, 122, 184],
};
export function createMapRenderer() {
  const art = createArt(),
    sky = createSky(art);
  const pool = createPool(6, 1024 * 1024);
  const buffer = (w, h) => surface(w, h).getContext('2d');
  const outlines = createOutlines(buffer);
  function render(active, layer, t, decoration) {
    const g = layer.g;
    if (!decoration) g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.save();
    try {
      g.imageSmoothingEnabled = false;
      if (!decoration) g.translate(layer.x, layer.y);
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
          if (decoration) Object.assign(layer, { x: 48, y: 76, g: buffer(96, 100), tick: -1 });
          else {
            const [x, y, h] = extents[p.id];
            Object.assign(layer, { x, y, g: buffer(x * 2, h), tick: -1 });
          }
        }
        layer.idle = null;
        fresh = updateLayer(active, layer, t, decoration, frame, render);
        ctx.drawImage(layer.g.canvas, -layer.x, -layer.y);
      }
      if (only || decoration) {
        const o = outlines.get(frame.hero, p, frame.outlines, true);
        if (o) {
          ctx.scale(1 / frame.scale, 1 / frame.scale);
          ctx.globalAlpha *= 0.82 + 0.16 * Math.sin(3 * t);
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
    sky: sky.paint,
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
