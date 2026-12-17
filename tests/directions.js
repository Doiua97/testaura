// Hold animation time constant while translating the sprite and turning it.
// A second instant checks that normal HD animation has not been frozen.
window.verifyHdWalk = () => {
  const g = document.querySelector('#GAME_CANVAS').getContext('2d');
  const top = hero.getCharacterTop,
    clock = performance.now;
  const start = clock.call(performance);
  function frame(dir, x, y, elapsed) {
    hero.dir = dir;
    move(x);
    hero.getCharacterTop = () => top() + y;
    performance.now = () => start + elapsed;
    if (render().layers !== 2) throw Error('missing HD layers');
    return new Uint32Array(g.getImageData(80 + x, 42 + y, 160, 165).data.buffer);
  }
  try {
    const first = frame('S', 0, 0, 0);
    for (const [dir, x, y] of [
      ['E', 16, 0],
      ['N', 16, -16],
      ['W', 0, -16],
      ['S', 0, 0],
    ]) {
      const step = frame(dir, x, y, 0);
      if (!step.every((v, i) => v === first[i])) throw Error('HD shifted on turn ' + dir);
    }
    return frame('S', 0, 0, 730).some((v, i) => v !== first[i]);
  } finally {
    performance.now = clock;
    hero.getCharacterTop = top;
    move(0);
  }
};

window.verifyDirections = async () => {
  function check(cond, label) {
    if (!cond) throw Error(label);
  }
  const { presets } = await import('/src/catalog.js');
  const images = new Map();
  const pix = (await import('/dist/pixel.js')).createRenderer();
  const hd = (await import('/dist/hd.js')).createRenderer(images);
  const c = document.createElement('canvas');
  c.width = c.height = 320;
  const g = c.getContext('2d', { willReadFrequently: true });
  const group = { surface: null, head: 1 };
  function paint(p, facing, scale = 1, front = false) {
    const r = p.kind === 'hd' ? hd : pix;
    const f = { facing, scale, height: 48, self: false, group };
    g.resetTransform();
    g.clearRect(0, 0, 320, 320);
    g.setTransform(scale, 0, 0, scale, 160, 192);
    r.paint(g, p, 1.72, front, f);
    return g.getImageData(0, 0, 320, 320).data;
  }
  function count(a, x, y, w, h, threshold = 0) {
    let total = 0;
    for (let j = 0; j < h; j++)
      for (let i = 0; i < w; i++) if (a[4 * (320 * (192 + y + j) + 160 + x + i) + 3] > threshold) total++;
    return total;
  }
  for (const p of presets) {
    group.surface = null;
    const h = p.kind === 'hd';
    if (h) {
      const art = new Image();
      art.src = '/assets/' + p.id + '/aura.webp';
      await art.decode();
      images.set(p.id, { art });
    }
    const results = new Set();
    const scale = h ? 0.7 : 1;
    const order = [0, 1, 2, 3, 2, 1, 0];
    const hashes = [];
    for (const dir of order) {
      const back = paint(p, dir, scale),
        front = paint(p, dir, scale, true);
      check(
        back.some((v, i) => i % 4 === 3 && v > 0),
        p.id + ' empty',
      );
      const pair = await Promise.all(
        [back, front].map(async (a) =>
          Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', a))).join('.'),
        ),
      );
      const digest = pair.join('/');
      hashes.push(digest);
      results.add(digest);
      if (p.mount && (dir === 1 || dir === 2)) {
        const near = count(back, dir === 1 ? 10 : -80, -82, 70, 105, 135);
        const far = count(back, dir === 1 ? -80 : 10, -82, 70, 105, 135);
        check(near > 2 * far && near > 150, p.id + ' wrong shoulder ' + near + ' ' + far);
      }
    }
    check(
      results.size === (h ? 1 : 4) &&
        hashes[0] === hashes[6] &&
        hashes[1] === hashes[5] &&
        hashes[2] === hashes[4],
      p.id + (h ? ' HD changed on a turn' : ' stale or identical orientations'),
    );
    (h ? hd : pix).reset();
  }
  const p = presets.find((p) => p.id === 'p01');
  group.surface = null;
  const down = paint(p, 0, 1, true);
  paint(p, 0);
  const one = pix.bytes();
  for (const dir of [1, 2, 3]) paint(p, dir);
  const up = paint(p, 3, 1, true);
  check(count(up, -5, -9, 10, 6, 145) > count(down, -5, -9, 10, 6, 145) + 15, 'tail roots missing');
  check(count(up, -4, -26, 8, 5, 145) > 20, 'gap in the middle of the fan');
  check(count(up, -9, -42, 18, 14, 145) > 65, 'central tail clipped at head');
  check(!count(paint(p, 3), -50, -60, 100, 50, 145), 'duplicate tails behind actor');
  const all = pix.bytes();
  check(all > one, 'profile bytes not counted');
  pix.prune(0);
  group.surface = null;
  paint(p, 0);
  paint(p, 0, 1, true);
  pix.prune(2500);
  check(pix.bytes() === one, 'stale profile memory ' + pix.bytes() + ' / ' + one);
  // Particle positions are the same in both views. Only compare pixels
  // added by the attachment. Use mixed wearer sizes at each shared tick.
  const crop = (effect, f, t, front = true) => {
    g.resetTransform();
    g.clearRect(0, 0, 320, 320);
    g.setTransform(f.scale, 0, 0, f.scale, 160, 192);
    pix.paint(g, effect, t, front, f);
    return g.getImageData(140, 192 - f.height, 40, f.height).data;
  };
  function checkProfile(effect, f, t, lift) {
    const pixels = crop(effect, f, t, false);
    const sign = f.facing === 1 ? 1 : -1;
    const x = 20 + sign * Math.round(f.height * 0.1);
    const y = f.height - Math.round(f.height * lift);
    let joined = false;
    for (let dy = -2; dy <= 1; dy++)
      for (let dx = 0; dx <= 2; dx++) {
        const k = 4 * (40 * (y + dy) + x + sign * dx - (sign < 0 ? 1 : 0));
        if (pixels[k] > 145 && pixels[k + 3] > 150) joined = true;
      }
    check(joined, 'side anchor ' + [effect.id, f.facing, f.height, f.scale, t]);
  }
  let poses = 0;
  for (let i = 0; i < 120; i++) {
    const t = (i + 0.001) / 30;
    for (const height of [40, 48, 64])
      for (const scale of [0.65, 1, 1.45]) {
        const f = { height, scale: (height * scale) / 48, self: false, facing: 0, group };
        const dust = crop(p, f, t);
        f.facing = 3;
        const tails = crop(p, f, t);
        let hips = 0,
          crown = 0,
          covered = 0,
          total = 0;
        for (let j = 3; j < tails.length; j += 4) {
          const x = (Math.abs(((j >> 2) % 40) - 19.5) * 48) / height;
          const y = ((height - Math.floor(j / 160) - 0.5) * 48) / height;
          if (x < 8.5 && y >= 10 && y < 28) total++;
          if (tails[j] < 150 || tails[j] <= dust[j] + 10) continue;
          if (x < 8.5 && y >= 10 && y < 28) covered++;
          if (x < 3 && y >= 4 && y < 9) hips++;
          if (x < 5 && y >= 28 && y < 37) crown++;
        }
        check(
          hips > 5 && covered > 0.6 * total && crown > 8,
          'incomplete rear fan ' + [height, scale, i, hips, covered, total, crown],
        );
        // The dust mask is rasterized before or after scaling, depending on reuse.
        // Compare the fan only where neither particle layer contributes a pixel.
        const own = crop(p, { ...f, self: true }, t);
        const ownDust = crop(p, { ...f, self: true, facing: 0 }, t);
        for (let k = 3; k < tails.length; k += 4) {
          if (dust[k] || ownDust[k]) continue;
          check(
            tails[k] === own[k] &&
              tails[k - 1] === own[k - 1] &&
              tails[k - 2] === own[k - 2] &&
              tails[k - 3] === own[k - 3],
            'shared fan differs from own fan ' + [height, scale, i, k],
          );
        }
        for (const dir of [1, 2]) {
          f.facing = dir;
          checkProfile(p, f, t, 1 / 8);
        }
        poses += 3;
      }
  }
  pix.reset();
  group.surface = null;
  const wings = presets.find((p) => p.id === 'p19');
  let wingPoses = 0;
  // The feather roots meet on the back. The solar disc belongs behind the head.
  for (let i = 0; i < 120; i++) {
    const t = (i + 0.001) / 30;
    for (const height of [40, 48, 64])
      for (const size of [0.65, 1, 1.45]) {
        const f = { height, scale: (height * size) / 48, self: false, facing: 0, group };
        const dust = crop(wings, f, t);
        f.facing = 3;
        const upper = crop(wings, f, t);
        const mid = Math.round((22 * height) / 48);
        const reach = Math.round((9 * height) / 48);
        for (let x = -reach; x < reach; x++) {
          let connected = false;
          for (let y = 1; y <= height; y++) {
            const k = 4 * ((height - y) * 40 + x + 20) + 3;
            if (upper[k] < 150 || upper[k] <= dust[k] + 10) continue;
            if (Math.abs(y - mid) <= (4 * height) / 48) connected = true;
            check(
              Math.abs(x + 0.5) >= (6 * height) / 48 || y < (29 * height) / 48,
              'wing over head ' + [height, size, i, x, y],
            );
          }
          check(connected, 'wing gap ' + [height, size, i, x]);
        }
        for (const dir of [3, 1, 2]) {
          f.facing = dir;
          if (dir === 3) crop(wings, f, t, false);
          else checkProfile(wings, f, t, 22 / 48);
          const discY = 192 - height - Math.round((9 + 3 * Math.cos((i / 30) * 2.7)) * f.scale);
          const disc = g.getImageData(160, discY, 1, 1).data;
          check(
            disc[0] > 230 && disc[1] > 200 && disc[3] > 200,
            'missing solar disc ' + [height, size, i, dir],
          );
          wingPoses++;
        }
      }
  }
  pix.reset();
  // Use real installed renderer callbacks and sprite-relative screen coordinates.
  let now = performance.now();
  performance.now = () => now;
  const ctx = document.querySelector('#GAME_CANVAS').getContext('2d');
  function view(dir, shift = 0) {
    hero.dir = dir;
    move(shift);
    check(render().layers === 2, 'integration layers');
    const a = ctx.getImageData(80 + shift, 72, 160, 110).data;
    let body = 0,
      left = 0,
      right = 0,
      head = 0,
      upper = 0;
    for (let i = 0; i < a.length; i += 4) {
      const x = ((i / 4) % 160) - 80,
        y = Math.floor(i / 640) - 90;
      if (a[i] < 200 || a[i + 3] < 160) continue;
      if (x < -10) left++;
      if (x > 10) right++;
      if (Math.abs(x) < 6 && y >= -10 && y < -3) body++;
      if (Math.abs(x) < 4 && y >= -26 && y < -22) upper++;
      if (Math.abs(x) < 9 && y >= -42 && y < -28) head++;
    }
    return { left, right, body, head, upper };
  }
  const s = view('S'),
    n = view('N'),
    w = view('W'),
    e = view('E');
  check(n.body > s.body + 20 && n.head > 45 && n.upper > 10, 'NI z-order ' + JSON.stringify([s, n]));
  check(w.right > 3 * w.left && e.left > 3 * e.right, 'NI profile');
  check(JSON.stringify(e) === JSON.stringify(view('E', 50)), 'camera turn');
  check(
    requestLog.every((path) => !path.includes('webp')),
    'pixel orientation triggered webp',
  );
  return { count: presets.length, poses, wingPoses, one, all, s, n, w, e };
};
