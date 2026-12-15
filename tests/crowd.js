window.setupCrowd = ([mode, N, run]) => {
  const ids = [
    'whisper',
    'elements',
    'wraith',
    'guardian',
    'dunes',
    'nocturne',
    'abyss',
    'astral',
    'blood',
    'dragon',
    'ice',
    'time',
    'phoenix',
    'storm',
    'reaper',
    'grove',
    'rider',
    ...Array.from({ length: 20 }, (_, i) => 'p' + String(i + 1).padStart(2, '0')),
  ];
  const onlyPix = mode === 'pixel',
    onlyHD = mode === 'hd',
    same = mode === 'same';

  window.c = document.querySelector('#GAME_CANVAS');
  c.width = 1080;
  c.height = 850;
  window.g = c.getContext('2d', { willReadFrequently: true });
  window.realNow = performance.now.bind(performance);
  window.clock = 10005;
  performance.now = () => clock;
  showOthers(N - 1);
  window.actors = [hero, ...extras];
  const byPreset = Array.from({ length: 37 }, () => []);
  for (let j = 20; j < 2000; j++) {
    let hash = 1;
    for (const char of String(j)) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
    byPreset[(hash >>> 0) % 37].push(j);
  }
  const heroIndex = ids.indexOf(saved.id);
  let others = onlyPix
    ? Array.from({ length: 16 }, (_, i) => 18 + ((i + run * 6) % 19))
    : Array.from({ length: onlyHD ? 17 : 37 }, (_, i) => i).filter((i) => i !== heroIndex);
  const all = [heroIndex, ...others];
  // Permute the catalogue without repetitions in each group of 37.
  const order = (i) => (i === 0 ? heroIndex : all[(i * [13, 11, 7][run % 3]) % all.length]);
  const cols = Math.ceil(Math.sqrt(N * 1.25)),
    rows = Math.ceil(N / cols);
  const center = Math.floor(rows / 2) * cols + Math.floor(cols / 2);
  const coords = (i) => [
    40 + ((i % cols) * (c.width - 80)) / (cols - 1),
    90 + (Math.floor(i / cols) * (c.height - 175)) / (rows - 1),
  ];
  let dist = new Map();
  const [hx, hy] = coords(center);
  actors.forEach((h, i) => {
    const [x, y] = coords(i === 0 ? center : i === center ? 0 : i);
    h.getCharacterLeft = () => Math.round(x) - 16;
    h.getCharacterTop = () => Math.round(y);
    h.getOrder = () => y / 32 + 0.5;
    const k = same ? 6 : order(i);
    if (mode === 'extreme' && i > 0) h.fh = [32, 48, 64, 80, 96][i % 5];
    if (mode === 'sizes' && i > 0) h.fh = [40, 48, 56][i % 3];
    if (i > 0 && !same) h.d.id = byPreset[k].pop();
    const d = Math.hypot(x - hx, y - hy) / 32,
      id = ids[k];
    dist.set(id, Math.min(d, dist.get(id) ?? Infinity));
  });
  const byId = new Map(extras.map((h) => [h.d.id, h]));
  Engine.others = { getById: (id) => byId.get(id) };
  if (byId.size !== N - 1 || byId.has(undefined)) throw Error('Missing id');

  window.frame = (use = true) => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, c.width, c.height);
    list = [...actors];
    if (use) for (const f of callbacks.get('draw') || []) f();
    list.sort((a, b) => a.getOrder() - b.getOrder());
    for (const l of list) l.draw(g);
    const drawsDone = realNow();
    g.getImageData(0, 0, 1, 1);
    return drawsDone;
  };
  window.runFrames = (n, active = true) => {
    let a = [],
      additions = allocations,
      reqs = requestLog.length;
    for (let i = 0; i < n; i++) {
      clock += 1000 / 60;
      const start = realNow(),
        end = frame(active),
        flush = realNow();
      a.push([end - start, flush - start]);
    }
    return {
      a,
      allocations: allocations - additions,
      network: requestLog.length - reqs,
      layers: list.length - N,
    };
  };
  const ui = document.querySelector('#doiua-aura-lab').shadowRoot;
  // Compare HD runs at the same physical size even if the baseline still has an HD slider.
  const scale = ui.querySelector('#aura-size');
  if ((same || onlyHD) && scale && !scale.disabled) {
    scale.value = 70;
    scale.dispatchEvent(new Event('input'));
  }
  ui.querySelector('#simulate').click();
  const range = ui.querySelector('#limit');
  // The old release has a 32-person UI limit. Only extend that slider on the test page.
  if (+range.max === 32) {
    range.max = N;
    range.value = N - 1;
    range.dispatchEvent(new Event('input'));
  }
  const sel = ui.querySelector('#sim-mode');
  sel.value = same ? 'same' : 'mixed';
  sel.dispatchEvent(new Event('change'));
  return dist.size;
};
