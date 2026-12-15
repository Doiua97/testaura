import { observe, surface } from './surface.js';
import { createGeometry } from '../effects/geometry.js';
import { pixelFrame } from './layout.js';
import { updateLayer } from './frame.js';
import { createBrush } from '../effects/pixel.js';
import { bounds } from '../auras/pixel-bounds.js';
import { effects } from '../auras/pixel.js';
import { TAU, round, max, min, pulse, white } from '../effects/math.js';
import { createPool } from './pool.js';
import { createOutlines } from './outlines.js';
export function createRenderer() {
  const geometry = createGeometry();
  const pool = createPool(24, 4 * 1024 * 1024);
  const { x: X, y: Y, width, height } = pixelFrame;
  function buffer(w, h) {
    return surface(w, h).getContext('2d');
  }
  const outlines = createOutlines(buffer);
  function createLayer(p, front) {
    const sizes = bounds[p.id],
      i = front ? 2 : 0;
    const w = sizes?.[i] ?? (front ? width : pixelFrame.backWidth),
      h = sizes?.[i + 1] ?? (front ? height : pixelFrame.backHeight);
    return { g: buffer(w, h), tick: -1 };
  }
  function setup(p) {
    return { p, layers: [createLayer(p, false), createLayer(p, true)] };
  }
  function render(active, layer, t, front, head) {
    const { p } = active;
    const g = layer.g;
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.save();
    try {
      g.translate(X, Y);
      g.imageSmoothingEnabled = false;
      if (!front) {
        g.globalAlpha = 0.55;
        g.fillStyle = '#030612';
        g.beginPath();
        g.ellipse(0, 0, 14, 4, 0, 0, TAU);
        g.fill();
        if (!layer.light) {
          const light = (layer.light = g.createRadialGradient(0, -19, 0, 0, -19, 43));
          light.addColorStop(0, p.c);
          light.addColorStop(0.38, p.c + '75');
          light.addColorStop(1, p.c + '00');
        }
        g.fillStyle = layer.light;
        g.globalAlpha = 0.12 + 0.07 * pulse(4 * t);
        g.fillRect(-43, -62, 86, 86);
      }
      layer.brush ??= createBrush(g, p, front, geometry);
      effects[p.id](layer.brush(t));
      if (front && head) g.clearRect(-10 * head, -43 * head, 20 * head, 16 * head);
    } finally {
      g.restore();
    }
  }
  function paint(ctx, p, t, front, frame) {
    const group = frame.group;
    let active = group?.surface;
    if (!active) {
      active = pool.get(p.id, () => setup(p));
      if (group?.surface === null) group.surface = active;
    }

    const head = front ? frame.height / (48 * frame.scale) : 0;
    // Very tall or short actors may need different cutouts in the same frame.
    // Keep an unmasked front for them instead of rebuilding it per actor.
    const clip = front && !frame.self && frame.group && Math.abs(head - frame.group.head) > 1e-8;
    const mask = clip ? 0 : head;
    const layer = clip ? (active.plain ??= createLayer(p, true)) : active.layers[Number(front)];
    if (clip) layer.idle = null;
    const generated = updateLayer(active, layer, t, front, frame, render, mask);
    if (!frame.isolated) ctx.save();
    try {
      ctx.imageSmoothingEnabled = false;
      const scale = frame.scale;
      if (clip) {
        const path = new Path2D();
        path.rect(-X, -Y, width, height);
        path.rect(-10 * head, -43 * head, 20 * head, 16 * head);
        ctx.clip(path, 'evenodd');
      }
      ctx.drawImage(layer.g.canvas, -X, -Y);
      if (!front) {
        const sprite = outlines.get(frame.hero, p, frame.outlines);
        if (sprite) {
          ctx.scale(1 / scale, 1 / scale);
          ctx.globalAlpha *= 0.6 + 0.32 * pulse(t * 3);
          ctx.drawImage(sprite.g.canvas, -round(sprite.w / 2) - 2, -sprite.h);
        }
      }
    } finally {
      if (!frame.isolated) ctx.restore();
    }
    return generated;
  }
  function drawName(g, frame, below) {
    const { x, y, height, p, scale } = frame;
    const m = g.getTransform();
    const top = y - max(height, p.above * scale) - 15,
      bottom = y + p.below * scale + 16;
    const fits = (cy) => (cy - 12) * m.d + m.f >= 0 && (cy + 12) * m.d + m.f <= g.canvas.height;
    const preferred = below ? bottom : top;
    const alternate = below ? top : bottom;
    const cy = round(fits(preferred) || !fits(alternate) ? preferred : alternate);
    if (frame.labels?.paint(g, frame, cy, m, paintLabel)) return;
    paintLabel(g, frame, x, cy);
  }
  function paintLabel(g, frame, x, cy, measured) {
    const { p, nick, t } = frame;
    g.font = 'bold 12px Arimo, Arial, sans-serif';
    g.textBaseline = 'middle';
    g.textAlign = 'center';
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
    const half = max(34, Math.ceil((measured ?? min(180, g.measureText(nick).width)) / 2) + 15);
    g.fillStyle = '#100f1cef';
    g.fillRect(x - half, cy - 9, half * 2, 19);
    g.fillStyle = p.c;
    for (const s of [-1, 1]) {
      g.fillRect(x - half + 3, cy + s * 9, 2 * half - 6, 1);
      g.fillRect(x + s * half, cy - 6, 1, 13);
      g.fillRect(x + s * (half - 2) - 1, cy - 7, 3, 1);
      g.fillRect(x + s * (half - 2) - 1, cy + 7, 3, 1);
      g.fillRect(x + s * (half - 4) - 2, cy - 2, 5, 5);
    }
    g.fillStyle = p.light;
    for (const s of [-1, 1]) g.fillRect(x + s * (half - 4) - 1, cy - 1, 3, 3);
    const gradient = g.createLinearGradient(x - half, cy, x + half, cy);
    gradient.addColorStop(0, p.c);
    gradient.addColorStop(0.2, p.light);
    gradient.addColorStop(0.26 + 0.48 * pulse(t * 2), white);
    gradient.addColorStop(0.8, p.light);
    gradient.addColorStop(1, p.c);
    g.fillStyle = gradient;
    g.fillText(nick, x, cy, 180);
  }
  return {
    paint,
    drawName,
    reset() {
      pool.clear();
      geometry.clear();
      outlines.clear();
    },
    observe,
    geometryBytes: geometry.bytes,
    layers: pool.size,
    setActiveCount: pool.setActiveCount,
    prune(t) {
      pool.prune(t);
      if (!pool.size()) geometry.clear();
      outlines.prune();
    },
    bytes() {
      return pool.bytes() + outlines.bytes();
    },
  };
}
