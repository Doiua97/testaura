import { surfaceBytes } from './pool.js';

// One current frame per source and colour. Share immutable sheets across actors.
// Retain at most two previous walking poses per sheet within a global allowance.
export function createOutlines(buffer, reserve = 256 * 1024) {
  let sheets = new WeakMap(),
    actors = new WeakMap(),
    bytes = 0,
    spare = 0;
  const groups = new Set();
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
      if (i) spare -= size;
      bytes -= size;
      c.width = 0;
    }
    group.frames.length = keep;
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
  function get(hero, p, stats, hollow = false) {
    if (!hero?.drawIcon) return null;
    probe.globalAlpha = 1;
    let group;
    try {
      hero.drawIcon(probe, true);
      if (!sprite.image) return null;
      const { image, sx, sy, w, h } = sprite;
      group = lookup(hero, image, hollow ? p.c + '-edge' : p.c);
      group.used = true;
      const frames = group.frames;
      if (frames.length && (frames[0].w !== w || frames[0].h !== h)) {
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
          f.generated = false;
          if (stats) stats.hits++;
          return f;
        }
      }
      group.moved = true;
      const old = frames[0];
      const size = old ? surfaceBytes(old.g.canvas) : 0;
      let frame;
      if (!old || (group.sheet && frames.length < 3 && spare + size <= reserve)) {
        const g = buffer(w + 4, h + 4);
        bytes += surfaceBytes(g.canvas);
        spare += size;
        frame = { g, w, h };
      } else frame = frames.pop();
      frames.unshift(frame);
      const g = frame.g;
      g.clearRect(0, 0, w + 4, h + 4);
      g.save();
      try {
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
        if (hollow) {
          g.globalCompositeOperation = 'destination-out';
          g.drawImage(image, sx, sy, w, h, 2, 2, w, h);
        }
      } finally {
        g.restore();
      }

      frame.generated = true;
      frame.sx = sx;
      frame.sy = sy;
      if (stats) stats.misses++;
      return frame;
    } catch {
      if (group) drop(group);
      return null;
    } finally {
      sprite.image = null;
      sprite.h = 0;
    }
  }
  return {
    get,
    bytes: () => bytes,
    prune() {
      for (const group of groups) {
        if (!group.used) drop(group);
        else {
          if (!group.moved && group.frames.length > 1) trim(group, 1);
          group.used = group.moved = false;
        }
      }
    },
    clear() {
      for (const group of groups) drop(group);
      sheets = new WeakMap();
      actors = new WeakMap();
    },
  };
}
