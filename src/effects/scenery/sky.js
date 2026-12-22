import { createAtlas, createAtmosphere } from '../../engine/atmosphere.js';
import { seed } from '../map/particles.js';
import { themes } from './themes.js';
import { symbol } from './symbols.js';
const { sin, cos, PI, floor } = Math;
const wave = (q) => sin(q * PI * 2),
  fade = (q) => Math.min(1, 5 * q, 5 * (1 - q)),
  fract = (q) => q - floor(q);
function atlas(p, accent, motif) {
  return createAtlas(
    132,
    96,
    (ctx, draw) => draw(ctx),
    (tile) => {
      const icons = [0, 1, 2].map((i) => tile(28, 28, (g) => symbol(g, motif, p, accent, i)));
      const spark = tile(10, 10, (g) => {
        g.fillStyle = p.c;
        g.fillRect(-2, -2, 4, 4);
        g.fillStyle = p.light;
        g.fillRect(-4, -1, 8, 2);
        g.fillRect(-1, -4, 2, 8);
        g.fillStyle = '#fff';
        g.fillRect(-1, -1, 2, 2);
      });
      const point = tile(4, 4, (g) => {
        g.fillStyle = accent;
        g.fillRect(-1, -1, 3, 3);
        g.fillStyle = p.light;
        g.fillRect(-1, -1, 2, 2);
      });
      const glow = tile(
        32,
        32,
        (g) => {
          const v = g.createRadialGradient(0, 0, 0, 0, 0, 15);
          v.addColorStop(0, p.light);
          v.addColorStop(0.24, p.c + 'a0');
          v.addColorStop(1, p.c + '00');
          g.fillStyle = v;
          g.fillRect(-15, -15, 30, 30);
        },
        true,
      );
      const trail = tile(40, 8, (g) => {
        for (let i = 0; i < 18; i++) {
          g.globalAlpha = (18 - i) / 18;
          g.fillStyle = i < 3 ? p.light : p.c;
          g.fillRect(-18 + 2 * i, -1, 2, 2);
        }
      });
      const bubble = tile(14, 14, (g) => {
        g.strokeStyle = p.c;
        g.beginPath();
        g.arc(0, 0, 5, 0, 2 * PI);
        g.stroke();
        g.fillStyle = p.light;
        g.fillRect(-3, -4, 3, 2);
      });
      const petal = tile(10, 8, (g) => {
        g.fillStyle = p.c;
        g.fillRect(-3, -1, 6, 3);
        g.fillRect(-1, -3, 5, 3);
        g.fillStyle = p.light;
        g.fillRect(1, -3, 3, 1);
      });
      const beam = tile(
        32,
        54,
        (g) => {
          const v = g.createLinearGradient(0, -26, 0, 26);
          v.addColorStop(0, p.c + 'e0');
          v.addColorStop(1, p.c + '00');
          g.fillStyle = v;
          g.beginPath();
          g.moveTo(-2, -26);
          g.lineTo(13, -26);
          g.lineTo(-2, 26);
          g.lineTo(-15, 26);
          g.fill();
        },
        true,
      );
      const zig = tile(28, 48, (g) => {
        for (let n = 0; n < 2; n++) {
          g.strokeStyle = n ? p.light : p.c;
          g.lineWidth = n ? 1 : 3;
          g.beginPath();
          for (const [x, y] of [
            [5, -21],
            [-2, -8],
            [4, -9],
            [-6, 5],
            [1, 4],
            [-7, 21],
          ])
            g.lineTo(x, y);
          g.stroke();
        }
      });
      return { icons, spark, point, glow, trail, bubble, petal, beam, zig };
    },
  );
}
function make(p) {
  const [tint, b, , motif, mode] = themes[p.id];
  const water = ['shoal', 'deep', 'fleet'].includes(mode);
  const dusk = ['rise', 'spark', 'lantern', 'spore'].includes(mode);
  const stars = ['chart', 'orbit', 'shower'].includes(mode);
  function distance(s, add, t) {
    for (let i = 0; i < 6; i++) {
      const q = seed[i] + t;
      add(s.glow, 85 + 1230 * seed[i + 8] + 74 * wave(q), i % 2 ? 0 : 792, 0.19 + 0.07 * wave(q), 470, 274);
    }
    if (water || ['solar', 'chime', 'dream', 'fly'].includes(mode))
      for (let i = 0; i < 7; i++)
        add(s.beam, 100 + i * 205 + 45 * wave(t + seed[i]), 120, 0.1 + 0.06 * wave(t + i * 0.29), 130, 445);
    if (mode === 'aurora') {
      for (let i = 0; i < 23; i++) {
        const u = i * 0.094 + t, x = i * 64 + wave(u) * 28;
        add(s.beam, x, 45 + 60 * wave(u), 0.16 + 0.07 * wave(u + t), 110, 295 + 70 * wave(u + 0.4));
      }
    }
    if (mode === 'strike') {
      for (let i = 0; i < 3; i++) {
        const f = fract(t + i / 3);
        if (f < 0.23) {
          const x = 75 + seed[19 + i] * 1200;
          add(s.glow, x, 54, 0.36 * sin((f * PI) / 0.23), 310, 315);
          add(s.zig, x, 85, 0.54 * sin((f * PI) / 0.23), 97, 215);
        }
      }
    }
    if (mode === 'chart') {
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4; i++) {
          const x = 70 + j * 480 + i * 63 + 12 * wave(t + j / 3),
            y = 100 + (j % 2) * 554 + seed[80 + i + j * 4] * 84;
          for (let k = 0; k < 8; k++)
            add(
              s.point,
              x + k * 8,
              y + ((seed[81 + i + j * 4] - seed[80 + i + j * 4]) * 84 * k) / 8,
              0.35,
              2,
              2,
            );
          add(s.spark, x, y, 0.84, 12, 12);
        }
    }
    if (['gate', 'dream', 'fleet', 'lantern', 'solar'].includes(mode)) {
      const size = mode === 'fleet' ? 108 : 80;
      for (let i = 0; i < 2; i++)
        add(
          s.icons[1],
          112 + i * 1184 + 18 * wave(t),
          126 + i * 490 + 16 * wave(t + 0.5 * i),
          0.24,
          size,
          size,
        );
    }
  }
  function drift(s, add, t) {
    for (let i = 0; i < 36; i++) {
      const q = fract(seed[110 + i] + t * ((i % 2) + 1)),
        a = fade(q) * (0.4 + seed[150 + i] * 0.46);
      const x = seed[190 + i] * 1408 + wave(q + seed[i]) * 42,
        y = (water || dusk ? 1 - q : q) * 820 - 14;
      if (water && i % 3 === 0) add(s.bubble, x, y, a, 10 + (i % 9), 10 + (i % 9));
      else if (mode === 'petal' || mode === 'dream')
        add(s.petal, x + 150 * q - 75, y, a, 6 + (i % 7), 4 + (i % 5));
      else if (stars || mode === 'chime')
        add(s.spark, seed[190 + i] * 1408, seed[235 + i] * 792, a, 4 + (i % 6), 4 + (i % 6));
      else if (mode === 'strike') add(s.point, x - q * 120, y, a, 2, 8);
      else add(i % 4 ? s.point : s.spark, x, y, a);
    }
  }
  function parade(s, add, t) {
    const count = mode === 'fleet' ? 4 : mode === 'lantern' || mode === 'petal' ? 12 : 8;
    for (let i = 0; i < count; i++) {
      const r = seed[300 + i],
        q = fract(t + i / count + seed[330 + i] * 0.09),
        v = wave(t * 3 + i * 0.31),
        side = i % 2;
      let x = 88 + 1220 * r + 32 * v,
        y = 842 - q * 900,
        size = 19 + (i % 3) * 5,
        alpha = 0.77 * fade(q);
      switch (mode) {
        case 'strike':
        case 'shower':
          x = 1660 * r + 100 - q * 520;
          y = q * 940 - 80;
          size = mode === 'strike' ? 19 : 31;
          break;
        case 'shoal':
        case 'fly':
        case 'fleet':
          x = 1480 - q * 1552;
          y = (side ? 628 : 134) + (r - 0.5) * 208 + v * (mode === 'fleet' ? 11 : 34);
          if (mode === 'fleet') size = 48;
          if (mode === 'shoal' || mode === 'fleet') add(s.trail, x + 31, y + 5, 0.67 * alpha, 65, 6);
          break;
        case 'chart':
        case 'orbit':
          x = 704 + cos(q * PI * 2) * (495 + 163 * r);
          y = 396 + wave(q) * (282 + 81 * r);
          size = 20 + 10 * r;
          alpha = 0.55 + 0.19 * v;
          break;
        case 'spore':
        case 'aurora':
        case 'dream':
        case 'solar':
        case 'spark':
          x = (side ? 1190 : 20) + 185 * r + 28 * v;
          y = 747 - 245 * q + 45 * wave(i * 0.22);
          alpha *= 0.8;
          break;
        case 'petal':
        case 'drift':
        case 'deal':
          y = q * 902 - 55;
          x += 155 * (q - 0.5);
          break;
        case 'chime':
          x = 83 + i * 171;
          y = 82 + 210 * q + 42 * v;
          break;
        case 'lantern':
          x = 54 + i * 116 + 22 * v;
          size = 20 + (i % 3) * 7;
          break;
        case 'deep':
          size = 28 + (i % 3) * 6;
          break;
      }
      if (Math.abs(x - 704) < 205 && Math.abs(y - 396) < 150)
        alpha *= 0.32 + 0.68 * Math.max(Math.abs(x - 704) / 205, Math.abs(y - 396) / 150);
      if (mode === 'shower')
        for (let j = 1; j <= 6; j++) add(s.point, x + 4 * j, y - 6 * j, alpha * (1 - j / 7), 4, 4);
      const fw = mode === 'deal' || mode === 'drift' ? size * (0.15 + 0.85 * Math.abs(v)) : size;
      add(s.glow, x, y, alpha * 0.57, size * 2.7, size * 2.7);
      add(s.icons[1 + Math.round(v)], x, y, alpha, Math.round(fw), size);
    }
  }
  return createAtmosphere({
    build: () => atlas(p, b, motif),
    width: 1408,
    height: 792,
    originX: 0,
    originY: 0,
    shade: [88, 49, 10, 88, 49, 104],
    definitions: {
      [p.id]: { tint, opacity: 0.38, period: 360, capacity: 176, tracks: [distance, drift, parade] },
    },
  });
}
export function createPixelSky() {
  let active, id;
  function clear() {
    active?.clear();
    active = id = null;
  }
  function select(p) {
    if (id !== p.id) {
      clear();
      active = make(p);
      id = p.id;
    }
    return active;
  }
  return {
    paint(g, p, t, w, h) {
      select(p).paint(g, p, t, w, h);
    },
    prepare(p) {
      return select(p).prepare(p);
    },
    clear,
    prune() {
      active?.prune();
    },
    bytes: () => active?.bytes() ?? 0,
    geometry: () => active?.geometry() ?? 0,
  };
}
