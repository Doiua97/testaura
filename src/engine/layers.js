import { paintPlate, createPainter } from './raster.js';
import { sin, pulse, glow, arcs, dust, W, C, surface } from '../effects/layers.js';
import { effects } from '../auras/hd.js';
export function layeredRenderer(images, pool) {
  function animate(g, p, t, front, lift, layer) {
    if (front) {
      arcs(g, p, t, true);
      dust(g, p, t, true, layer);
      return;
    }
    arcs(g, p, t, false);
    g.save();
    if (lift) g.translate(0, -lift);
    effects[p.id](g, p, t);
    g.restore();
    dust(g, p, t, false, layer);
  }
  function liftFor(p, frame) {
    if (!frame) return 0;
    const top = (((418 - p.top) * W) / C) * frame.scale;
    return Math.max(0, frame.height + 12 - top);
  }
  function setup(p, px, lift) {
    const k = px / C,
      x = Math.ceil(315 * k) + 2,
      y = Math.ceil(454 * k) + lift + 5;
    const source = images.get(p.id).art,
      // Keep the original gradient origin. Drop only the fully transparent rows.
      baseOffset = Math.max(0, Math.floor((p.cut - 23) * k) - 2),
      base = surface(px, px - baseOffset),
      upper = surface(px, Math.min(px, Math.ceil((p.cut + 34) * k) + 2)),
      mask = surface(px, px),
      a = mask.getContext('2d'),
      v = a.createLinearGradient(0, (p.cut - 23) * k, 0, (p.cut + 34) * k);
    v.addColorStop(0, '#000');
    v.addColorStop(1, '#0000');
    a.fillStyle = v;
    a.fillRect(0, 0, px, px);
    // Scale before clipping to keep interpolation identical on non-native zoom.
    let scaled = source;
    if (px !== source.width) {
      scaled = surface(px, px);
      const g = scaled.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(source, 0, 0, px, px);
    }
    for (const [img, op, offset] of [
      [base, 'destination-out', baseOffset],
      [upper, 'destination-in', 0],
    ]) {
      const g = img.getContext('2d');
      g.drawImage(scaled, 0, -offset);
      g.globalCompositeOperation = op;
      g.drawImage(mask, 0, -offset);
      g.globalCompositeOperation = 'source-over';
    }
    const layers = [false, true].map((front) => {
      const canvas = front
        ? surface(x + Math.ceil(276 * k) + 2, y + Math.ceil(90 * k) + 2)
        : surface(2 * x, y + Math.ceil(126 * k));
      return { canvas, g: canvas.getContext('2d'), tick: -1 };
    });
    return { p, px, k, x, y, lift, base, upper, baseOffset, layers };
  }
  function drawLayer(a, l, t, front) {
    const { p, k, x, y, lift, base, upper } = a,
      g = l.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, l.canvas.width, l.canvas.height);
    g.setTransform(k, 0, 0, k, x, y);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    if (!front) {
      glow(g, 0, -113, 265, 231, '#090719', 0.43);
      glow(g, 0, 3, 226, 57, p.c, 0.42 + 0.14 * pulse(t * 2.7));
      glow(g, 0, -120, 186, 164, p.c, 0.21 + 0.06 * pulse(t * 2));
      g.setTransform(1, 0, 0, 1, x, y);
      g.drawImage(base, -Math.round(256 * k), a.baseOffset - Math.round(418 * k));
      const bob = (p.bob ?? 4) * sin(t * 1.75 + p.index) * k;
      g.drawImage(upper, -Math.round(256 * k), -Math.round(418 * k) - lift + bob);
      g.setTransform(k, 0, 0, k, x, y);
      if (lift > 0) {
        for (const s of [-1, 1]) glow(g, s * 128, -176 - lift / (2 * k), 60, 100, p.c, 0.27);
      }
    }
    animate(g, p, t, front, lift / k, l);
  }
  function offset(p, ref, px) {
    return Math.min(128, Math.round((liftFor(p, ref) * px) / (W * (ref?.scale || 1))));
  }
  const paint = createPainter(pool, W, C, offset, setup, drawLayer);
  function drawName(ctx, frame, below) {
    const { p, x, y, nick, height, scale } = frame;
    if (!nick) return;
    const m = ctx.getTransform(),
      top = y - Math.max((((418 - p.top) * W) / C) * scale + liftFor(p, frame), height) - 17,
      bottom = y + ((94 * W) / C) * scale + 12;
    const fitsBottom = m.d * (bottom + 14) + m.f <= ctx.canvas.height,
      fitsTop = m.d * (top - 14) + m.f >= 0,
      cy = Math.round((below && fitsBottom) || !fitsTop ? bottom : top);
    if (frame.labels?.paint(ctx, frame, cy, m, paintLabel)) return;
    paintLabel(ctx, frame, x, cy);
  }
  function paintLabel(ctx, frame, x, cy, measured) {
    ctx.save();
    paintPlate(ctx, frame, x, cy, images.get(frame.p.id).name, measured);
    ctx.restore();
  }
  return { paint, drawName };
}
