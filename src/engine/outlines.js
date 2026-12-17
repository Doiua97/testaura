import { createAuraEdge, edgePad } from './aura-edge.js';
import { surfaceBytes } from './pool.js';

// One current frame per source and colour. Share immutable sheets across actors.
// Retain at most two previous walking poses per sheet within a global allowance.
export function createOutlines(buffer, reserve = 256 * 1024) {
  // The current crop is required. Only additional walking cells consume the shared reserve.
  const budget = typeof reserve === 'number' ? { limit: reserve, used: 0 } : reserve;
  let sheets = new WeakMap(),
    actors = new WeakMap(),
    bytes = 0;
  const groups = new Set();
  const edge = createAuraEdge(buffer);
  const palettes = new WeakMap();
  // Capture only the active sprite frame. Never read pixels from the game canvas.
  const sprite = { image: null, sx: 0, sy: 0, w: 0, h: 0 };
  const probe = {
    globalAlpha: 1,
    save() {},
    restore() {},
    fillRect() {},
    strokeRect() {},
    fillText() {},
    drawImage(image, sx, sy, w, h) {
      if (arguments.length === 9 && w > 0 && h > 0 && w <= 256 && h <= 256 && sprite.h < h) {
        sprite.image = image;
        sprite.sx = sx;
        sprite.sy = sy;
        sprite.w = w;
        sprite.h = h;
      }
    },
  };

  function create() {
    const group = { frames: [], used: true };
    groups.add(group);
    return group;
  }
  function trim(group, keep = 0) {
    for (let i = keep; i < group.frames.length; i++) {
      const c = group.frames[i].g.canvas,
        size = surfaceBytes(c);
      if (i) {
        budget.used -= size;
      }
      bytes -= size;
      c.width = 0;
    }
    group.frames.length = keep;
    if (keep <= 1) group.reuse = group.recent = group.previous = group.older = undefined;
  }
  function drop(group) {
    trim(group);
    group.sheet?.colours.delete(group.colour);
    group.image = null;
    groups.delete(group);
  }
  function lookup(hero, image, colour) {
    // Canvas sources can change in place. Keep their per-actor behaviour.
    const url = image.currentSrc;
    if (!url && !(typeof ImageBitmap !== 'undefined' && image instanceof ImageBitmap)) {
      let group = actors.get(hero);
      if (!group || !groups.has(group)) {
        group = create();
        actors.set(hero, group);
      }
      if (group.image !== image || group.colour !== colour) {
        group.image = image;
        group.colour = colour;
        if (group.frames.length) group.frames[0].sx = NaN;
      }
      return group;
    }
    let sheet = sheets.get(image);
    if (!sheet || sheet.url !== url) {
      sheet = { url, colours: new Map() };
      sheets.set(image, sheet);
    }
    let group = sheet.colours.get(colour);
    if (!group || !groups.has(group)) {
      group = create();
      group.sheet = sheet;
      group.colour = colour;
      sheet.colours.set(colour, group);
    }
    return group;
  }
  function get(hero, p, stats, standalone = false) {
    if (!hero?.drawIcon) return null;
    const timer = stats?.timer;
    const begin = timer?.now();
    probe.globalAlpha = 1;
    let group;
    try {
      hero.drawIcon(probe, true);
      if (!sprite.image) return null;
      const { image, sx, sy, w, h } = sprite;
      const pad = standalone ? edgePad : 2;
      let colour = p.c;
      if (standalone) {
        colour = palettes.get(p);
        if (!colour) {
          colour = [p.light, p.c, p.dark].join('/');
          palettes.set(p, colour);
        }
      }
      group = lookup(hero, image, colour);
      group.used = true;
      const frames = group.frames;
      if (frames.length && (frames[0].w !== w || frames[0].h !== h || frames[0].pad !== pad)) {
        trim(group);
      }
      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        if (f.sx === sx && f.sy === sy) {
          if (i) {
            group.moved = true;
            for (let j = i; j > 0; j--) frames[j] = frames[j - 1];
            frames[0] = f;
          }
          f.reused = true;
          f.generated = false;
          if (stats) stats.hits++;
          return f;
        }
      }
      group.moved = true;
      const old = frames[0];
      const size = old ? surfaceBytes(old.g.canvas) : 0;
      // Admit above the base budget only after reuse of an evicted crop.
      // An unbounded stream of unrelated cells cannot grow the reserve.
      let frame,
        expand = false;
      if (old && group.sheet) {
        const key = sy * 65536 + sx;
        const known = key === group.recent || key === group.previous || key === group.older;
        group.older = group.previous;
        group.previous = group.recent;
        group.recent = key;
        if (known) group.reuse = true;
        const room = budget.used + size <= (group.reuse ? (budget.ceiling ?? budget.limit) : budget.limit);
        expand = frames.length < 3 && room;
        if (stats && stats.evicted !== undefined) {
          if (known) stats.returns++;
          if (!expand) stats.evicted++;
          if (!room && frames.length < 3) stats.denied++;
          if (expand && budget.used + size > budget.limit) stats.grown++;
        }
      }
      if (!old || expand) {
        const g = buffer(w + 2 * pad, h + 2 * pad);
        bytes += surfaceBytes(g.canvas);
        budget.used += size;
        frame = { g, w, h, pad };
      } else frame = frames.pop();
      frames.unshift(frame);
      const g = frame.g;
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      g.save();
      try {
        if (standalone) {
          edge.paint(g, image, sx, sy, w, h, p);
        } else {
          for (const [x, y] of [
            [1, 2],
            [3, 2],
            [2, 1],
            [2, 3],
          ])
            g.drawImage(image, sx, sy, w, h, x, y, w, h);
          g.globalCompositeOperation = 'source-in';
          g.fillStyle = p.c;
          g.fillRect(0, 0, w + 4, h + 4);
        }
      } finally {
        g.restore();
      }

      frame.reused = false;
      frame.cold = false;
      frame.generated = true;
      frame.sx = sx;
      frame.sy = sy;
      if (stats) stats.misses++;
      return frame;
    } catch {
      if (group) drop(group);
      return null;
    } finally {
      if (timer) timer.ms += timer.now() - begin;
      sprite.image = null;
      sprite.h = 0;
    }
  }
  return {
    get,
    bytes: () => bytes + edge.bytes(),
    prune() {
      edge.prune();
      for (const group of groups) {
        if (!group.used) drop(group);
        else {
          if (!group.moved && group.frames.length > 1) trim(group, 1);
          // Shrink a three-cell walk to two after the third cell stops being read.
          else if (group.frames.length === 3 && !group.frames[2].reused && group.frames[2].cold)
            trim(group, 2);
          for (const cell of group.frames) {
            cell.cold = !cell.reused;
            cell.reused = false;
          }
          group.used = group.moved = false;
        }
      }
    },
    clear() {
      edge.clear();
      for (const group of groups) drop(group);
      sheets = new WeakMap();
      actors = new WeakMap();
    },
  };
}
