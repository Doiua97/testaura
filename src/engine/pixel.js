import { configurePose, poseRoles } from './poses.js';
import { orient } from './facing.js';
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
    return { p, layers: [p.mount ? {} : createLayer(p, false), {}] };
  }
  function createPose(p, slot) {
    const sizes = bounds[p.id],
      i = slot * 4;
    return {
      role: poseRoles(p.mount)[slot - 1],
      tick: -1,
      x: sizes[i],
      y: sizes[i + 1],
      // Only these small, command-heavy side/back layers use the software
      // preference. Keep the map, the default view and HD on their original path.
      g: surface(sizes[i + 2], sizes[i + 3]).getContext('2d', { willReadFrequently: true }),
    };
  }
  function render(active, layer, t, front, head) {
    const { p } = active;
    const g = layer.g;
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.save();
    try {
      const base = layer.role === 'base';
      g.translate(layer.x ?? X, layer.y ?? Y);
      g.imageSmoothingEnabled = false;
      if (!front && (!layer.role || base)) {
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
      const brush = layer.brush(t);
      if (base) {
        if (p.mount.ground) brush.under(p.mount.ground);
        return;
      }
      if (layer.role) configurePose(brush, layer.role);
      effects[p.id](brush);
      if (front && head) g.clearRect(-10 * head, -43 * head, 20 * head, 16 * head);
    } finally {
      g.restore();
    }
  }
  function attachment(ctx, active, t, front, frame) {
    const { p } = active,
      dir = frame.facing;
    const poses = (active.poses ??= []);
    const side = dir !== 3;
    const back = p.mount.back;
    let fresh = false;
    if (!front) {
      const base = (poses[0] ??= { g: buffer(88, 88), x: 44, y: 62, tick: -1, role: 'base' });
      base.idle = null;
      fresh = updateLayer(active, base, t, false, frame, render);
      ctx.drawImage(base.g.canvas, -44, -62);
      if (!side && back?.nearOnly) return fresh;
      // A shared ornament stays above the head as the attachment turns below it.
      if (back?.overhead) {
        const sky = (poses[1] ??= createPose(p, 1));
        sky.idle = null;
        fresh = updateLayer(active, sky, t, false, frame, render) || fresh;
        ctx.drawImage(sky.g.canvas, -sky.x, 48 - sky.y - frame.height / frame.scale);
        if (!side) return fresh;
      }
    }
    if (front && side) return false;
    const slot = side && (p.mount.profile || back) ? 2 : front && back && !back.nearOnly ? 3 : 1;
    const layer = (poses[slot] ??= createPose(p, slot));
    layer.idle = null;
    fresh = updateLayer(active, layer, t, false, frame, render) || fresh;
    const image = layer.g.canvas,
      w = image.width,
      h = image.height;
    ctx.save();
    try {
      if (back) {
        // Resolve the anchor on the wearer before applying the effect scale.
        const lift = round(frame.height * back.height) / frame.scale;
        const offset = side ? round(frame.height * (back.side ?? 0)) / frame.scale : 0;
        if (dir !== 1) ctx.scale(-1, 1);
        ctx.drawImage(image, offset - layer.x, back.pivot - layer.y - lift);
      } else if (!side) {
        // Single-piece attachments keep their original shoulder split.
        const split = max(1, min(h - 1, layer.y - round((0.55 * frame.height) / frame.scale)));
        const top = front ? split : 0,
          rows = front ? h - split : split;
        ctx.scale(-1, 1);
        ctx.drawImage(image, 0, top, w, rows, -layer.x, top - layer.y, w, rows);
      } else {
        if (dir === 2) ctx.scale(-1, 1);
        ctx.drawImage(image, -layer.x, -layer.y);
      }
    } finally {
      ctx.restore();
    }
    return fresh;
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
    const clip =
      front &&
      ((!p.mount && (frame.facing === 1 || frame.facing === 2)) ||
        (!frame.self && frame.group && Math.abs(head - frame.group.head) > 1e-8));
    const mask = clip ? 0 : head;
    const mounted = p.mount && frame.facing;
    let layer = active.layers[Number(front)];
    if (clip) layer = active.plain ??= createLayer(p, true);
    else if (!layer.g && (front || !mounted)) layer = active.layers[Number(front)] = createLayer(p, front);
    if (front || !mounted) layer.idle = null;
    let generated = (!mounted || front) && updateLayer(active, layer, t, front, frame, render, mask);
    if (!frame.isolated) ctx.save();
    try {
      ctx.imageSmoothingEnabled = false;
      const scale = frame.scale;
      // Only the shared particles need a head cutout over a full foreground attachment.
      const deferClip = clip && frame.facing === 3 && p.mount?.back?.nearOnly;
      if (clip) {
        if (layer.clipHead !== head) {
          const path = new Path2D();
          path.rect(-2 * X, -2 * Y, 2 * width, 2 * height);
          path.rect(-10 * head, -43 * head, 20 * head, 16 * head);
          layer.clipHead = head;
          layer.clip = path;
        }
        if (!deferClip) ctx.clip(layer.clip, 'evenodd');
      }
      if (mounted) generated = attachment(ctx, active, t, front, frame) || generated;
      if (deferClip) ctx.clip(layer.clip, 'evenodd');
      if (!mounted || front) {
        if (!mounted && frame.facing) {
          ctx.save();
          try {
            orient(ctx, frame.facing);
            ctx.drawImage(layer.g.canvas, -X, -Y);
          } finally {
            ctx.restore();
          }
        } else ctx.drawImage(layer.g.canvas, -X, -Y);
      }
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
