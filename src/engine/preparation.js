import { temporaryOutfit } from './outfit.js';

// A prediction may be wrong. Only warm cold surfaces when there is room.
// Real draws never wait for the queue and can consume an unfinished entry.
export function createPreparation({ renderer, requestIdle, cancelIdle, clock }) {
  const queue = new Map(),
    actors = new Map();
  let crowded = false;
  let scheduled = null,
    version = 0;
  function stop() {
    version++;
    actors.clear();
    crowded = false;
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
    // A speculative crop never replaces a live draw. Limit both the number
    // of references retained and the work attempted in an idle callback.
    if (!count && actors.size) {
      for (const [actor, p] of actors) {
        if ((deadline && deadline.timeRemaining() < 2) || clock() - start >= 1.2) break;
        const r = renderer(p);
        if (!r) continue;
        actors.delete(actor);
        r.prepareActor?.(actor, p, crowded);
        if (++count >= Math.min(limit, 4)) break;
      }
    }
    if (!actors.size) crowded = false;
    return count;
  }
  function schedule() {
    if (!requestIdle || scheduled !== null || (!queue.size && !actors.size)) return;
    const token = version;
    scheduled = requestIdle((deadline) => {
      if (version !== token) return;
      scheduled = null;
      try {
        step(clock() / 1000, deadline, queue.size ? 1 : 4);
      } catch {
        stop();
        return;
      }
      for (const job of queue.values()) if (renderer(job.p)) return schedule();
      for (const p of actors.values()) if (renderer(p)) return schedule();
    });
  }
  function add(p, allowSky = true) {
    if (!p || p.outlineOnly) return;
    const sky = allowSky && (p.kind === 'contour' || p.kind === 'pixel');
    if (sky || !renderer(p)?.has?.(p.id)) queue.set(p.id, { p, sky });
  }
  return {
    add,
    actor(actor, p) {
      if (!actor?.drawIcon || temporaryOutfit(actor) || actor.fw !== 32 || actor.fh !== 48 || !p || p.outlineOnly) return;
      if (actors.size < 256 || actors.has(actor)) actors.set(actor, p);
      crowded ||= actors.size >= 16;
    },
    arrived(actor) {
      if (actors.size && actors.delete(actor) && !actors.size) crowded = false;
    },
    stop,
    schedule,
    step,
    get size() {
      return queue.size + actors.size;
    },
  };
}
