window.verifyDynamics = async () => {
  const { createEngine } = await import('/src/engine/index.js');
  const { createMapAdapter } = await import('/src/integration/map.js');
  const { presets } = await import('/src/catalog.js');
  const {template} = await import('/tools/effects.mjs');
  const pixel = { ...presets.find((p) => p.id === 'p01'), effects: template('all') },
    second = { ...presets.find(p => p.art), effects: {...pixel.effects, trail: {...pixel.effects.trail, count:14}} };
  const runtime = createEngine({
    loadModule: (id) => import('/dist/' + (id === 'pixel' ? 'classic' : 'map') + '.js'),
  });
  runtime.request([pixel, second]);
  for (let i = 0; i < 200 && (!runtime.ready(pixel) || !runtime.ready(second)); i++)
    await new Promise((r) => setTimeout(r, 10));
  const check = (test, why) => {
    if (!test) throw Error(why);
  };
  const canvas = document.createElement('canvas');
  canvas.width = 460;
  canvas.height = 280;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const actors = Array.from({ length: 30 }, (_, i) => ({
    fh: 48,
    fw: 32,
    d: { id: i + 1 },
    imgLoaded: true,
    rx: 0,
    ry: 1,
    getCharacterLeft() {
      return 194 + (i % 5) * 30;
    },
    getCharacterTop() {
      return 110 + Math.floor(i / 5) * 17;
    },
    getOrder() {
      return 5 + i;
    },
    draw() {},
  }));
  let clock = 0,
    queue = [];
  const game = {
    hero: actors[0],
    others: { getById: (id) => actors[id - 1] },
    map: { getDrawable: () => true, getOrder: () => 0, d: { id: 5 } },
    renderer: { getList: () => queue, add: (...args) => queue.push(...args) },
  };
  const settings = { scale: 100 };
  const scene = createMapAdapter({
    runtime,
    now: () => clock,
    settings,
    getCanvas: () => canvas,
    resolve: (a) => a.p,
    onError(e) {
      throw e;
    },
  });
  function render(t, n = 1, hash = false) {
    clock = t;
    queue = actors.slice(0, n);
    scene.draw(game);
    g.clearRect(0, 0, canvas.width, canvas.height);
    for (const layer of queue.sort((a, b) => a.getOrder() - b.getOrder())) layer.draw(g);
    check(g.globalAlpha === 1 && g.getTransform().isIdentity, 'unbalanced canvas state');
    if (hash) {
      const pixels = new Uint32Array(g.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
      let h = 0;
      for (const v of pixels) h = Math.imul(h ^ v, 16777619);
      return h;
    }
  }
  const sources = [pixel, second],
    keys = Object.keys(pixel.effects);
  function paint(p, effects, tick) {
    scene.reset();
    game.hero.p = { ...p, effects };
    for (let i = 0; i <= tick; i++) {
      game.hero.rx = Math.min(i, 8) * 0.25;
      const hash = render(i * 100, 1, i === tick);
      if (i === tick) return hash;
    }
  }
  for (const p of sources) {
    const base = paint(p, undefined, 8),
      later = paint(p, undefined, 32);
    check(!runtime.stats().motionBytes, 'inactive graphics');
    for (const k of keys) {
      const late = k === 'transform';
      check(paint(p, { [k]: pixel.effects[k] }, late ? 32 : 8) !== (late ? later : base), p.id + ' ' + k);
    }
    settings.outlineOnly = true;
    paint(p, pixel.effects, 4);
    check(!runtime.stats().motionBytes && !scene.metrics.skies, 'outline only');
    settings.outlineOnly = false;
  }
  scene.reset();
  for (let i = 0; i < actors.length; i++) actors[i].p = sources[i % 2];
  let peak = 0;
  for (let j = 0; j < 90; j++) {
    for (let i = 0; i < actors.length; i++) actors[i].rx = (i % 2 ? 1 : -1) * Math.min(40, j) * 0.15;
    render(j * 40, 30);
    const stats = runtime.stats();
    peak = Math.max(peak, stats.motionBytes);
    check(stats.motionActors === 30 && stats.motionAtlases === 2, 'shared stamps');
    check(
      scene.metrics.painted === 30 && scene.metrics.skies === 1 && scene.metrics.skyId === pixel.id,
      'mixed crowd',
    );
  }
  check(peak === 2 * 96 * 88 * 4 + 15 * (10 + 14) * 24, 'unbounded footprint');
  game.hero.p = null;
  render(3600, 30);
  check(!scene.metrics.skies && runtime.stats().motionActors === 29, 'remote sky');
  game.hero.p = pixel;
  settings.atmosphere = false;
  render(3640);
  check(!scene.metrics.skies && runtime.stats().motionActors === 1, 'disabled sky');
  settings.atmosphere = true;
  game.hero.p = presets[0];
  render(3680);
  check(!runtime.stats().motionBytes, 'unused stamps retained');
  scene.reset();
  runtime.dispose();
  check(!runtime.stats().pixelBytes && !runtime.stats().geometryBytes, 'reset');
  return { checks: keys.length * sources.length, frames: 90, peak };
};
