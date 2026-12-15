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
      results.size === 4 && hashes[0] === hashes[6] && hashes[1] === hashes[5] && hashes[2] === hashes[4],
      p.id + ' stale or identical orientations',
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
  check(count(up, -5, -15, 10, 5, 145) > count(down, -5, -15, 10, 5, 145) + 15, 'tail roots missing');
  check(!count(up, -4, -26, 8, 5, 145), 'solid band on upper back');
  check(!count(up, -9, -42, 18, 14), 'tail covers head');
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
  const crop = (f, t) => {
    g.resetTransform();
    g.clearRect(0, 0, 320, 320);
    g.setTransform(f.scale, 0, 0, f.scale, 160, 192);
    pix.paint(g, p, t, true, f);
    return g.getImageData(140, 192 - f.height, 40, f.height).data;
  };
  let poses = 0;
  for (let i = 0; i < 120; i++) {
    const t = (i + 0.001) / 30;
    for (const height of [40, 48, 64])
      for (const scale of [0.65, 1, 1.45]) {
        const f = { height, scale: (height * scale) / 48, self: false, facing: 0, group };
        const dust = crop(f, t);
        f.facing = 3;
        const tails = crop(f, t);
        let hips = 0,
          covered = 0,
          total = 0;
        for (let j = 3; j < tails.length; j += 4) {
          const x = (Math.abs(((j >> 2) % 40) - 19.5) * 48) / height;
          const y = ((height - Math.floor(j / 160) - 0.5) * 48) / height;
          if (x < 8.5 && y >= 10 && y < 28) total++;
          if (tails[j] < 150 || tails[j] <= dust[j] + 10) continue;
          if (x < 8.5 && y >= 10 && y < 28) covered++;
          if (x < 3 && y >= 10 && y < 15) hips++;
          check(!(x < 8.5 && y >= 27 && y < 43), 'tail above shoulders');
          check(!(x < 4 && y >= 22 && y < 27), 'band across middle of back');
        }
        check(hips > 5 && covered < 0.65 * total, 'hip anchor ' + [height, scale, i, hips, covered, total]);
        poses++;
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
      if (Math.abs(x) < 6 && y >= -16 && y < -9) body++;
      if (Math.abs(x) < 4 && y >= -26 && y < -22) upper++;
      if (Math.abs(x) < 9 && y >= -42 && y < -28) head++;
    }
    return { left, right, body, head, upper };
  }
  const s = view('S'),
    n = view('N'),
    w = view('W'),
    e = view('E');
  check(n.body > s.body + 20 && !n.head && !n.upper, 'NI z-order ' + JSON.stringify([s, n]));
  check(w.right > 3 * w.left && e.left > 3 * e.right, 'NI profile');
  check(JSON.stringify(e) === JSON.stringify(view('E', 50)), 'camera turn');
  check(
    requestLog.every((path) => !path.includes('webp')),
    'pixel orientation triggered webp',
  );
  return { count: presets.length, poses, one, all, s, n, w, e };
};
