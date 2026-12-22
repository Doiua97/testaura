import { createKit } from "../effects/pixel-kit.js";
import { surface } from "./surface.js";
import { updateLayer } from "./frame.js";
import { effects } from "../auras/pixel.js";
// Animation directions in authored cells are clockwise from south. NI rows are S,W,E,N.
const rows = [0, 3, 1, 2], xs = [0, 1, 0, -1], ys = [1, 0, -1, 0];
// The stop accent lasts 54 ticks. The remaining two seconds of rest have
// identical geometry regardless of the exact time the wearer stopped.
function ageAt(frame, tick) {
  return frame.walking ? 0 : Math.min(54, Math.max(0, tick - Math.round((frame.idleSince ?? 0) * 30)) % 114);
}
export function pose(p, frame, tick) {
  const dir = rows[frame.facing] ?? 0, m = frame.walking ? 1 : 0;
  const age = ageAt(frame, tick);
  // Subtract timestamps as in the preview. Subpixel rounding affects rasterized diagonals.
  const phase = tick / 30 - (tick - age) / 30;
  return {
    t: tick / 30,
    dir,
    side: dir % 2,
    back: dir === 2,
    face: xs[dir],
    dx: m * xs[dir],
    dy: m * ys[dir],
    m,
    p: phase,
    v: m ? 0 : Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, phase / 1.8))), 1.35),
    ground: frame.ground !== false,
    d: p.dark,
    a: p.alt,
    b: p.metal,
    c: p.c,
    h: p.light
  };
}
function render(active, layer, t) {
  const { kit, pass, z } = layer;
  const { g, halo, alpha, box, fr, cos, sin, disc, star, wave, A, ink, PI } = kit;
  const { dx, dy, m, c, b, h } = z;
  g.clearRect(0, 0, 112, 102);
  g.save();
  try {
    g.translate(56, 56);
    g.imageSmoothingEnabled = false;
    if (pass === "ground") {
      halo(0, 10, 42, b, 0.26);
      if (m) for (let j = 0; j < 12; j++) {
        const q = fr(j * 0.357 + t * 0.82), x = (j % 2 ? 7 : -7) - dx * q * 26 + sin(j) * 4, y = 21 - dy * q * 26 - q * 3;
        alpha(1 - q, () => {
          halo(x, y, 5, c);
          box(x, y, h, 2, 1);
        });
      }
    }
    effects[active.p.id](z, pass, kit);
    if (pass === "back" && z.ground) {
      kit.ripple(z);
      disc(0, 22, 12, 3, ink + "ad");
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
  const mask = (frame.facing ?? 0) * 256 + (frame.ground === false ? 128 : 0) + (frame.walking ? 114 : ageAt(frame, tick));
  const poses = active.poses ??= [];
  let free, layer;
  for (let i = index * slots; i < (index + 1) * slots; i++) {
    const item = poses[i];
    if (item?.tick === tick && item.mask === mask) {
      layer = item;
      break;
    }
    if (item && item.tick !== tick) free = i;
    else if (!item) free ??= i;
  }
  if (!layer) {
    const at = free ?? index * slots + slots - 1;
    if (!poses[at]) {
      const g = surface(112, 102).getContext("2d", { willReadFrequently: true });
      poses[at] = { g, kit: createKit(g), tick: -1, pass: ["back", "front", "ground"][index] };
    }
    layer = poses[at];
    layer.z = pose(active.p, frame, tick);
  }
  layer.idle = null;
  const fresh = updateLayer(active, layer, t, index === 1, frame, render, mask);
  if (!frame.isolated && ctx.save) ctx.save();
  try {
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(layer.g.canvas, -56, -78);
  } finally {
    if (!frame.isolated && ctx.save) ctx.restore();
  }
  return fresh;
}
