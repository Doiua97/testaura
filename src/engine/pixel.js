import { createLiving, directLayer } from '../effects/living.js';
import { cloak } from '../effects/living-phase.js';
import { clipEdge, waterOpacity } from './outfit.js';
import { createPixelEdge } from './pixel-edge.js';
import { drawScene } from './pixel-scene.js';
import { floorLayer, animateFloor } from '../effects/scenery/ground.js';
import { createPixelSky } from '../effects/scenery/sky.js';
import { configurePose, poseRoles } from './poses.js';
import { orient } from './facing.js';
import { observe, surface } from './surface.js';
import { createGeometry } from '../effects/geometry.js';
import { pixelFrame, spriteCell } from './layout.js';
import { updateLayer } from './frame.js';
import { createBrush } from '../effects/pixel.js';
import { bounds } from '../auras/pixel-bounds.js';
import { effects } from '../auras/pixel.js';
import { TAU, round, max, min, pulse } from '../effects/math.js';
import { createPool } from './pool.js';
import { animationKey, stable } from './masks.js';
import { createOutlines } from './outlines.js';
export function createRenderer(reserve) {
  const living = createLiving();
  const geometry = createGeometry(),
    sky = createPixelSky();
  const pool = createPool(24, 4 * 1024 * 1024);
  const { x: X, y: Y, width, height } = pixelFrame;
  function buffer(w, h) {
    return surface(w, h).getContext('2d');
  }
  let tileClip;
  const outlines = createOutlines(buffer, reserve);
  const edges = createPixelEdge(buffer, reserve);
  function createLayer(p, front) {
    const sizes = bounds[p.id],
      i = front ? 2 : 0;
    const w = sizes?.[i] ?? (front ? width : pixelFrame.backWidth),
      h = sizes?.[i + 1] ?? (front ? height : pixelFrame.backHeight);
    return { g: buffer(w, h), tick: -1 };
  }
  function setup(p) {
    if (p.art) return { p, layers: [] };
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
      // preference. Keep the map and the default view on their original path.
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
      layer.brush ??= createBrush(g, p, front, geometry, layer.wet ? waterOpacity : 1);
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
  // For a group looking both sideways and straight ahead, derive the masked
  // foreground from the exact unmasked tick instead of running the brush twice.
  function maskForeground(active, layer, t, front, head) {
    const g = layer.g;
    g.clearRect(0, 0, g.canvas.width, g.canvas.height);
    g.drawImage(active.plain.g.canvas, 0, 0);
    g.clearRect(X - 10 * head, Y - 43 * head, 20 * head, 16 * head);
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
      const opacity = ctx.globalAlpha;
      if (frame.submerged) ctx.globalAlpha = opacity * waterOpacity;
      ctx.drawImage(base.g.canvas, -44, -62);
      if (frame.submerged) ctx.globalAlpha = opacity;
      // The dry south view bakes the floor into the fan. In water reuse
      // the same base as the other three rows and keep the fan unmodified.
      if (!dir) {
        const fan = (poses[4] ??= { ...createLayer(p, false), role: 'mount' });
        fan.idle = null;
        fresh = updateLayer(active, fan, t, false, frame, render) || fresh;
        ctx.drawImage(fan.g.canvas, -X, -Y);
        return fresh;
      }
      if (!side && back?.nearOnly) return fresh;
      // A shared ornament stays above the head as the attachment turns below it.
      if (back?.overhead) {
        const sky = (poses[1] ??= createPose(p, 1));
        sky.idle = null;
        fresh = updateLayer(active, sky, t, false, frame, render) || fresh;
        ctx.drawImage(sky.g.canvas, -sky.x, spriteCell.height - sky.y - frame.height / frame.scale);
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
    const mirror = dir !== 1;
    if (mirror) ctx.save();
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
      if (mirror) ctx.restore();
    }
    return fresh;
  }
  function outline(ctx, p, t, frame, standalone) {
    let sprite = frame.prepared;
    if (!sprite || sprite.sx !== frame.preparedX || sprite.sy !== frame.preparedY) {
      frame.iconDX = frame.iconDY = 0;
      sprite = outlines.get(frame.hero, p, frame.outlines, standalone, frame.self, frame);
    }
    if (!sprite) return null;
    if (frame.scale !== 1) ctx.scale(1 / frame.scale, 1 / frame.scale);
    clipEdge(ctx, frame);
    ctx.globalAlpha *= standalone ? 0.74 + 0.26 * pulse(t * 3) : 0.6 + 0.32 * pulse(t * 3);
    if (sprite.page) {
      // A subrect draw can change alpha rounding in Skia. At 1:1 keep
      // the original draw path and clip without changing the map path.
      const x = -17 + frame.iconDX,
        y = -47 + frame.iconDY;
      if (frame.unscaled && Number.isInteger(x) && Number.isInteger(y)) {
        if (!tileClip) {
          tileClip = new Path2D();
          tileClip.rect(0, 0, 34, 50);
        }
        ctx.translate(x, y);
        ctx.clip(tileClip);
        ctx.drawImage(sprite.page.g.canvas, -sprite.u, -sprite.v);
      } else ctx.drawImage(sprite.page.g.canvas, sprite.u, sprite.v, 34, 50, x, y, 34, 50);
    } else
      ctx.drawImage(
        sprite.g.canvas,
        -round(sprite.w / 2) + sprite.x + frame.iconDX,
        2 - sprite.h + sprite.y + frame.iconDY,
      );
    return sprite.generated;
  }
  function ground(ctx, p, t, frame) {
    const group = frame.group;
    const active = (group.surface ??= pool.get(p.id, () => setup(p)));
    if (directLayer(p)) return living.layer(ctx, p, t, frame, 'ground', effects[p.id]);
    if (p.live && frame.silhouette !== false && !frame.submerged) {
      // The preview draws the ambient particles beneath the ground disc.
      living.layer(ctx, p, t, frame, 'back');
      frame.underlay = true;
    }
    if (p.art) return drawScene(ctx, active, t, frame, 2);
    const layer = (active.layers[2] ??= floorLayer(p));
    layer.idle = null;
    const fresh = updateLayer(active, layer, t, false, frame, animateFloor);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(layer.g.canvas, -72, -40);
    return fresh;
  }
  function paint(ctx, p, t, front, frame) {
    if (frame.outlineOnly || p.outlineOnly) {
      if (front) return null;
      if (!frame.isolated) ctx.save();
      try {
        ctx.imageSmoothingEnabled = false;
        return outline(ctx, p, t, frame, true);
      } finally {
        if (!frame.isolated) ctx.restore();
      }
    }
    const group = frame.group;
    let active = group?.surface;
    if (!active) {
      active = pool.get(p.id, () => setup(p));
      if (group?.surface === null) group.surface = active;
    }

    if (p.art) {
      const pass = front ? 'front' : 'back';
      if (directLayer(p)) return living.layer(ctx, p, t, frame, pass, effects[p.id]);
      if (!front && p.live) {
        if (!frame.underlay) living.layer(ctx, p, t, frame, pass);
        frame.underlay = false;
      }
      const opacity = ctx.globalAlpha;
      if (p.live && frame.action) ctx.globalAlpha *= cloak(p.live, frame.action);
      const fresh = drawScene(ctx, active, t, frame, Number(front));
      if (!front && frame.hero) edges.draw(ctx, p, t, frame);
      ctx.globalAlpha = opacity;
      if (front && p.live) living.layer(ctx, p, t, frame, pass);
      return fresh;
    }
    const head = front ? frame.height / (spriteCell.height * frame.scale) : 0;
    // Very tall or short actors may need different cutouts in the same frame.
    // Keep an unmasked front for them instead of rebuilding it per actor.
    const clip =
      front &&
      ((!p.mount && (frame.facing === 1 || frame.facing === 2)) ||
        (!frame.self && frame.group && Math.abs(head - frame.group.head) > 1e-8));
    const mask = clip ? 0 : head;
    const mounted = p.mount && (frame.facing || frame.submerged);
    let layer = active.layers[Number(front)];
    if (front && p.mount && frame.submerged) {
      const poses = (active.poses ??= []);
      layer = poses[clip ? 6 : 5] ??= { ...createLayer(p, true), wet: true };
    } else if (clip) layer = active.plain ??= createLayer(p, true);
    else if (!layer.g && (front || !mounted)) layer = active.layers[Number(front)] = createLayer(p, front);
    if (front || !mounted) layer.idle = null;
    const derive = front && !clip && !p.mount && group?.sideView;
    if (derive) {
      const source = (active.plain ??= createLayer(p, true));
      source.idle = null;
      updateLayer(active, source, t, true, frame, render, 0);
    }
    let generated =
      (!mounted || front) &&
      updateLayer(active, layer, t, front, frame, derive ? maskForeground : render, mask);
    if (!frame.isolated) ctx.save();
    try {
      ctx.imageSmoothingEnabled = false;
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
        outline(ctx, p, t, frame, false);
      }
    } finally {
      if (!frame.isolated) ctx.restore();
    }
    return generated;
  }
  return {
    paint,
    directLayer,
    ground,
    sky(ctx, p, t, w, h) {
      if (directLayer(p)) return living.weather(ctx, p.live, p, t, w, h);
      return sky.paint(ctx, p, t, w, h);
    },
    prepareSky(p, ...args) {
      return directLayer(p) ? false : sky.prepare(p, ...args);
    },
    prepareActor: (h, p, pack) => (p.art ? edges : outlines).prepareActor(h, p, pack),
    atlas: outlines.atlas,
    drawClassic: outline,
    stageClassic(f) {
      f.prepared = null;
      const image = f.hero.img || f.hero.sprite;
      if (!image || !stable(image, animationKey(f.hero, image))) return;
      f.iconDX = f.iconDY = 0;
      const o = outlines.get(f.hero, f.p, f.outlines, false, f.self, f);
      if (o) {
        f.prepared = o;
        f.preparedX = o.sx;
        f.preparedY = o.sy;
      }
    },
    reset() {
      sky.clear();
      living.clear();
      pool.clear();
      geometry.clear();
      outlines.clear();
      edges.clear();
    },
    observe,
    fork: createRenderer,
    geometryBytes: () => geometry.bytes() + sky.geometry() + edges.geometry(),
    has: pool.has,
    prepare(p, time) {
      if (directLayer(p) || pool.has(p.id) || !pool.room()) return false;
      const frame = { scale: 1, height: 48, self: false, isolated: true };
      const sink = p.live ? buffer(1, 1) : { drawImage() {}, imageSmoothingEnabled: false };
      paint(sink, p, time, false, frame);
      paint(sink, p, time, true, frame);
      return true;
    },
    layers: pool.size,
    setActiveCount: pool.setActiveCount,
    prune(t) {
      sky.prune();
      living.prune();
      pool.prune(t);
      if (!pool.size()) geometry.clear();
      outlines.prune();
      edges.prune();
    },
    bytes() {
      return pool.bytes() + outlines.bytes() + living.bytes() + sky.bytes() + edges.bytes();
    },
  };
}
