import { waterOpacity } from "./outfit.js";
import { createKit } from "../effects/pixel-kit.js";
import { surface } from "./surface.js";
import { updateLayer } from "./frame.js";
import { effects } from "../auras/pixel.js";
// Animation directions in authored cells are clockwise from south. NI rows are S,W,E,N.
const rows = [0, 3, 1, 2], xs = [0, 1, 0, -1], ys = [1, 0, -1, 0];
// Each bit denotes one NI row. Intersect the rows which yield the same
// value for every direction component actually read by this drawing pass.
// A newly authored pass reading dir automatically requires an exact match.
class Direction {
  constructor(row) {
    this.row = row;
    this.compatible = 15;
  }
  get dir() {
    this.compatible &= 1 << this.row;
    return rows[this.row];
  }
  get side() {
    const side = rows[this.row] % 2;
    this.compatible &= side ? 6 : 9;
    return side;
  }
  get back() {
    const back = this.row === 3;
    this.compatible &= back ? 8 : 7;
    return back;
  }
  get face() {
    const x = xs[rows[this.row]];
    this.compatible &= x ? 1 << this.row : 9;
    return x;
  }
  get dx() {
    return this.m * this.face;
  }
  get dy() {
    const y = ys[rows[this.row]];
    this.compatible &= y ? 1 << this.row : 6;
    return this.m * y;
  }
}
// The stop accent lasts 54 ticks. The remaining two seconds of rest have
// identical geometry regardless of the exact time the wearer stopped.
function ageAt(frame, tick) {
  return frame.walking ? 0 : Math.min(54, Math.max(0, tick - Math.round((frame.idleSince ?? 0) * 30)) % 114);
}
export function pose(p, frame, tick) {
  const m = frame.walking ? 1 : 0;
  const age = ageAt(frame, tick);
  // Subtract timestamps as in the preview. Subpixel rounding affects rasterized diagonals.
  const phase = tick / 30 - (tick - age) / 30;
  const z = new Direction(frame.facing ?? 0);
  z.t = tick / 30;
  z.m = m;
  z.act = frame.action ?? {run:m, bend:0, q:-1};
  z.p = phase;
  z.v = m ? 0 : Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, phase / 1.8))), 1.35);
  z.floorOpacity = frame.submerged ? waterOpacity : 1;
  z.ground = frame.ground !== false;
  z.d = p.dark;
  z.a = p.alt;
  z.b = p.metal;
  z.c = p.c;
  z.h = p.light;
  return z;
}
function render(active, layer, t) {
  const { kit, pass, z } = layer;
  const { g, halo, alpha, box, fr, cos, sin, disc, star, wave, A, ink, PI } = kit;
  const { m, c, b, h } = z;
  g.clearRect(0, 0, 112, 102);
  g.save();
  try {
    g.translate(56, 56);
    g.imageSmoothingEnabled = false;
    if (pass === "ground") {
      halo(0, 10, 42, b, 0.26);
      if (m) for (let j = 0; j < 12; j++) {
        const q = fr(j * 0.357 + t * 0.82), x = (j % 2 ? 7 : -7) - z.dx * q * 26 + sin(j) * 4, y = 21 - z.dy * q * 26 - q * 3;
        alpha(1 - q, () => {
          halo(x, y, 5, c);
          box(x, y, h, 2, 1);
        });
      }
    }
    effects[active.p.id](z, pass, kit);
    if (pass === "back" && z.ground) {
      kit.floor(z, () => {
        kit.ripple(z);
        disc(0, 22, 12, 3, ink + "ad");
      });
    }
    if (pass === "front") for (let j = 0; j < 4; j++) {
      const angle = t * 0.8 + j * PI / 2, x = cos(angle) * 18, y = sin(angle) * 22;
      if (A(x) < 11) continue;
      alpha(wave(t * 3 + j) * 0.82, () => {
        halo(x, y, 7, c, 0.6);
        star(x, y, h, 1);
      });
    }
  } finally {
    g.restore();
  }
}
// Retain only concurrent variants. Recycle a previous tick's surface before allocating another.
// Overflow renders immediately and still uses the shared pool's expiry/byte accounting.
const slots = 6;
export function drawScene(ctx, active, t, frame, index) {
  const tick = Math.floor(t * 30);
  const row = frame.facing ?? 0;
  // Only an explicitly time-independent floor at rest can cross ticks.
  // Movement always adds a live trail. The same surface is recycled.
  const fixed = index === 2 && active.p.staticGround && !frame.walking;
  // Whole ground surfaces are dimmed at composition and remain shareable.
  const state = (index !== 2 && frame.submerged ? 256 : 0) + (frame.ground === false ? 128 : 0) + (frame.walking ? 114 : fixed ? 115 : ageAt(frame, tick));
  const poses = active.poses ??= [];
  let free, layer;
  for (let i = index * slots; i < (index + 1) * slots; i++) {
    const item = poses[i];
    if (item && item.progress === (frame.action?.q ?? -1) &&
        item.run === frame.action?.run && item.bend === frame.action?.bend && (item.tick === tick || fixed) && (item.mask & 511) === state && (item.z.compatible & (1 << row))) {
      if (fixed) item.tick = tick;
      layer = item;
      break;
    }
    if (item && item.tick !== tick) free = i;
    else if (!item) free ??= i;
  }
  let fresh = false;
  if (!layer) {
    const at = free ?? index * slots + slots - 1;
    if (!poses[at]) {
      const g = surface(112, 102).getContext("2d", { willReadFrequently: true });
      poses[at] = { g, kit: createKit(g), tick: -1, pass: ["back", "front", "ground"][index] };
    }
    layer = poses[at];
    layer.progress = frame.action?.q ?? -1;
    layer.run = frame.action?.run;
    layer.bend = frame.action?.bend;
    // A pose slot can be reused by different actors even within a single tick.
    layer.tick = -1;
    layer.z = pose(active.p, frame, tick);
    fresh = updateLayer(active, layer, t, index === 1, frame, render, row * 512 + state);
  }
  layer.idle = null;
  if (!frame.isolated && ctx.save) ctx.save();
  try {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(layer.g.canvas, -56, -78);
  } finally {
    if (!frame.isolated && ctx.save) ctx.restore();
  }
  return fresh;
}
