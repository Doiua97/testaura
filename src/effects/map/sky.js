import { surface } from '../../engine/surface.js';
import { surfaceBytes } from '../../engine/pool.js';

const { sin, PI, round, floor } = Math;
const wave = (v) => sin(v * 2 * PI);
const phase = (x) => x - floor(x);
const tint = {
  c07: ['#004e45', 0.43],
  c08: ['#230530', 0.68],
  c09: ['#17528c', 0.44],
  c10: ['#531756', 0.28],
  c11: ['#a65a14', 0.25],
  c12: ['#24091c', 0.63],
};
// The atlas contains only reusable weather sprites, never whole animation frames.
function atlas(art) {
  const image = surface(256, 256),
    ctx = image.getContext('2d'),
    tiles = [];
  let left = 0,
    top = 0,
    bottom = 0;
  function tile(w, h, draw) {
    if (left + w > 256) {
      left = 0;
      top = bottom;
    }
    if (top + h > 256) throw Error('Przepełniony atlas nieba');
    ctx.save();
    ctx.translate(left + w / 2, top + h / 2);
    draw();
    ctx.restore();
    tiles.push([left, top, w, h]);
    left += w;
    bottom = Math.max(bottom, top + h);
  }
  art.tile(ctx, ({ mist, lantern, flake, shard, butterfly, bat, feather, cloud, px, oval, ray }) => {
    tile(72, 40, () => {
      cloud(0, 0, 36, 19, '#ffb32a', 0.51);
      lantern(0, 0, 0, 1);
    });
    tile(76, 24, () => mist(0, 0, 1, 1));
    tile(82, 40, () => cloud(0, 0, 41, 20, '#260729', 0.65));
    for (let k = 0; k <= 5; k++)
      tile(46, 16, () => {
        for (let i = -21; i <= 21; i++) {
          const h = round((1 - (i / 21) ** 2) * k);
          px(i, -h - 2, '#170624', 1, 1, 2 * h + 5);
          px(i, -h, '#fc5b96', 1, 1, 2 * h + 1);
        }
        if (k > 1) {
          oval(0, 0, k, k, '#ffad38');
          oval(0, 0, 2, k, '#160726');
          px(1, -2, 'white');
        }
      });
    tile(12, 12, () => flake(0, 0, 3, 1));
    tile(14, 14, () => ray(-5, 5, 4, -5, '#fff'));
    tile(64, 48, () => {
      for (let i = 0; i < 3; i++) shard(29, 0, -13 - i * 7, -20 + 19 * i, 6);
    });
    tile(8, 6, () => {
      px(-3, 0, '#ad3d92', 0.63, 6, 2);
      px(-2, -1, '#ff92ca', 1, 5, 3);
      px(-1, -2, '#fff2e4', 1, 3, 2);
    });
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 4; j++) tile(18, 16, () => butterfly(0, 0, 0.75 + j / 6, 0.93, i));
    for (let i = 0; i < 6; i++) tile(18, 14, () => feather(0, 0, 0.75 + i / 10, 1));
    for (let i = 0; i < 3; i++) tile(16, 12, () => bat(0, 0, 0.75 + i / 4));
    tile(80, 48, () => cloud(0, 0, 40, 24, '#590420', 0.4));
    tile(80, 48, () => cloud(0, 0, 40, 24, '#fff5b0', 0.46));
    tile(80, 80, () => {
      const v = ctx.createLinearGradient(0, -40, 0, 40);
      v.addColorStop(0, '#ffe074');
      v.addColorStop(1, '#fff7b100');
      ctx.fillStyle = v;
      ctx.beginPath();
      ctx.moveTo(20, -40);
      ctx.lineTo(32, -40);
      ctx.lineTo(-14, 40);
      ctx.lineTo(-39, 40);
      ctx.fill();
    });
  });
  return { image, tiles };
}
export function createSky(art) {
  let sprites,
    veil,
    theme,
    tick = -1,
    width,
    height,
    used = false;
  // Six numbers per instance, allocated once, positions in logical canvas pixels.
  let batch,
    count = 0;
  function add(index, x, y, alpha = 1, w = 0, h = 0) {
    if (alpha < 0.015) return;
    const tile = sprites.tiles[index];
    w ||= tile[2];
    h ||= tile[3];
    const i = count * 6;
    batch[i] = index;
    batch[i + 1] = round(x - w / 2);
    batch[i + 2] = round(y - h / 2);
    batch[i + 3] = alpha;
    batch[i + 4] = w;
    batch[i + 5] = h;
    count++;
  }
  function prepare(id, t, w, h) {
    count = 0;
    const ambient = id === 'c09' ? 160 : id === 'c10' ? 110 : id === 'c08' ? 52 : 64;
    for (let j = 0; j < ambient; j++) {
      const u = phase(0.618033989 * j + 0.165),
        v = phase(0.754877666 * j + 0.533),
        p = phase(t + u);
      const x = (0.015 + 0.97 * v) * w + 12 * wave(p * 2 + j),
        y = h * (1.04 - 1.08 * p),
        alpha = sin(PI * p);
      if (id === 'c07') {
        if (j < 6) add(1, w * phase(t + v), h * u, 0.62 * alpha);
        else if (j < 29) add(0, x, y, alpha, j % 3 ? 58 : 112, j % 3 ? 34 : 64);
        else add(0, x, y, alpha, 18, 10);
      } else if (id === 'c08') {
        if (j < 6) {
          const X = w * (j % 2 ? 0.76 + v * 0.2 : 0.04 + v * 0.2),
            Y = h * (0.12 + u * 0.76),
            q = 0.5 + 0.5 * wave(2 * t + j * 0.32);
          add(2, X, Y, 0.74, 173, 85);
          add(3 + round(q * 5), X, Y, 0.8);
        } else add(2, x, y, 0.52 * alpha, 6, 8);
      } else if (id === 'c09') {
        add(j % 5 ? 10 : 9, x + 92 * (0.5 - p), h - y, alpha * 0.85);
        if (j < 20) add(11, j % 2 ? w : 0, u * h, 0.83, round(75 + 20 * wave(t + v)), 50);
      } else if (id === 'c10') {
        if (j < 11) add(13 + 4 * (j % 3) + round(1.5 + 1.5 * wave(5 * t + j * 0.29)), x, y, alpha);
        else add(12, w * p, h * v + 34 * wave(p + v), alpha);
      } else if (id === 'c11') {
        if (j < 10) add(36, x, 0.36 * h, 0.18 + 0.12 * alpha, 0.14 * w, 0.86 * h);
        else if (j < 26) add(35, x, y, alpha * 0.45, 174, 144);
        else add(25 + round(2.5 + 2.5 * wave(4 * t + u)), x, h - y, alpha);
      } else {
        if (j < 12) add(34, x, y, alpha * 0.55, 240, 92);
        else {
          const k = j >> 2,
            r = phase(t + 0.16 * k),
            side = k % 2 ? -1 : 1;
          add(
            31 + round(1 + wave(8 * t + j * 0.23)),
            w * (0.5 + side * (0.04 + 0.48 * r)) + 14 * (j % 4),
            h * (0.15 + 0.72 * phase(k * 0.618) - 0.12 * r) + 16 * wave(2 * r + j * 0.12),
            sin(PI * r),
          );
        }
      }
    }
  }
  function paint(ctx, p, time, w, h) {
    if (!(w > 0 && h > 0 && Number.isFinite(w + h))) return;
    used = true;
    sprites ??= atlas(art);
    batch ??= new Float32Array(192 * 6);
    const [colour, opacity] = tint[p.id];
    if (theme !== p.id) {
      veil ??= surface(192, 128);
      const v = veil.getContext('2d'),
        grad = v.createRadialGradient(96, 64, 9, 96, 64, 106);
      grad.addColorStop(0, colour + '13');
      grad.addColorStop(0.46, colour + '92');
      grad.addColorStop(1, colour);
      v.clearRect(0, 0, 192, 128);
      v.fillStyle = grad;
      v.fillRect(0, 0, 192, 128);
      theme = p.id;
      tick = -1;
    }
    const next = floor(time * 30);
    if (tick !== next || w !== width || h !== height) {
      prepare(p.id, (next % 240) / 240, w, h);
      tick = next;
      width = w;
      height = h;
    }
    ctx.globalAlpha = opacity;
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(veil, 0, 0, w, h);
    ctx.imageSmoothingEnabled = false;
    for (let i = 0; i < count * 6; i += 6) {
      const tile = sprites.tiles[batch[i]];
      ctx.globalAlpha = batch[i + 3];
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
  function clear() {
    if (veil) veil.width = 0;
    if (sprites) sprites.image.width = 0;
    sprites = veil = theme = batch = null;
    tick = -1;
    used = false;
  }
  return {
    paint,
    clear,
    bytes: () => surfaceBytes(veil) + surfaceBytes(sprites?.image),
    geometry: () => batch?.byteLength ?? 0,
    prune() {
      if (!used) clear();
      used = false;
    },
  };
}
