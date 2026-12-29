import { spriteCell } from './layout.js';
// Periods in 1/60 s. A reused effect follows its closest wearer.
const densePatterns = 12;
const periods = [
  [2, 3, 4], // 30, 20, 15
  [3, 4, 6], // 20, 15, 10
  [4, 6, 8], // 15, 10, 7.5
];

export function createCadence() {
  const groups = new Map();
  const active = [];
  let serial = 0,
    pressure = 0,
    recovery = 0,
    dense = false,
    headroom = 0;
  function reset() {
    groups.clear();
    active.length = 0;
    pressure = recovery = serial = 0;
    dense = false;
    headroom = 0;
  }
  function feedback(fps, ms, p95 = 0, deviation = 0) {
    // A steady capped client (including NI mobile) is not a slow 60 Hz
    // client. Keep absolute JS limits. Never hide irregular or costly frames.
    if (fps >= 27 && fps <= 31.5 && p95 >= 30 && p95 <= 40 && deviation <= 3 && ms < 4) {
      fps *= 2;
      p95 *= 0.5;
    }
    if (fps < 48 || ms > 6 || p95 > 32) {
      headroom = 0;
      pressure = Math.min(2, pressure + 1);
      recovery = 0;
    } else if (fps >= 55 && ms < 4 && p95 <= 23) {
      // A timer with no measurable rendering cost cannot establish spare capacity.
      if (dense && !pressure && ms > 0) headroom = Math.min(3, headroom + 1);
      if (++recovery >= 3) {
        pressure = Math.max(0, pressure - 1);
        recovery = 0;
      }
    } else {
      recovery = 0;
      if (headroom < 3 || ms > 5 || fps < 52 || p95 > 26) headroom = 0;
    }
  }
  function begin() {
    for (const group of active) {
      // Learn only from samples already taken by the adapter. A single stall
      // must not dominate the plan when this group enters another band.
      const cost = group.sampleMs;
      if (cost > 0) {
        group.weight = group.weight ? group.weight * 0.75 + Math.min(cost, 3 * group.weight) * 0.25 : cost;
        group.sampleMs = 0;
      }
      group.painted = false;
      group.closest = Infinity;
      group.reference = group.surface = null;
    }
    active.length = 0;
  }
  function add(p, distance, self, frame) {
    let group = groups.get(p.id);
    if (!group) {
      group = { p, phase: serial++, sampleMs: 0, weight: 0, closest: Infinity, band: 1, time: 0, period: 2, surface: null };
      groups.set(p.id, group);
    }
    if (group.closest === Infinity) {
      group.reference = null;
      group.sideView = false;
      active.push(group);
    }
    if (frame) {
      if (!p.mount && (frame.facing === 1 || frame.facing === 2)) group.sideView = true;
      const head = frame.height / (spriteCell.height * frame.scale);
      const ref = group.reference;
      if (
        !ref ||
        self ||
        (Math.abs(head - group.head) < 1e-8 && (self || (!ref.self && frame.scale > ref.scale)))
      ) {
        group.reference = frame;
        group.head = head;
      }
    }
    group.closest = Math.min(group.closest, self ? -1 : distance);
    return group;
  }
  // Every existing period divides 24. Reserve the hero's even ticks first.
  // Stable groups keep their slots when actors move, arrive or leave.
  const due = new Uint32Array(24);
  const work = new Float64Array(24);
  // Split each nominal tick into 16 deadlines. A 57 Hz client crosses
  // two whole 60 Hz ticks periodically, but only 1–2 extra subslots.
  // Bit-reversed insertion keeps even very small groups spread out.
  const phases = [0, 8, 4, 12, 2, 10, 6, 14, 1, 9, 5, 13, 3, 11, 7, 15];
  const load = new Uint16Array(24 * 16);
  let turn = 0;
  function reserve(group) {
    for (let i = group.slot; i < 24; i += group.period) {
      due[i]++;
      work[i] += group.weight;
      load[i * 16 + group.offset]++;
    }
  }
  const pending = [];
  function distribute() {
    due.fill(0);
    work.fill(0);
    load.fill(0);
    // Rank only new assignments. Never reshuffle the renderer or advance
    // an existing animation just because its measured cost changed.
    // With few patterns, ranking by cost can increase the 60 Hz tail.
    const weighted = active.length >= densePatterns;
    let known = 0;
    for (const g of active) {
      if (g.slot >= 0) reserve(g);
      else {
        pending.push(g);
        if (g.weight) known++;
      }
    }
    if (weighted && known >= 2) pending.sort((a, b) => b.weight - a.weight);
    for (const g of pending) {
      let min = Infinity, lightest = Infinity;
      for (let slot = 0; slot < g.period; slot++) {
        let score = 0, cost = 0;
        for (let i = slot; i < 24; i += g.period) {
          score += due[i];
          if (weighted) cost += work[i];
        }
        // Preserve the count bound. Break ties with measured work so that
        // expensive newcomers prefer slots with cheap resident animations.
        if (score < min || (score === min && cost < lightest)) {
          min = score;
          lightest = cost;
          g.slot = slot;
        }
      }
      min = Infinity;
      for (const phase of phases) {
        let score = 0;
        for (let i = g.slot; i < 24; i += g.period) score += load[i * 16 + phase];
        if (score < min) {
          g.offset = phase;
          min = score;
          if (!score) break;
        }
      }
      reserve(g);
    }
    pending.length = 0;
  }
  function schedule(ms, count) {
    if (!dense && (active.length >= densePatterns || count >= 40)) dense = true;
    if (dense && active.length <= 8 && count <= 28) dense = false;
    if (!dense) headroom = 0;
    const level = Math.max(pressure, dense && headroom < 3 ? 1 : 0);
    const clock = ms * 0.06;
    turn++;
    // A hero-only group already has a clock and a fixed slot. Preserve
    // its transition state so another wearer can join or leave at any time.
    if (active.length === 1 && active[0].closest < 0) {
      const own = active[0];
      own.band = own.slot = own.offset = 0;
      own.period = 2;
      own.hero = true;
      own.turn = turn;
      own.time = ms / 1000;
      return level;
    }
    let choose = false;
    for (const group of active) {
      const d = group.closest;
      // Retain a previous band for half a tile to avoid alternating cadences at a boundary.
      if (d <= 3) group.band = 0;
      else if (d > 6.5 || (d > 6 && group.band === 2)) group.band = 2;
      else if (d > 3.5 || group.band !== 0) group.band = 1;
      const period = d < 0 || (!level && active.length <= 4) ? 2 : periods[level][group.band];
      if (d < 0) group.slot = group.offset = 0;
      else if (group.hero || group.period !== period || group.turn !== turn - 1) {
        group.slot = -1;
        choose = true;
      }
      group.hero = d < 0;
      group.turn = turn;
      group.period = period;
    }
    if (choose) distribute();
    for (const group of active) {
      if (group.hero) group.time = ms / 1000;
      else {
        const frame = Math.max(0, Math.floor(clock - group.offset / 16));
        const tick = Math.max(0, frame - ((frame + group.period - group.slot) % group.period));
        // Keep both layers on the same instant even when a group changes speed.
        group.time = Math.max(group.time, (tick + 0.001) / 60);
      }
    }
    return level;
  }
  return { begin, add, schedule, active, feedback, reset };
}
