import { seed } from './particles.js';
import { createAtmosphere, createAtlas } from '../../engine/atmosphere.js';
const { sin, cos, PI, abs, round, floor } = Math;
const wave = (v) => sin(v * 2 * PI),
  frac = (x) => x - floor(x),
  glow = (x) => 0.5 + 0.5 * wave(x);
const ease = (x) => {
  x = Math.max(0, Math.min(x, 1));
  return x * x * (3 - 2 * x);
};
// Only small, reusable motifs live in the atlas. Positions, intensities and
// ordering follow the 8-second Thuzal choreography in a 1408 x 791 viewport.
function motifs(tile, ctx, next) {
  const mist = tile(76, 24, (a) => a.mist(0, 0, 1, 1));
  const mistLeft = tile(76, 24, (a) => a.mist(0, 0, -1, 1));
  const fork = tile(80, 48, ({ ray }) => {
    for (let k = 0; k < 3; k++) {
      for (let r = 1; r >= 0; r--) {
        let x = 0,
          y = 0;
        for (let i = 1; i < 8; i++) {
          const a = 2 * PI * (0.33 * k + 0.05 * wave(i * 1.35)),
            u = cos(a) * i * 6,
            v = sin(a) * i * 6 * 0.52;
          ray(x - 2, y, u - 2, v, r ? '#1c052c' : '#da196f', 1, r);
          x = u;
          y = v;
        }
      }
    }
  });
  const beam = tile(
    42,
    96,
    () => {
      const v = ctx.createLinearGradient(0, -46, 0, 48);
      v.addColorStop(0, '#ffe074');
      v.addColorStop(1, '#fff7b100');
      ctx.fillStyle = v;
      ctx.beginPath();
      ctx.moveTo(15, -48);
      ctx.lineTo(21, -48);
      ctx.lineTo(-8, 48);
      ctx.lineTo(-21, 48);
      ctx.fill();
    },
    true,
  );
  const fog = next();
  for (const c of ['#ffb32a', '#260729', '#55103b', '#fffac5', '#590420', '#5e0b26'])
    tile(40, 40, (a) => a.cloud(0, 0, 20, 20, c, 1), true);
  const lamp = tile(30, 34, (a) => a.lantern(0, 0, 0, 1));
  const eye = next();
  for (const s of [-1, 1])
    for (let h = 0; h <= 6; h++)
      tile(48, 18, ({ px, oval }) => {
        for (let i = -22; i <= 22; i++) {
          const v = round(h * (1 - abs(i / 22) ** 1.25));
          px(i, -v - 2, '#170624', 0.72, 1, 2 * v + 5);
          px(i, -v, '#fc5b96', 0.75, 1, 2 * v + 1);
        }
        if (h > 1) {
          oval(-s * 3, 0, h, h, '#ffad38', 0.94);
          oval(-s * 3, 0, 2, h, '#160726');
          px(1 - s * 3, -2, '#ffffff');
        }
      });
  const bat = next();
  for (let i = 0; i < 3; i++) tile(16, 12, (a) => a.bat(0, 0, 0.75 + i / 4));
  const flake = tile(12, 12, (a) => a.flake(0, 0, 3, 1));
  const snow = tile(10, 12, (a) => a.ray(-3, 4, 3, -4, '#ffffff', 1));
  const wind = tile(10, 8, (a) => a.ray(-3, 2, 3, -1, '#e2feff', 1));
  const leaf = next();
  for (let i = -1; i <= 1; i++)
    tile(8, 6, ({ px }) => {
      px(-3, 0, '#ad3d92', 0.63, 6, 3);
      px(-2, -1, '#ff92ca', 1, 5, 3);
      px(i - 3, -2, '#fff2e4', 1, 3, 2);
    });
  const silk = next();
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 9; j++) tile(14, 12, (a) => a.butterfly(0, 0, 0.75 + j / 16, 0.7, i));
  const feather = next();
  for (let i = 0; i <= 20; i++) tile(16, 12, (a) => a.feather(0, 0, 0.75 + i / 40, 1));
  const ember = tile(4, 4, ({ px }) => {
    px(0, -2, '#980828', 0.7, 2, 4);
    px(0, -2, '#ff724c', 0.85, 1, 2);
  });
  const dust = next();
  for (const [base, c] of [
    ['#02463e', '#6affbb'],
    ['#250c35', '#eb91ff'],
    ['#17477e', '#72d7ff'],
    ['#48205b', '#eea1ff'],
    ['#704117', '#ffc855'],
    ['#210f25', '#ff5968'],
  ])
    tile(4, 4, ({ px }) => {
      px(-1, -1, base, 0.53, 2, 3);
      px(0, -1, c, 1, 2, 2);
    });
  const breeze = tile(6, 4, ({ px }) => {
    px(-2, 0, '#ab3177', 1, 4, 2);
    px(-1, -1, '#ffb4de', 1, 3, 2);
  });
  const jade = tile(2, 2, ({ px }) => px(-1, -1, '#169863', 1, 2, 2));
  const flame = tile(2, 2, ({ px }) => px(-1, -1, '#ffcf41', 1, 1, 2));
  return {
    mist,
    mistLeft,
    beam,
    fog,
    fork,
    lamp,
    eye,
    bat,
    flake,
    snow,
    wind,
    leaf,
    silk,
    feather,
    ember,
    dust,
    breeze,
    jade,
    flame,
  };
}
function lamp(sprites, add, x, y, p, a, k = 1) {
  add(sprites.lamp, x, y, a, 30 * k, 34 * k);
  add(sprites.flame, x + (round(wave(p) * 2) + 1) * k, y + 8 * k, a, 2 * k, 2 * k);
}
function bat(sprites, add, x, y, p) {
  add(sprites.bat + round(2 * glow(p)), x, y);
}
function feather(sprites, add, x, y, p, a) {
  add(sprites.feather + round(20 * glow(p)), x, y, a);
}

// All three tracks write into the same reusable list. No emitter owns a clock or a canvas.
// Shared across themes, including changes in the owner of the sky.
const climateX = Array.from({ length: 20 }, (_, j) => (j % 2 ? 1 : -1) * (200 + 458 * seed[j + 48]));
const dustPath = Array.from({ length: 74 }, (_, j) => ({
  phase: seed[j + 52],
  x: (j % 2 ? 1 : -1) * (120 + seed[j + 42] * 540),
  y: (seed[j + 15] - 0.5) * 635,
}));
const trailPath = Array.from({ length: 33 }, (_, i) => {
  const j = floor(i / 11),
    k = i % 11,
    u = k / 10;
  return { offset: u * 88, angle: u * 0.44, y: seed[j * 32 + k] * 7, a: 1 - u * 0.82 };
});
function climate(emit) {
  return (s, add, t) => {
    for (let j = 0; j < 20; j++) {
      const side = j % 2 ? 1 : -1,
        p = frac(t + seed[j + 170]);
      emit(s, add, t, j, side, p, climateX[j], 300 - 679 * p);
    }
  };
}
function sides(emit) {
  return (s, add, t) => {
    for (let side = -1; side <= 1; side += 2) emit(s, add, t, side);
  };
}
function trails(key, dx, dy, mist = false) {
  return sides((s, add, t, side) => {
    for (let j = 0; j < 3; j++) {
      const p = frac(t + 0.33 * j + (side > 0 ? 0.16 : 0)),
        x = side * (590 - 370 * p),
        y = -275 + 219 * j - 36 * wave(p),
        light = sin(PI * p);
      if (mist) add(side > 0 ? s.mist : s.mistLeft, x, y, light * 0.52);
      for (let k = 0; k < 11; k++) {
        const path = trailPath[j * 11 + k],
          X = x + side * path.offset,
          Y = y - 9 * wave(p * 2 + path.angle) + path.y;
        add(s[key], X + dx, Y + dy, path.a * light * 0.62);
      }
    }
  });
}
function distance(index, span, accent) {
  return (sprites, add, t) => {
    for (let j = 0; j < 74; j++) {
      const path = dustPath[j],
        p = frac(t + path.phase);
      const x = path.x + wave(p * 2 + j) * 12;
      const y = path.y + (p - 0.5) * span,
        a = sin(p * PI) ** 1.5;
      if (!accent?.(sprites, add, j, x, y, p, a)) add(sprites.dust + index, x + 1, y + 1, a);
    }
  };
}
function theme(tint, opacity, capacity, tracks, sheet) {
  return { tint, opacity, capacity, period: 240, tracks, sheet };
}
export function createSky(art, recipes) {
  const skies = {
    jade: theme('#004e45', 0.43, 224, [
      climate((s, add, t, j, side, p, x, y) => {
        const a = sin(PI * p) ** 0.84;
        add(s.fog, x, y, a * 0.29, 98, 106);
        lamp(s, add, x, y, p * 4, a, j % 3 ? 1 : 2);
      }),
      trails('jade', 1, 1, true),
      distance(0, -155, (s, add, j, x, y, p, a) => {
        if (j % 9 !== 1) return;
        lamp(s, add, x, y, p * 2, 0.68 * a);
        return true;
      }),
    ]),
    abyss: theme('#230530', 0.68, 112, [
      climate((s, add, t, j, side, p, x, y) => {
        if (j % 3 !== 0) return;
        const q = glow(t * 2 + j * 0.32),
          h = round(ease(q * 1.52 - 0.41) * 6);
        const X = side * (355 + 250 * seed[j + 911]),
          Y = -319 + 566 * seed[j + 16];
        add(s.fog + 1, X, Y, 0.52 + 0.22 * q, 200, 102);
        add(s.eye + (side > 0 ? 7 : 0) + h, X, Y);
      }),
      sides((s, add, t, side) => {
        for (let j = 0; j < 3; j++) {
          const x = side * (235 + 114 * j),
            y = -202 + 189 * j,
            amp = 0.48 * glow(t + j * 0.32);
          add(s.fog + 2, x, y, amp, 108, 48);
          add(s.fork, x + 2, y, amp);
        }
      }),
      distance(1, -155),
    ]),
    ice: theme(
      '#17528c',
      0.44,
      360,
      [
        climate((s, add, t, j, side, p, x, y) => {
          for (let k = 0; k < 8; k++) {
            const q = frac(p + k / 8),
              X = side * (99 + 535 * seed[j * 17 + k]) + 142 * (0.5 - q),
              Y = -412 + 805 * q;
            const light = sin(PI * q);
            add(s.snow, X + 3, Y - 4, 0.72 * light);
            if (k % 4 === 0) add(s.flake, X, Y, 0.78 * light);
          }
          add(-1 - j, side * (697 - 26 * seed[j] - 3), -358 + (665 * j) / 20 - 10);
        }),
        trails('wind', 3, -2),
        distance(2, 156, (s, add, j, x, y, p, a) => {
          if (j % 4) return;
          add(s.flake, x, y, 0.76 * a);
          return true;
        }),
      ],
      { columns: 5, rows: 4, w: 56, h: 32, paint: art.ice },
    ),
    garden: theme('#531756', 0.28, 260, [
      climate((s, add, t, j, side, p, x, y) => {
        for (let k = 0; k < 5; k++) {
          const q = frac(p + k * 0.18),
            X = 1380 * (q - 0.5),
            Y = 640 * (seed[13 * j + k] - 0.5) + 47 * wave(q + j * 0.04);
          add(s.leaf + 1 + round(wave(j + 6 * t)), X + 3, Y, sin(q * PI));
        }
      }),
      trails('breeze', 2, 0),
      distance(3, -155, (s, add, j, x, y, p, a) => {
        if (j % 10 || a <= 0.33) return;
        add(s.silk + 9 * (j % 3) + round(8 * glow(p * 5)), x, y);
        return true;
      }),
    ]),
    light: theme('#a65a14', 0.25, 128, [
      climate((s, add, t, j, side, p, x, y) => {
        const a = sin(PI * p) ** 0.84;
        if (j % 2 === 0) add(s.fog + 3, x, 79 - y, 0.29 * a, 196, 186);
        feather(s, add, x, 292 - 680 * (1 - p), p * 4 + j * 0.48, 0.86 * a);
      }),
      sides((s, add, t, side) => {
        for (let j = 0; j < 5; j++)
          add(
            s.beam,
            side * (125 + 95 * j) + 44 * wave(t + j * 0.07) + 20,
            -122.5,
            0.13 * glow(t + j * 0.37) + 0.07,
            236,
            575,
          );
      }),
      distance(4, 156, (s, add, j, x, y, p, a) => {
        if (j % 6) return;
        feather(s, add, x, y, 2 * p, 0.74 * a);
        return true;
      }),
    ]),
    night: theme('#24091c', 0.63, 196, [
      climate((s, add, t, j, side, p, x, y) => {
        const a = sin(PI * p) ** 0.84;
        add(s.fog + 4, x, y, 0.22 * a, 304, 110);
        for (let k = 0; k < 3; k++) {
          const f = frac(t + j * 0.05 + k * 0.04);
          add(s.ember, side * (127 + 600 * f), 214 - 538 * seed[j * 5 + k] - 74 * f);
        }
      }),
      sides((s, add, t, side) => {
        for (let j = 0; j < 3; j++) {
          const p = frac(t + j * 0.333),
            x = side * (160 + 480 * p),
            y = -80 - 148 * p + 84 * wave(j * 0.31);
          add(s.fog + 5, x, y, sin(p * PI) * 0.21, 168, 76);
          if (p > 0.025 && p < 0.965)
            for (let k = 0; k < 5; k++)
              bat(s, add, x + side * k * 14, y + 14 * wave(p * 3 + k * 0.32) - k * 6, 9 * t + k * 0.12);
        }
      }),
      distance(5, -155, (s, add, j, x, y, p, a) => {
        if (j % 8 || a <= 0.5) return;
        bat(s, add, x, y, 7 * p);
        return true;
      }),
    ]),
  };
  const definitions = {};
  for (const [id, { sky }] of Object.entries(recipes)) {
    if (!Object.hasOwn(skies, sky)) throw Error(id + ': scenery.sky ' + sky);
    definitions[id] = skies[sky];
  }
  return createAtmosphere({
    build: () => createAtlas(320, 256, art.tile, motifs),
    definitions,
    width: 1408,
    height: 791,
    originX: 702,
    originY: 408,
    shade: [702 / 8, 389 / 8, 60 / 8, 702 / 8, 389 / 8, 742 / 8],
  });
}
