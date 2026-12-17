// A prediction may be wrong. Only warm cold surfaces when there is room.
// Real draws never wait for the queue and can consume an unfinished entry.
export function createPreparation({ renderer, requestIdle, cancelIdle, clock }) {
  const queue = new Map();
  let scheduled = null,
    version = 0;
  function stop() {
    version++;
    queue.clear();
    if (scheduled !== null) cancelIdle?.(scheduled);
    scheduled = null;
  }
  function step(time, deadline, limit = 1) {
    const start = clock();
    let count = 0;
    for (const [id, job] of queue) {
      const p = job.p;
      const r = renderer(p);
      if (!r) continue;
      if (deadline && deadline.timeRemaining() < 2) break;
      if (job.sky) {
        job.sky = false;
        if ((!deadline || deadline.timeRemaining() >= 6) && r.prepareSky?.(p)) {
          count++;
          break;
        }
      }
      queue.delete(id);
      if (r.prepare?.(p, time)) count++;
      if (count >= limit || clock() - start >= 1.5) break;
    }
    return count;
  }
  function schedule() {
    if (!requestIdle || scheduled !== null || !queue.size) return;
    const token = version;
    scheduled = requestIdle((deadline) => {
      if (version !== token) return;
      scheduled = null;
      try {
        step(clock() / 1000, deadline);
      } catch {
        stop();
        return;
      }
      if (queue.size && [...queue.values()].some(({ p }) => renderer(p))) schedule();
    });
  }
  function add(p, allowSky = true) {
    if (!p || p.outlineOnly) return;
    const sky = allowSky && p.kind === 'contour';
    if (sky || !renderer(p)?.has?.(p.id)) queue.set(p.id, { p, sky });
  }
  return {
    add,
    stop,
    schedule,
    step,
    get size() {
      return queue.size;
    },
  };
}
