import { actionFor } from './living.js';
// Distance samples in map space survive camera movement and zoom. Store only
// the last marks of each moving wearer in a circular buffer.
const tile = 32, empty = {};
function deposit(s, trail, dx, dy, d, dt) {
  let step = trail.spacing - s.carry;
  while (step <= d) {
    const j = s.head * 3,
      fraction = step / d;
    s.marks[j] = s.x + fraction * dx;
    s.marks[j + 1] = s.y + fraction * dy;
    s.marks[j + 2] = s.time + fraction * dt;
    s.head = (s.head + 1) % trail.count;
    s.size = Math.min(s.size + 1, trail.count);
    step += trail.spacing;
  }
  s.carry = d + trail.spacing - step;
}

export function advance(s, f, now, serial, body = true, sky = false) {
  const fx = f.p.effects ?? empty,
    x = f.rx * tile,
    y = f.ry * tile;
  const id = f.hero.d?.id ?? f.hero.getId?.();
  if (
    !s ||
    s.p !== f.p ||
    s.id !== id ||
    s.serial !== serial - 1 ||
    now < s.time ||
    now - s.time > 0.45 ||
    (x - s.x) ** 2 + (y - s.y) ** 2 > 64 ** 2
  ) {
    s = {
      p: f.p,
      id,
      start: now,
      time: now,
      x,
      y,
      lastMove: now,
      walked: false,
      dx: 0,
      dy: 0,
      energy: 0,
      phase: 0,
      head: 0,
      size: 0,
      carry: 0,
    };
  }
  const dt = now - s.time,
    dx = x - s.x,
    dy = y - s.y,
    dist = Math.sqrt(dx * dx + dy * dy);
  s.serial = serial;
  if (fx.trail && f.ground) {
    s.marks ??= new Float64Array(fx.trail.count * 3);
    while (
      s.size &&
      now - s.marks[((s.head - s.size + fx.trail.count) % fx.trail.count) * 3 + 2] >= fx.trail.life
    )
      s.size--;
    if (dist > 0) deposit(s, fx.trail, dx, dy, dist, dt);
  } else s.carry = s.size = s.head = 0;
  // A new wearer may already be walking on the first visible frame.
  // Keep the original stop grace period and distance-based trails.
  const nativeMove = f.hero.isPlayer && (f.self ? f.hero.stop === false : f.hero.inMove === true);
  if (dist > 0.001 || nativeMove) {
    s.lastMove = now;
    s.walked = true;
  }
  const idle = now - s.lastMove;
  const moving = s.walked && idle < 0.115;
  const stages = fx.stages;
  s.stop = s.walked && !moving ? (idle - 0.115) / (stages?.stopDuration ?? 0.65) : 1;
  s.stage = moving ? 'move' : s.stop < 1 ? 'stop' : idle >= (stages?.idleAfter ?? 4) ? 'rest' : 'idle';
  // Exact exponential response to piecewise constant velocity, in world px.
  if ((body && (fx.inertia || fx.companion)) || sky) {
    const tau = fx.inertia?.response ?? 0.14,
      k = -Math.expm1(-dt / tau);
    const gain = dt > 0 ? (Math.min(1, (320 * dt) / (dist || 1)) * tau * k) / dt : 0;
    s.dx += dx * gain - s.dx * k;
    s.dy += dy * gain - s.dy * k;
    if (sky) s.energy += ((moving ? 1 : 0) - s.energy) * k;
  }
  s.x = x;
  s.y = y;
  s.time = now;
  if (body && fx.orbit) {
    // Continuous phase on start/stop, no angular jump when the period changes.
    s.phase = (s.phase + dt * fx.orbit.speed * (stages && moving ? 1.55 : 1)) % (2 * Math.PI);
  }
  if (body && fx.transform) {
    const { period, duration } = fx.transform;
    const elapsed = (now - s.start + period - Math.min(2, (period - duration) * 0.5)) % period;
    s.transformation = elapsed < duration ? elapsed / duration : -1;
  }
  return s;
}

// Keep the game clock separate from the shared animation cadence.
export function createPoseClock() {
  let actors = new WeakMap(), serial = 0;
  return {
    begin() { serial++; },
    clear() { actors = new WeakMap(); },
    track(f, ms) {
      const state = advance(actors.get(f.hero), f, ms / 1000, serial, false, false);
      actors.set(f.hero, state);
      f.walking = state.stage === 'move';
      f.action = f.p.live ? actionFor(state, f, ms / 1000) : null;
      f.idleSince = state.walked ? state.lastMove + 0.115 : state.start;
    },
  };
}
