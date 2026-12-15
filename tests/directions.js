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
  check(count(up, -9, -26, 18, 14, 145) > count(down, -9, -26, 18, 14, 145) + 100, 'tail roots missing');
  check(!count(up, -9, -42, 18, 14), 'tail covers head');
  const all = pix.bytes();
  check(all > one, 'profile bytes not counted');
  pix.prune(0);
  group.surface = null;
  paint(p, 0);
  paint(p, 0, 1, true);
  pix.prune(2500);
  check(pix.bytes() === one, 'stale profile memory ' + pix.bytes() + ' / ' + one);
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
      head = 0;
    for (let i = 0; i < a.length; i += 4) {
      const x = ((i / 4) % 160) - 80,
        y = Math.floor(i / 640) - 90;
      if (a[i] < 200 || a[i + 3] < 160) continue;
      if (x < -10) left++;
      if (x > 10) right++;
      if (Math.abs(x) < 9 && y >= -26 && y < -12) body++;
      if (Math.abs(x) < 9 && y >= -42 && y < -28) head++;
    }
    return { left, right, body, head };
  }
  const s = view('S'),
    n = view('N'),
    w = view('W'),
    e = view('E');
  check(n.body > s.body + 70 && !n.head, 'NI z-order ' + JSON.stringify([s, n]));
  check(w.right > 3 * w.left && e.left > 3 * e.right, 'NI profile');
  check(JSON.stringify(e) === JSON.stringify(view('E', 50)), 'camera turn');
  check(
    requestLog.every((path) => !path.includes('webp')),
    'pixel orientation triggered webp',
  );
  return { count: presets.length, one, all, s, n, w, e };
};
