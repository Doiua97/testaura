import { referenceFrame, drawSurface } from './raster.js';
import { PI, sin, glow, comet, star, pulse, ground, dust, surface, CELL, WIDTH } from '../effects/pieces.js';
import { effects } from '../auras/hd.js';
export function piecesRenderer(images, pool) {
  function clearance(scale, height) {
    return Math.max(0, (0.84 * height) / 48 - scale) * 80;
  }
  function makeArt(p, px, lift) {
    const art = images.get(p.id).art,
      n = art.width,
      source = surface(n, n),
      original = source.getContext('2d');
    original.drawImage(art, 0, 0);
    // Paths use design coordinates. Raster buffers use the actual texture resolution.
    original.scale(n / CELL, n / CELL);
    const ratio = px / CELL;
    const parts = (p.pieces || []).map(([x, y, w, h, amp, speed, phase, d]) => {
      const mask = new Path2D(d || 'M' + x + ' ' + y + 'h' + w + 'v' + h + 'h-' + w + 'Z');
      const tile = surface(Math.ceil(w * ratio) + 2, Math.ceil(h * ratio) + 2);
      const g = tile.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.setTransform(ratio, 0, 0, ratio, 1 - x * ratio, 1 - y * ratio);
      g.clip(mask);
      g.drawImage(source, 0, 0, CELL, CELL);
      original.globalCompositeOperation = 'destination-out';
      original.fill(mask);
      return { tile, x: x - p.x - 1 / ratio, y: y - p.y - 1 / ratio, amp, speed, phase };
    });
    let sky;
    if (lift && p.skyline) {
      const mask = new Path2D(p.skyline + 'V-70H0Z');
      // Feather the joint in the smoke and mane, where the crown of the aura meets the base.
      const matte = surface(n, n),
        a = matte.getContext('2d');
      a.scale(n / CELL, n / CELL);
      a.filter = 'blur(' + (12 * n) / CELL + 'px)';
      a.fill(mask);
      sky = surface(px, px);
      const top = sky.getContext('2d');
      top.scale(ratio, ratio);
      top.imageSmoothingQuality = 'high';
      top.drawImage(source, 0, 0, CELL, CELL);
      top.globalCompositeOperation = 'destination-in';
      top.drawImage(matte, 0, 0, CELL, CELL);
      original.globalCompositeOperation = 'destination-out';
      original.drawImage(matte, 0, 0, CELL, CELL);
    }
    const base = surface(px, px),
      b = base.getContext('2d');
    b.imageSmoothingQuality = 'high';
    b.drawImage(source, 0, 0, px, px);
    return { base, parts, sky };
  }
  function setup(p, px, lift) {
    const k = px / CELL;
    const x = Math.ceil(315 * k),
      y = Math.ceil(453 * k) + lift;
    const layers = [0, 1].map(() => {
      const canvas = surface(2 * x, y + Math.ceil(122 * k));
      return { canvas, g: canvas.getContext('2d'), tick: -1 };
    });
    return { p, px, k, x, y, layers, lift, ...makeArt(p, px, lift) };
  }
  function renderFrame(active, layer, t, front) {
    const { k, x, y, p, base, parts, lift, sky } = active,
      { canvas, g } = layer;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    g.setTransform(k, 0, 0, k, x, y);
    g.lineCap = 'round';
    g.lineJoin = 'round';
    ground(g, p, t, front);
    if (!front) {
      g.setTransform(1, 0, 0, 1, x, y);
      g.drawImage(base, -Math.round(p.x * k), -Math.round(p.y * k));
      if (sky) g.drawImage(sky, -Math.round(p.x * k), -Math.round(p.y * k) - lift);
      for (const piece of parts) {
        const { tile, x, y, amp, speed, phase } = piece;
        g.drawImage(tile, x * k, (y + amp * sin(t * speed + phase)) * k - lift);
      }
      g.setTransform(k, 0, 0, k, x, y - lift);
      if (lift) {
        for (const s of [-1, 1]) {
          const u = lift / k;
          glow(g, s * 144, -157 + u / 2, 104, 140, p.c, 0.58);
          comet(
            g,
            (v) => [s * (157 - 31 * sin(PI * v)), -65 + u - (167 + u) * v],
            t * 0.54 + s * 0.2,
            p.c,
            9,
            0.24,
          );
        }
      }
    }
    effects[p.id](g, p, t, front, active);
    g.setTransform(k, 0, 0, k, x, y);
    dust(g, p, t, front);
  }
  function paint(ctx, p, t, front, frame) {
    // Rasterize once at the client's effective zoom. Snap the ring centre after the map transform.
    const m = ctx.getTransform(),
      zoom = Math.hypot(m.a, m.b);
    if (!zoom) return;
    const ref = referenceFrame(frame);
    const target = Math.max(40, Math.min(CELL, Math.round(WIDTH * zoom)));
    const px =
      ref === frame
        ? target
        : Math.max(40, Math.min(CELL, Math.round((WIDTH * zoom * ref.scale) / frame.scale)));
    const lift = ref ? Math.round((clearance(ref.scale, ref.height) * px) / (WIDTH * ref.scale)) : 0;
    const active = pool.get([p.id, px, lift].join('/'), () => setup(p, px, lift));
    const layer = active.layers[Number(front)],
      tick = Math.floor(t * 30);
    if (layer.tick !== tick) {
      renderFrame(active, layer, tick / 30, front);
      layer.tick = tick;
    }
    drawSurface(ctx, m, zoom, active, layer.canvas, target);
  }

  // Three slices keep the wing, crystal, laurel, lion and rose finials the same size for long names.
  function drawName(ctx, frame, below) {
    const { p, x, y, height, scale } = frame;
    const m = ctx.getTransform();
    const top = y - Math.max(((p.y * WIDTH) / CELL) * scale + clearance(scale, height), height) - 15;
    const bottom = y + (((CELL - p.y) * WIDTH) / CELL) * scale + 11;
    const fitsBottom = m.d * (bottom + 14) + m.f <= ctx.canvas.height;
    const fitsTop = m.d * (top - 14) + m.f >= 0;
    const cy = Math.round((below && fitsBottom) || !fitsTop ? bottom : top);
    if (frame.labels?.paint(ctx, frame, cy, m, paintLabel)) return;
    paintLabel(ctx, frame, x, cy);
  }
  function paintLabel(ctx, frame, x, cy) {
    const { p, nick, t } = frame;
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    ctx.font = 'bold 12px Arimo, Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    const w = Math.min(180, Math.ceil(ctx.measureText(nick).width));
    const half = Math.max(39, Math.ceil(w / 2) + 24);
    const left = x - half,
      sy = 0,
      plates = images.get(p.id).name;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(plates, 8, sy, 64, 55, left, cy - 13, 24, 26);
    ctx.drawImage(plates, 72, sy, 112, 55, left + 24, cy - 13, 2 * half - 48, 26);
    ctx.drawImage(plates, 184, sy, 64, 55, x + half - 24, cy - 13, 24, 26);
    const g = ctx.createLinearGradient(x - half + 22, 0, x + half - 22, 0);
    const u = 0.18 + 0.64 * pulse(2 * t);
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
    for (const s of [-1, 1])
      star(ctx, x + s * (half - 12), cy - 4, 2.7, p.c, pulse(t * 2.35 + s * 1.52) ** 3);
  }
  return { paint, drawName };
}
