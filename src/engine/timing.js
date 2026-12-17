// The map callback precedes the renderer. Close the previous sample on the next callback.
export function samples(detail = false) {
  const times = [],
    costs = [];
  let square = 0,
    slow = 0;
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
    square += dt * dt;
    if (dt >= 1000 / 30) slow++;
    if (dt >= 50) stalls++;
    if (cost) {
      timed++;
      if (detail) costs.push(cost.pixel + cost.scene + (cost.sky ?? 0));
      pixel += cost.pixel;
      sky += cost.sky ?? 0;
      scene += cost.scene;
    }
  }
  function summary() {
    const n = times.length;
    const div = timed || 1;
    times.sort((a, b) => a - b);
    if (detail) costs.sort((a, b) => a - b);
    const lowCount = Math.ceil(n / 100);
    let tail = 0;
    for (let i = n - lowCount; i < n; i++) tail += times[i];
    return {
      low: tail ? (1000 * lowCount) / tail : 0,
      p99: times[Math.ceil(n * 0.99) - 1] || 0,
      slow,
      deviation: n ? Math.sqrt(Math.max(0, square / n - (total / n) ** 2)) : 0,
      js95: costs[Math.ceil(timed * 0.95) - 1] || 0,
      js99: costs[Math.ceil(timed * 0.99) - 1] || 0,
      jsMax: costs.at(-1) || 0,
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
    times.length = costs.length = square = slow = 0;
    timed = total = pixel = sky = scene = stalls = 0;
  }
  return { add, summary, reset };
}
