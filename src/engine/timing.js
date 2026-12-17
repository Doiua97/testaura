// The map callback precedes the renderer. Close the previous sample on the next callback.
export function samples() {
  const times = [];
  let timed = 0,
    total = 0,
    pixel = 0,
    sky = 0,
    scene = 0,
    stalls = 0;
  function add(dt, cost) {
    if (!(dt > 0)) return;
    times.push(dt);
    total += dt;
    if (dt >= 50) stalls++;
    if (cost) {
      timed++;
      pixel += cost.pixel;
      sky += cost.sky ?? 0;
      scene += cost.scene;
    }
  }
  function summary() {
    const n = times.length;
    const div = timed || 1;
    times.sort((a, b) => a - b);
    return {
      frames: n,
      seconds: total / 1000,
      fps: total ? (1000 * n) / total : 0,
      p95: times[Math.ceil(n * 0.95) - 1] || 0,
      worst: times[n - 1] || 0,
      stalls,
      pixelMs: pixel / div,
      skyMs: sky / div,
      sceneMs: scene / div,
      ms: (pixel + scene + sky) / div,
    };
  }
  function reset() {
    times.length = 0;
    timed = total = pixel = sky = scene = stalls = 0;
  }
  return { add, summary, reset };
}
