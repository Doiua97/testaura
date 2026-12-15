// Test canvases only. Never read the client's pixels.
window.compareLayers = async (ticks) => {
  const { presets } = await import('/src/catalog.js');
  const versions = ['/previous', ''];
  const labels = await Promise.all(
    versions.map(async (prefix) => (await import(prefix + '/src/engine/labels.js')).createLabels),
  );
  const result = {
    count: 0,
    layers: 0,
    native: 0,
    maps: 0,
    turned: 0,
    labels: 0,
    mismatches: 0,
    examples: [],
  };
  function same(a, b, id, step, layer) {
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) {
        result.mismatches++;
        if (result.examples.length < 8) result.examples.push({ id, step, layer, i });
        break;
      }
    }
  }
  function target(w, h) {
    const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    g.canvas.width = w;
    g.canvas.height = h;
    return (paint) => {
      g.clearRect(0, 0, w, h);
      g.save();
      paint(g);
      g.restore();
      return new Uint32Array(g.getImageData(0, 0, w, h).data.buffer);
    };
  }
  const aura = target(384, 384),
    plate = target(650, 320);
  const images = new Map();
  for (const kind of ['hd', 'pixel']) {
    const renderers = await Promise.all(
      versions.map(async (prefix) => (await import(prefix + '/dist/' + kind + '.js')).createRenderer(images)),
    );
    for (const p of presets.filter((p) => p.kind === kind)) {
      if (kind === 'hd') {
        const pair = {};
        for (const key of ['art', 'name']) {
          const img = new Image();
          img.src = '/assets/' + p.id + '/' + (key === 'art' ? 'aura' : 'name') + '.webp';
          await img.decode();
          pair[key] = img;
        }
        images.set(p.id, pair);
      }
      // Exercise the warm native backdrop before mixed sizes select the general path.
      if (p.style === 'pieces') {
        for (let j = 0; j < ticks; j++) {
          const [a, b] = renderers.map((r) =>
            aura((g) => {
              g.setTransform(0.7, 0, 0, 0.7, 192, 238);
              r.paint(g, p, (j + 0.001) / 30, false, { self: true, scale: 0.7, height: 48 });
            }),
          );
          same(a, b, p.id, j, 'native');
          result.native++;
        }
        renderers.forEach((r) => r.reset());
      }
      for (let j = 0; j < ticks; j++) {
        const z = [1, 0.8, 1.3, 1, 1, 1.1, 1, 1][j % 8];
        const height = [48, 48, 48, 40, 64, 60, 48, 48][j % 8];
        const scale = (height / 48) * (kind === 'hd' ? 0.7 : [1, 0.65, 1.45, 1, 1, 1, 1, 1][j % 8]);
        const ratio = scale * z;
        const t = (j + 0.001) / 30;
        for (const front of [false, true]) {
          const [a, b] = renderers.map((r) =>
            aura((g) => {
              g.setTransform(ratio, 0, 0, ratio, 192, 238);
              r.paint(g, p, t, front, { self: true, scale, height, isolated: j % 2 === 0 });
            }),
          );
          same(a, b, p.id, j, front ? 'front' : 'back');
          result.layers++;
        }
      }
      // HD must match the pre-turn view. Check the two new attachments in directions.js.
      for (const facing of [1, 2, 3]) {
        for (let j = 0; j < 12; j++) {
          const height = [40, 48, 64][j % 3];
          const scale = (height / 48) * (kind === 'hd' ? 0.7 : [0.65, 1, 1.45, 1][j % 4]);
          const ratio = scale * [1, 0.8, 1.2][j % 3];
          for (const front of [false, true]) {
            if ((p.id === 'p01' || p.id === 'p19') && (facing === 3 || !front)) continue;
            const [a, b] = renderers.map((r, i) =>
              aura((g) => {
                g.setTransform(ratio, 0, 0, ratio, 192, 238);
                r.paint(g, p, (j * 10 + 0.001) / 30, front, {
                  height,
                  scale,
                  self: true,
                  facing: i === 0 && kind === 'hd' ? 0 : facing,
                });
              }),
            );
            same(a, b, p.id, j, 'direction ' + facing + ' ' + front);
            result.turned++;
          }
        }
      }
      for (const size of [40, 48, 64])
        for (const zoom of [0.75, 1, 1.3, 1.5])
          for (const skew of [0, 0.12]) {
            const scale = (size / 48) * (kind === 'hd' ? 0.7 : 1),
              ratio = scale * zoom;
            const frame = {
              height: size,
              scale,
              self: false,
              group: { surface: null, head: 1, reference: { scale: kind === 'hd' ? 0.7 : 1, height: 48 } },
              isolated: true,
            };
            const [a, b] = renderers.map((r) =>
              aura((g) => {
                frame.group.surface = null;
                for (const front of [false, true]) {
                  g.save();
                  g.setTransform(ratio, skew, -skew, ratio, 191.5, 238.375);
                  g.globalAlpha = 0.66;
                  r.paint(g, p, 0.972, front, frame);
                  g.restore();
                }
              }),
            );
            same(a, b, p.id, zoom, 'map ' + size + ' ' + skew);
            result.maps++;
          }
      for (const zoom of [1, 0.8, 1.3, 1.5, 2])
        for (const nick of ['i', 'Doiua', 'Fioletowa Żmija', 'Bardzo bardzo długi nick z testu']) {
          const [a, b] = renderers.map((r, i) =>
            plate((g) => {
              g.setTransform(zoom, 0, 0, zoom, 0, 0);
              r.drawName(
                g,
                {
                  x: 325 / zoom,
                  y: 120 / zoom,
                  nick,
                  p,
                  height: 48,
                  scale: kind === 'hd' ? 0.7 : 1,
                  t: 10,
                  hero: { d: { id: 123 } },
                  labelFrame: 600,
                  labels: labels[i](),
                },
                true,
              );
            }),
          );
          same(a, b, p.id, zoom, nick);
          result.labels++;
        }
      result.count++;
      renderers.forEach((r) => r.reset());
      images.clear();
    }
  }
  // Repeat a three-pose walk for two wearers of one effect. Only observe private canvases.
  const { walkingSheet } = await import('/src/lab/encounters.js');
  const sheet = walkingSheet(document);
  const p = presets.find((x) => x.id === 'p01');
  const players = [{}, {}];
  const copies = [0, 0];
  const pair = await Promise.all(
    versions.map(async (prefix) => (await import(prefix + '/dist/pixel.js')).createRenderer()),
  );
  const observers = pair.map((_, i) => ({
    tools() {},
    canvas(c) {
      const g = c.getContext('2d'),
        draw = g.drawImage.bind(g);
      g.drawImage = (src, ...args) => {
        if (src === sheet) copies[i]++;
        return draw(src, ...args);
      };
    },
  }));
  for (let j = 0; j < 120; j++) {
    const [a, b] = pair.map((r, i) =>
      r.observe(observers[i], () =>
        aura((g) => {
          for (const [k, hero] of players.entries()) {
            hero.drawIcon = (ctx) =>
              ctx.drawImage(sheet, 32 * ((Math.floor(j / 6) + k) % 3), 0, 32, 48, 0, 0, 32, 48);
            const scale = [1, 0.65, 1.45][j % 3];
            g.setTransform(scale, 0, 0, scale, 142 + k * 100, 238);
            const frame = { height: 48, scale, self: k === 0, hero };
            for (const front of [false, true]) r.paint(g, p, (j + 0.001) / 60, front, frame);
          }
        }),
      ),
    );
    same(a, b, p.id, j, 'walk');
  }
  result.walkCopies = copies;
  result.walkBytes = pair.map((r) => r.bytes());
  pair.forEach((r) => r.reset());
  sheet.close?.();
  return result;
};
