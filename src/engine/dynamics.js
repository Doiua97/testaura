import { advance } from './motion.js';
import { createStamps } from '../effects/motion/atlas.js';
import { floor, decoration, reaction } from '../effects/motion/draw.js';

// The renderer owns shared stamps. Only the motion history belongs to an actor.
// No player references survive a missed frame, transfer, reset or suspension.
export function createDynamics() {
  const actors = new Map(),
    patterns = new Map();
  let frame = 0,
    touched = 0,
    bytes = 0,
    geometry = 0;
  function release(p, atlas) {
    bytes -= atlas.image.width * atlas.image.height * 4;
    atlas.image.width = 0;
    patterns.delete(p);
  }
  function clear() {
    actors.clear();
    for (const [p, atlas] of patterns) release(p, atlas);
    geometry = touched = 0;
  }
  return {
    begin() {
      frame++;
      touched = geometry = 0;
    },
    track(f, ms, body, sky) {
      let atlas = patterns.get(f.p);
      if (!atlas) {
        atlas = createStamps(f.p);
        patterns.set(f.p, atlas);
        bytes += atlas.image.width * atlas.image.height * 4;
      }
      atlas.used = ms;
      const s = advance(actors.get(f.hero), f, ms / 1000, frame, body, sky);
      s.atlas = atlas;
      actors.set(f.hero, s);
      geometry += s.marks?.byteLength ?? 0;
      touched++;
      return s;
    },
    finish() {
      if (!touched) {
        clear();
        return false;
      }
      if (touched < actors.size)
        for (const [actor, s] of actors) if (s.serial !== frame) actors.delete(actor);
      return true;
    },
    prune(ms) {
      for (const [p, a] of patterns) if (ms - a.used > 1800) release(p, a);
    },
    clear,
    stats() {
      return { actors: actors.size, patterns: patterns.size, bytes, geometry };
    },
  };
}

export function paintMotion(g, f, kind) {
  const s = f.motion,
    fx = s.p.effects,
    contour = s.p.kind === 'contour';
  const ground = kind === 'ground' || (contour && kind === 'back');
  const near = kind === 'over' || (!contour && kind === 'front');
  if (ground ? !(s.size || (fx.stages && s.stage === 'stop')) : near && !fx.orbit) return;
  // The slot owns the outer save/restore and has restored the base renderer.
  g.imageSmoothingEnabled = false;
  if (ground) floor(g, f, s);
  else decoration(g, f, s, near);
}
export function paintReaction(g, f, w, h) {
  if (!f?.motion?.p.effects.atmosphere) return;
  g.imageSmoothingEnabled = false;
  reaction(g, f, f.motion, w, h);
}
