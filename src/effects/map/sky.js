import { surface } from '../../engine/surface.js';
import { surfaceBytes } from '../../engine/pool.js';
import { createRaster } from './raster.js';

const { sin, cos, PI, abs, round, floor } = Math;
const wave = (v) => sin(v * 2 * PI),
  frac = (x) => x - floor(x),
  glow = (x) => 0.5 + 0.5 * wave(x);
const ease = (x) => {
  x = Math.max(0, Math.min(x, 1));
  return x * x * (3 - 2 * x);
};
const seed = Float64Array.from({ length: 931 }, (_, i) => frac(sin(i * 53.879 + 13.54) * 8734.134));
const tint = {
  c07: ['#004e45', 0.43],
  c08: ['#230530', 0.68],
  c09: ['#17528c', 0.44],
  c10: ['#531756', 0.28],
  c11: ['#a65a14', 0.25],
  c12: ['#24091c', 0.63],
};

// Only small, reusable motifs live in the atlas. Positions, intensities and
// ordering follow the 8-second Thuzal choreography in a 1408 x 791 viewport.
function atlas(art) {
  const image = surface(320, 256),
    ctx = image.getContext('2d'),
    tiles = [];
  let left = 0,
    top = 0,
    bottom = 0;
  function tile(w, h, draw) {
    if (left + w > image.width) {
      left = 0;
      top = bottom;
    }
    if (top + h > image.height) throw Error('Przepełniony atlas nieba');
    ctx.save();
    ctx.translate(left + w / 2, top + h / 2);
    art.tile(ctx, draw);
    ctx.restore();
    tiles.push([left, top, w, h]);
    left += w;
    bottom = Math.max(bottom, top + h);
    return tiles.length - 1;
  }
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
  const beam = tile(42, 96, () => {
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
  });
  const fog = tiles.length;
  for (const c of ['#ffb32a', '#260729', '#55103b', '#fffac5', '#590420', '#5e0b26'])
    tile(40, 40, (a) => a.cloud(0, 0, 20, 20, c, 1));
  const lamp = tile(30, 34, (a) => a.lantern(0, 0, 0, 1));
  const eye = tiles.length;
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
  const bat = tiles.length;
  for (let i = 0; i < 3; i++) tile(16, 12, (a) => a.bat(0, 0, 0.75 + i / 4));
  const flake = tile(12, 12, (a) => a.flake(0, 0, 3, 1));
  const snow = tile(10, 12, (a) => a.ray(-3, 4, 3, -4, '#ffffff', 1));
  const wind = tile(10, 8, (a) => a.ray(-3, 2, 3, -1, '#e2feff', 1));
  const leaf = tiles.length;
  for (let i = -1; i <= 1; i++)
    tile(8, 6, ({ px }) => {
      px(-3, 0, '#ad3d92', 0.63, 6, 3);
      px(-2, -1, '#ff92ca', 1, 5, 3);
      px(i - 3, -2, '#fff2e4', 1, 3, 2);
    });
  const silk = tiles.length;
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 9; j++) tile(14, 12, (a) => a.butterfly(0, 0, 0.75 + j / 16, 0.7, i));
  const feather = tiles.length;
  for (let i = 0; i <= 20; i++) tile(16, 12, (a) => a.feather(0, 0, 0.75 + i / 40, 1));
  const ember = tile(4, 4, ({ px }) => {
    px(0, -2, '#980828', 0.7, 2, 4);
    px(0, -2, '#ff724c', 0.85, 1, 2);
  });
  const dust = tiles.length;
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
    image,
    tiles,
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
export function createSky(art) {
  let sprites,
    veil,
    theme,
    tick = -1,
    used = false,
    batch,
    count = 0,
    ice,
    iceCanvas,
    iceUsed = false;
  function add(i, x, y, a = 1, w, h) {
    if (a <= 0) return;
    const j = count++ * 6,
      t = sprites.tiles[i];
    batch[j] = i;
    batch[j + 1] = round(x + 702 - (w ?? t?.[2] ?? 56) / 2);
    batch[j + 2] = round(y + 408 - (h ?? t?.[3] ?? 32) / 2);
    batch[j + 3] = a;
    batch[j + 4] = w ?? t?.[2] ?? 56;
    batch[j + 5] = h ?? t?.[3] ?? 32;
  }
  function lamp(x, y, p, a, k = 1) {
    add(sprites.lamp, x, y, a, 30 * k, 34 * k);
    add(sprites.flame, x + (round(wave(p) * 2) + 1) * k, y + 8 * k, a, 2 * k, 2 * k);
  }
  function bat(x, y, p) {
    add(sprites.bat + round(2 * glow(p)), x, y);
  }
  function feather(x, y, p, a) {
    add(sprites.feather + round(20 * glow(p)), x, y, a);
  }
  function climate(id, t) {
    const s = sprites;
    if (id === 2) {
      ice ??= createRaster(280, 160, 0, 0);
      iceCanvas ??= surface(280, 160);
      iceUsed = true;
      ice.begin();
      art.ice(ice, t);
      ice.commit(iceCanvas.getContext('2d'));
    }
    for (let j = 0; j < 20; j++) {
      const side = j % 2 ? 1 : -1,
        p = frac(t + seed[j + 170]),
        x = side * (200 + 458 * seed[j + 48]),
        y = 300 - 679 * p,
        a = sin(PI * p) ** 0.84;
      if (id === 0) {
        add(s.fog, x, y, a * 0.29, 98, 106);
        lamp(x, y, p * 4, a, j % 3 ? 1 : 2);
      } else if (id === 1 && j % 3 === 0) {
        const q = glow(t * 2 + j * 0.32),
          h = round(ease(q * 1.52 - 0.41) * 6);
        const X = side * (355 + 250 * seed[j + 911]),
          Y = -319 + 566 * seed[j + 16];
        add(s.fog + 1, X, Y, 0.52 + 0.22 * q, 200, 102);
        add(s.eye + (side > 0 ? 7 : 0) + h, X, Y);
      } else if (id === 2) {
        for (let k = 0; k < 8; k++) {
          const q = frac(p + k / 8),
            X = side * (99 + 535 * seed[j * 17 + k]) + 142 * (0.5 - q),
            Y = -412 + 805 * q;
          add(s.snow, X + 3, Y - 4, 0.72 * sin(PI * q));
          if (k % 4 === 0) add(s.flake, X, Y, 0.78 * sin(PI * q));
        }
        add(-1 - j, side * (697 - 26 * seed[j] - 3), -358 + (665 * j) / 20 - 10);
      } else if (id === 3) {
        for (let k = 0; k < 5; k++) {
          const q = frac(p + k * 0.18),
            X = 1380 * (q - 0.5),
            Y = 640 * (seed[13 * j + k] - 0.5) + 47 * wave(q + j * 0.04);
          add(s.leaf + 1 + round(wave(j + 6 * t)), X + 3, Y, sin(q * PI));
        }
      } else if (id === 4) {
        if (j % 2 === 0) add(s.fog + 3, x, 79 - y, 0.29 * a, 196, 186);
        feather(x, 292 - 680 * (1 - p), p * 4 + j * 0.48, 0.86 * a);
      } else if (id === 5) {
        add(s.fog + 4, x, y, 0.22 * a, 304, 110);
        for (let k = 0; k < 3; k++) {
          const f = frac(t + j * 0.05 + k * 0.04);
          add(s.ember, side * (127 + 600 * f), 214 - 538 * seed[j * 5 + k] - 74 * f);
        }
      }
    }
  }
  function town(id, t) {
    const s = sprites;
    for (let side = -1; side <= 1; side += 2) {
      if (id === 0 || id === 2 || id === 3) {
        for (let j = 0; j < 3; j++) {
          const p = frac(t + 0.33 * j + (side > 0 ? 0.16 : 0)),
            x = side * (590 - 370 * p),
            y = -275 + 219 * j - 36 * wave(p);
          if (id === 0) add(side > 0 ? s.mist : s.mistLeft, x, y, sin(PI * p) * 0.52);
          for (let k = 0; k < 11; k++) {
            const u = k / 10,
              X = x + side * u * 88,
              Y = y - 9 * wave(p * 2 + u * 0.44) + seed[j * 32 + k] * 7,
              alpha = (1 - u * 0.82) * sin(PI * p) * 0.62;
            if (id === 3) add(s.breeze, X + 2, Y, alpha);
            else if (id === 2) add(s.wind, X + 3, Y - 2, alpha);
            else add(s.jade, X + 1, Y + 1, alpha);
          }
        }
      } else if (id === 1) {
        for (let j = 0; j < 3; j++) {
          const x = side * (235 + 114 * j),
            y = -202 + 189 * j,
            amp = 0.48 * glow(t + j * 0.32);
          add(s.fog + 2, x, y, amp, 108, 48);
          add(s.fork, x + 2, y, amp);
        }
      } else if (id === 4) {
        for (let j = 0; j < 5; j++)
          add(
            s.beam,
            side * (125 + 95 * j) + 44 * wave(t + j * 0.07) + 20,
            -122.5,
            0.13 * glow(t + j * 0.37) + 0.07,
            236,
            575,
          );
      } else {
        for (let j = 0; j < 3; j++) {
          const p = frac(t + j * 0.333),
            x = side * (160 + 480 * p),
            y = -80 - 148 * p + 84 * wave(j * 0.31);
          add(s.fog + 5, x, y, sin(p * PI) * 0.21, 168, 76);
          if (p > 0.025 && p < 0.965)
            for (let k = 0; k < 5; k++)
              bat(x + side * k * 14, y + 14 * wave(p * 3 + k * 0.32) - k * 6, 9 * t + k * 0.12);
        }
      }
    }
  }
  function distanceFX(id, t) {
    for (let j = 0; j < 74; j++) {
      const s = j % 2 ? 1 : -1,
        p = frac(t + seed[j + 52]),
        x = s * (120 + seed[j + 42] * 540) + wave(p * 2 + j) * 12;
      const y = (seed[j + 15] - 0.5) * 635 + (p - 0.5) * (id === 2 || id === 4 ? 156 : -155),
        a = sin(p * PI) ** 1.5;
      if (id === 0 && j % 9 === 1) lamp(x, y, p * 2, 0.68 * a);
      else if (id === 2 && j % 4 === 0) add(sprites.flake, x, y, 0.76 * a);
      else if (id === 3 && j % 10 === 0 && a > 0.33)
        add(sprites.silk + 9 * (j % 3) + round(8 * glow(p * 5)), x, y);
      else if (id === 4 && j % 6 === 0) feather(x, y, 2 * p, 0.74 * a);
      else if (id === 5 && j % 8 === 0 && a > 0.5) bat(x, y, 7 * p);
      else add(sprites.dust + id, x + 1, y + 1, a);
    }
  }
  function paint(ctx, p, time, w, h) {
    if (!(w > 0 && h > 0 && Number.isFinite(w + h))) return;
    used = true;
    sprites ??= atlas(art);
    // Maximum is 360 simultaneous elements during the snowstorm.
    batch ??= new Float32Array(360 * 6);
    const [colour, opacity] = tint[p.id];
    if (theme !== p.id) {
      veil ??= surface(176, 99);
      const v = veil.getContext('2d'),
        grad = v.createRadialGradient(702 / 8, 389 / 8, 60 / 8, 702 / 8, 389 / 8, 742 / 8);
      grad.addColorStop(0, colour + '13');
      grad.addColorStop(0.46, colour + '92');
      grad.addColorStop(1, colour);
      v.clearRect(0, 0, 176, 99);
      v.fillStyle = grad;
      v.fillRect(0, 0, 176, 99);
      theme = p.id;
      tick = -1;
    }
    const next = floor(time * 30);
    if (tick !== next) {
      const t = frac(next / 240),
        id = Number(p.id.slice(1)) - 7;
      count = 0;
      climate(id, t);
      town(id, t);
      distanceFX(id, t);
      tick = next;
    }
    ctx.globalAlpha = opacity;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(veil, 0, 0, w, h);
    ctx.scale(w / 1408, h / 791);
    for (let i = 0; i < count * 6; i += 6) {
      const index = batch[i],
        smooth = (index >= sprites.fog && index < sprites.lamp) || index === sprites.beam;
      if (smooth !== ctx.imageSmoothingEnabled) ctx.imageSmoothingEnabled = smooth;
      ctx.globalAlpha = batch[i + 3];
      if (index < 0) {
        const k = -index - 1;
        ctx.drawImage(iceCanvas, (k % 5) * 56, floor(k / 5) * 32, 56, 32, batch[i + 1], batch[i + 2], 56, 32);
      } else {
        const tile = sprites.tiles[index];
        ctx.drawImage(
          sprites.image,
          tile[0],
          tile[1],
          tile[2],
          tile[3],
          batch[i + 1],
          batch[i + 2],
          batch[i + 4],
          batch[i + 5],
        );
      }
    }
  }
  function clearIce() {
    if (iceCanvas) iceCanvas.width = 0;
    iceCanvas = ice = null;
    iceUsed = false;
  }
  function clear() {
    if (veil) veil.width = 0;
    if (sprites) sprites.image.width = 0;
    clearIce();
    sprites = veil = theme = batch = null;
    tick = -1;
    used = false;
  }
  return {
    paint,
    clear,
    bytes: () => surfaceBytes(veil) + surfaceBytes(sprites?.image) + surfaceBytes(iceCanvas),
    geometry: () => (batch?.byteLength ?? 0) + (ice?.bytes ?? 0),
    prune() {
      if (!used) clear();
      else if (!iceUsed) clearIce();
      used = iceUsed = false;
    },
  };
}
