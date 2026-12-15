import { observe, surface } from './surface.js';
import { createGeometry } from '../effects/geometry.js';
import { pixelFrame } from './layout.js';
import { updateLayer } from './frame.js';
import { createBrush } from '../effects/pixel.js';
import { effects } from '../auras/pixel.js';
import { TAU, round, max, min, pulse, white } from '../effects/math.js';
import { createPool, surfaceBytes } from './pool.js';
export function createRenderer() {
  const geometry = createGeometry();
  const pool = createPool(24, 4 * 1024 * 1024);
  const { x: X, y: Y, width, height } = pixelFrame;
  function buffer(w, h) {
    return surface(w, h).getContext('2d');
  }
  // Keys are opaque tokens. No strong references to actors survive a draw.
  let tokens = new WeakMap();
  const outlines = new Map();
  function setup(p) {
    const layer = (w, h) => ({ g: buffer(w, h), tick: -1 });
    return { p, layers: [layer(pixelFrame.backWidth, pixelFrame.backHeight), layer(width, height)] };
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
  // Capture only the active sprite frame. Never read pixels from the game canvas.
  const sprite = { image: null, sx: 0, sy: 0, w: 0, h: 0 };
  const probe = {
    globalAlpha: 1,
    save() {},
    restore() {},
    fillRect() {},
    strokeRect() {},
    fillText() {},
    drawImage(image, sx, sy, w, h) {
      if (arguments.length === 9 && w > 0 && h > 0 && w <= 256 && h <= 256 && sprite.h < h) {
        sprite.image = image;
        sprite.sx = sx;
        sprite.sy = sy;
        sprite.w = w;
        sprite.h = h;
      }
    },
  };
  function spriteOutline(hero, p) {
    if (!hero?.drawIcon) return null;
    probe.globalAlpha = 1;
    let token = tokens.get(hero);
    let outline = outlines.get(token);
    if (outline) outline.used = true;
    try {
      hero.drawIcon(probe, true);
      if (!sprite.image) return null;
      const { image, sx, sy, w, h } = sprite;
      if (
        outline?.image === image &&
        outline.sx === sx &&
        outline.sy === sy &&
        outline.w === w &&
        outline.h === h &&
        outline.p === p
      )
        return outline;
      const g = outline?.w === w && outline.h === h ? outline.g : buffer(w + 4, h + 4);
      if (!token) tokens.set(hero, (token = {}));
      outlines.delete(token);
      g.clearRect(0, 0, w + 4, h + 4);
      g.save();
      try {
        for (const [x, y] of [
          [1, 2],
          [3, 2],
          [2, 1],
          [2, 3],
        ])
          g.drawImage(image, sx, sy, w, h, x, y, w, h);
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = p.c;
        g.fillRect(0, 0, w + 4, h + 4);
      } finally {
        g.restore();
      }
      outline = {
        ...sprite,
        g,
        p,
      };
      outline.used = true;
      outlines.set(token, outline);
      return outline;
    } catch {
      return null;
    } finally {
      sprite.image = null;
      sprite.h = 0;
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
    const layer = clip
      ? (active.plain ??= { g: buffer(width, height), tick: -1 })
      : active.layers[Number(front)];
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
        const sprite = spriteOutline(frame.hero, p);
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
      tokens = new WeakMap();
      outlines.clear();
    },
    observe,
    geometryBytes: geometry.bytes,
    layers: pool.size,
    setActiveCount: pool.setActiveCount,
    prune(t) {
      pool.prune(t);
      if (!pool.size()) geometry.clear();
      for (const [key, outline] of outlines) {
        if (!outline.used) outlines.delete(key);
        else outline.used = false;
      }
    },
    bytes() {
      let total = pool.bytes();
      for (const outline of outlines.values()) total += surfaceBytes(outline.g.canvas);
      return total;
    },
  };
}
