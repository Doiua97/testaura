import { referenceFrame, drawSurface } from './raster.js';
import { sin, pulse, glow, arcs, dust, W, C, surface } from '../effects/layers.js';
import { effects } from '../auras/hd.js';
export function layeredRenderer(images, pool) {
  function animate(g, p, t, front, lift) {
    if (front) {
      arcs(g, p, t, true);
      dust(g, p, t, true);
      return;
    }
    arcs(g, p, t, false);
    g.save();
    g.translate(0, -lift);
    effects[p.id](g, p, t);
    g.restore();
    dust(g, p, t, false);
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
      base = surface(px, px),
      upper = surface(px, px),
      mask = surface(px, px),
      a = mask.getContext('2d'),
      v = a.createLinearGradient(0, (p.cut - 23) * k, 0, (p.cut + 34) * k);
    v.addColorStop(0, '#000');
    v.addColorStop(1, '#0000');
    a.fillStyle = v;
    a.fillRect(0, 0, px, px);
    for (const [img, op] of [
      [base, 'destination-out'],
      [upper, 'destination-in'],
    ]) {
      const g = img.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(source, 0, 0, px, px);
      g.globalCompositeOperation = op;
      g.drawImage(mask, 0, 0);
      g.globalCompositeOperation = 'source-over';
    }
    const layers = [false, true].map(() => {
      const canvas = surface(2 * x, y + Math.ceil(126 * k));
      return { canvas, g: canvas.getContext('2d'), tick: -1 };
    });
    return { p, px, k, x, y, lift, base, upper, layers };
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
      g.drawImage(base, -Math.round(256 * k), -Math.round(418 * k));
      const bob = (p.bob ?? 4) * sin(t * 1.75 + p.index) * k;
      g.drawImage(upper, -Math.round(256 * k), -Math.round(418 * k) - lift + bob);
      g.setTransform(k, 0, 0, k, x, y);
      if (lift > 0) {
        for (const s of [-1, 1]) glow(g, s * 128, -176 - lift / (2 * k), 60, 100, p.c, 0.27);
      }
    }
    animate(g, p, t, front, lift / k);
  }
  function paint(ctx, p, t, front, frame) {
    const m = ctx.getTransform(),
      zoom = Math.hypot(m.a, m.b);
    if (!(zoom > 0)) return;
    const ref = referenceFrame(frame);
    const target = Math.max(40, Math.min(C, Math.round(W * zoom)));
    const px =
      ref === frame ? target : Math.max(40, Math.min(C, Math.round((W * zoom * ref.scale) / frame.scale)));
    const lift = Math.min(128, Math.round((liftFor(p, ref) * px) / (W * (ref?.scale || 1))));
    const active = pool.get([p.id, px, lift].join('/'), () => setup(p, px, lift));
    const l = active.layers[Number(front)],
      tick = Math.floor(t * 30);
    if (l.tick !== tick) {
      drawLayer(active, l, tick / 30, front);
      l.tick = tick;
    }
    drawSurface(ctx, m, zoom, active, l.canvas, target);
  }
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
  function paintLabel(ctx, frame, x, cy) {
    const { p, nick, t } = frame;
    const img = images.get(p.id).name;
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = 'bold 12px Arimo, Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineJoin = 'round';
    const half = Math.max(39, Math.ceil(Math.min(180, ctx.measureText(nick).width) / 2) + 24),
      left = x - half;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, 144, 128, left, cy - 15, 28, 30);
    ctx.drawImage(img, 144, 0, 224, 128, left + 28, cy - 15, half * 2 - 56, 30);
    ctx.drawImage(img, 368, 0, 144, 128, x + half - 28, cy - 15, 28, 30);
    const g = ctx.createLinearGradient(x - half + 22, 0, x + half - 22, 0),
      u = 0.18 + 0.64 * pulse(t * 2);
    g.addColorStop(0, p.metal);
    g.addColorStop(u - 0.17, p.light);
    g.addColorStop(u, '#ffffff');
    g.addColorStop(u + 0.17, p.light);
    g.addColorStop(1, p.metal);
    ctx.strokeStyle = '#130616';
    ctx.lineWidth = 2;
    ctx.strokeText(nick, x, cy, 180);
    ctx.fillStyle = g;
    ctx.fillText(nick, x, cy, 180);
    ctx.restore();
  }
  return { paint, drawName };
}
