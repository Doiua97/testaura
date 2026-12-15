import { orient } from './facing.js';
import { updateLayer } from './frame.js';
import { layout } from './layout.js';

export function drawPlate(ctx, img, style, x, cy, half) {
  const { cap, centre, height } = layout[style];
  const left = x - half,
    top = cy - height / 2;
  ctx.drawImage(img, 0, 0, cap, height, left, top, cap, height);
  ctx.drawImage(img, cap, 0, centre, height, left + cap, top, 2 * (half - cap), height);
  ctx.drawImage(img, cap + centre, 0, cap, height, x + half - cap, top, cap, height);
}

export function referenceFrame(frame) {
  if (!frame || frame.self) return frame;
  return frame.group?.reference ?? frame;
}

// Both HD layouts bake at the group's reference scale and snap to the same map grid.
export function createPainter(pool, width, cell, offset, setup, draw) {
  return function paint(ctx, p, t, front, frame) {
    const m = ctx.getTransform(),
      zoom = m.b === 0 ? Math.abs(m.a) : Math.hypot(m.a, m.b);
    if (!(zoom > 0)) return;
    const ref = referenceFrame(frame);
    const target = Math.max(40, Math.min(cell, Math.round(width * zoom)));
    const px =
      ref === frame
        ? target
        : Math.max(40, Math.min(cell, Math.round((width * zoom * ref.scale) / frame.scale)));
    const lift = offset(p, ref, px);
    const group = frame?.group;
    let active = group?.surface;
    if (active?.px !== px || active.lift !== lift) {
      active = pool.get(p.id + '/' + px + '/' + lift, () => setup(p, px, lift));
      if (group?.surface === null) group.surface = active;
    }
    const layer = active.layers[Number(front)];
    const generated = updateLayer(active, layer, t, front, frame, draw);
    const isolated = frame?.isolated;
    if (!isolated) ctx.save();
    try {
      const ratio = target / px;
      const dir = frame?.facing;
      ctx.imageSmoothingEnabled = ratio !== 1 || !!dir;
      if (ratio === 1 && m.b === 0 && m.c === 0 && m.a === zoom && m.d === zoom) {
        // Native layer on an axis-aligned map. Translation lands on whole device pixels.
        ctx.resetTransform();
        if (dir) {
          ctx.translate(Math.round(m.e), Math.round(m.f));
          orient(ctx, dir);
          ctx.drawImage(layer.canvas, -active.x, -active.y);
        } else ctx.drawImage(layer.canvas, Math.round(m.e) - active.x, Math.round(m.f) - active.y);
      } else {
        ctx.scale(1 / zoom, 1 / zoom);
        ctx.translate(Math.round(m.e) - m.e, Math.round(m.f) - m.f);
        if (ratio !== 1) {
          ctx.scale(ratio, ratio);
          ctx.imageSmoothingQuality = 'low';
        }
        if (dir) orient(ctx, dir);
        ctx.drawImage(layer.canvas, -active.x, -active.y);
      }
    } finally {
      if (!isolated) ctx.restore();
    }
    return generated;
  };
}

export function paintPlate(ctx, frame, x, cy, image, measured) {
  const { p, nick, t } = frame;
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = 'source-over';
  ctx.font = 'bold 12px Arimo, Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  const half = Math.max(39, Math.ceil((measured ?? Math.min(180, ctx.measureText(nick).width)) / 2) + 24);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  drawPlate(ctx, image, p.style, x, cy, half);
  const g = ctx.createLinearGradient(x - half + 22, 0, x + half - 22, 0);
  const u = 0.18 + 0.64 * (0.5 + 0.5 * Math.cos(t * 2));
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
  return half;
}
