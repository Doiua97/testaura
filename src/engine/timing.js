// The map callback precedes the renderer. Close the previous sample on the next callback.
export function samples() {
  const times = [];
  let timed = 0,
    total = 0,
    hd = 0,
    pixel = 0,
    scene = 0,
    stalls = 0;
  function add(dt, cost) {
    if (!(dt > 0)) return;
    times.push(dt);
    total += dt;
    if (dt >= 50) stalls++;
    if (cost) {
      timed++;
      hd += cost.hd;
      pixel += cost.pixel;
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
      hdMs: hd / div,
      pixelMs: pixel / div,
      sceneMs: scene / div,
      ms: (hd + pixel + scene) / div,
    };
  }
  function reset() {
    times.length = 0;
    timed = total = hd = pixel = scene = stalls = 0;
  }
  return { add, summary, reset };
}
