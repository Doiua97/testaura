// Run the same walking scenarios with either release's renderer and the same adapter.
// The extra readback forces CPU rasterization in this development test only.
window.timeEncounters = async (trials) => {
  const { createEngine } = await import('/src/engine/index.js');
  const { presets } = await import('/src/catalog.js');
  const { encounters, walkingSheet } = await import('/src/lab/encounters.js');
  const { layersFor } = await import('/src/lab/crowd.js');
  const cases = encounters(new Map(presets.map((p) => [p.id, p])));
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 850;
  const g = canvas.getContext('2d', { willReadFrequently: true });
  const sheet = walkingSheet(document);
  const versions = ['/previous', ''];
  const runtimes = await Promise.all(
    versions.map(async (prefix) => {
      const runtime = createEngine({
        loadModule: (k) => import(prefix + '/dist/' + k + '.js'),
        loadPair: async (p) => {
          const load = async (file) => {
            const img = new Image();
            img.src = '/assets/' + p.id + '/' + file + '.webp';
            await img.decode();
            return img;
          };
          return { art: await load('aura'), name: await load('name') };
        },
      });
      runtime.setTrial(true);
      runtime.request([...new Set(cases.flatMap((test) => test.patterns))], true);
      while (runtime.loading()) await new Promise((r) => setTimeout(r, 5));
      if (runtime.hasErrors()) throw Error('Missing fixture');
      return runtime;
    }),
  );
  const results = [];
  for (let n = 0; n < trials; n++)
    for (const test of cases)
      for (const i of n % 2 ? [1, 0] : [0, 1]) {
        const runtime = runtimes[i];
        runtime.setTrial(true);
        const scene = layersFor(test, canvas, runtime, sheet);
        const times = [];
        let generated = 0;
        for (let j = 0; j < 168; j++) {
          scene.move(j);
          g.clearRect(0, 0, 1080, 850);
          const start = performance.now();
          scene.draw(g);
          g.getImageData(0, 0, 1, 1);
          const elapsed = performance.now() - start;
          const count = scene.verify();
          if (j >= 24) {
            times.push(elapsed);
            generated += count;
          }
        }
        const stats = runtime.stats();
        results.push({
          i,
          key: test.label,
          mean: times.reduce((a, b) => a + b) / times.length,
          p95: times.sort((a, b) => a - b)[136],
          bytes: stats.activeDecoded + stats.pixelBytes + stats.hdBytes,
          generated,
        });
        await new Promise((r) => setTimeout(r, 0));
      }
  runtimes.forEach((r) => r.dispose());
  sheet.close?.();
  return results;
};
