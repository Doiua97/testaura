import { playerCell, temporaryOutfit } from './outfit.js';
import { createOutlineAtlas, tileBytes } from './outline-atlas.js';
import { animationKey, stable } from './masks.js';
import { createAuraEdge, edgePad } from './aura-edge.js';
import { visibleBox, spriteGrid, aligned } from './sprite-bounds.js';
import { surfaceBytes } from './pool.js';

// One current frame per source and colour. Share immutable sheets across actors.
// Keep four direction anchors and recent steps for a four-row NI outfit.
export function createOutlines(buffer, reserve = 256 * 1024, shapes) {
  // The current crop is required. Only additional walking cells consume the shared reserve.
  const budget = typeof reserve === 'number' ? { limit: reserve, used: 0 } : reserve;
  let sheets = new WeakMap(),
    actors = new WeakMap(),
    fields = 0,
    bytes = 0;
  const groups = new Set();
  const atlas = createOutlineAtlas(buffer);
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
    drawImage(image, sx, sy, w, h, dx, dy, dw, dh) {
      if (arguments.length === 9 && w > 0 && h > 0 && w <= 256 && h <= 256 && sprite.h < h) {
        sprite.dx = dx;
        sprite.dy = dy;
        sprite.dw = dw;
        sprite.dh = dh;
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
  function cost(frame) {
    return frame.page ? tileBytes : frame.field ? shapes.size : surfaceBytes(frame.g.canvas);
  }
  function release(frame) {
    if (frame.field) {
      fields -= shapes.size;
      shapes.release(frame);
    } else if (frame.page) atlas.release(frame);
    else {
      frame.sx = NaN;
      frame.g.canvas.width = 0;
    }
  }
  function trim(group, keep = 0) {
    for (let i = keep; i < group.frames.length; i++) {
      const size = cost(group.frames[i]);
      if (i) {
        budget.used -= size;
      }
      bytes -= size;
      release(group.frames[i]);
    }
    group.frames.length = keep;
    if (keep <= 1) group.reuse = group.recent = group.previous = group.older = undefined;
  }
  function drop(group) {
    jobs.delete(group);
    trim(group);
    group.sheet?.colours.delete(group.colour);
    group.image = null;
    groups.delete(group);
  }
  function lookup(hero, image, colour) {
    // NI can decode a whole outfit into a canvas. Bind that sheet to its
    // animation metadata. Unidentified dynamic canvases stay actor-local.
    const url = image.currentSrc;
    const animation = animationKey(hero, image);
    if (!stable(image, animation)) {
      let group = actors.get(hero);
      if (!group || !groups.has(group)) {
        group = create();
        actors.set(hero, group);
      }
      if (group.image !== image || group.colour !== colour) {
        if (group.image !== image) group.unreadable = false;
        group.image = image;
        group.colour = colour;
        if (group.frames.length) group.frames[0].sx = NaN;
      }
      return group;
    }
    let sheet = sheets.get(image);
    if (!sheet || sheet.url !== url || sheet.animation !== animation) {
      const height = image.naturalHeight || image.height;
      const stacked = (image.naturalWidth || image.width) === 128 && height > 192 && height % 192 === 0;
      sheet = { url, animation, stacked, colours: new Map() };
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
  function cell(group, w, h, pad) {
    if (group.field) {
      fields += shapes.size;
      return { field: true, sheet: group.sheet, w, h, pad };
    }
    if (group.packed) {
      const f = atlas.allocate();
      f.sheet = group.sheet;
      return f;
    }
    const box = group.box;
    const stride = pad === edgePad ? 4 : 1;
    const left = box ? box.left - (box.left % stride) : 0;
    const top = box ? box.top - (box.top % stride) : 0;
    const width = (box?.right ?? w) - left + pad * 2;
    const height = (box?.bottom ?? h) - top + pad * 2;
    const g = buffer(width, height);
    return { g, w, h, pad, x: left - pad, y: top - pad };
  }
  function paint(frame, image, sx, sy, p, stats) {
    const { g, w, h, pad, x, y } = frame;
    if (frame.page) atlas.paint(frame, frame.sheet, image, sx, sy, p.c);
    else if (frame.field) shapes.capture(frame, image, sx, sy, frame.sheet, stats);
    else {
      g.clearRect(0, 0, g.canvas.width, g.canvas.height);
      g.save();
      try {
        if (pad === edgePad) {
          edge.paint(g, image, sx, sy, w, h, p, -x, -y);
        } else {
          g.drawImage(image, sx, sy, w, h, -x - 1, -y, w, h);
          g.drawImage(image, sx, sy, w, h, 1 - x, -y, w, h);
          g.drawImage(image, sx, sy, w, h, -x, -y - 1, w, h);
          g.drawImage(image, sx, sy, w, h, -x, 1 - y, w, h);
          g.globalCompositeOperation = 'source-in';
          g.fillStyle = p.c;
          g.fillRect(0, 0, g.canvas.width, g.canvas.height);
        }
      } finally {
        g.restore();
      }
    }
    frame.directions = h === 48 && (image.naturalHeight || image.height) >= 192 && sy % 48 === 0;
    frame.sx = sx;
    frame.sy = sy;
    frame.cold = frame.reused = false;
  }
  const jobs = new Map();
  let idle = null,
    epoch = 0;
  function column(group, x, y) {
    return group.box?.columns[(y / 48) * group.grid.columns + x / 32] ?? x;
  }
  function removeExtra(group, i) {
    const f = group.frames[i];
    const size = cost(f);
    bytes -= size;
    budget.used -= size;
    release(f);
    group.frames.splice(i, 1);
  }
  function compact(group, image, grid) {
    if (group.packed) return;
    const f = group.frames[0],
      sheet = group.sheet;
    if (sheet.box === undefined && !group.field) sheet.box = visibleBox(image, grid, f.w, f.h);
    const box = group.field ? sheet.contour : sheet.box;
    if (!box) return;
    group.box = box;
    for (let i = 0; i < group.frames.length; i++) {
      const old = group.frames[i];
      old.sx = column(group, old.sx, old.sy);
      if (group.frames.findIndex((other) => other.sx === old.sx && other.sy === old.sy) < i) {
        removeExtra(group, i--);
        continue;
      }
      if (group.field || (box.right - box.left === f.w && box.bottom - box.top === f.h)) continue;
      const next = cell(group, old.w, old.h, old.pad);
      const delta = surfaceBytes(next.g.canvas) - surfaceBytes(old.g.canvas);
      next.g.drawImage(old.g.canvas, old.x - next.x, old.y - next.y);
      old.g.canvas.width = 0;
      Object.assign(old, next);
      bytes += delta;
      if (i) budget.used += delta;
    }
  }
  function prepare(group, job) {
    const { image, p, grid } = job,
      frames = group.frames;
    const dims = spriteGrid(image, 32, 48);
    if (
      !frames.length ||
      group.sheet !== sheets.get(image) ||
      group.sheet.url !== image.currentSrc ||
      dims?.width !== grid.width ||
      dims.height !== grid.height
    )
      return;
    if (!group.compacted) {
      compact(group, image, grid);
      group.compacted = true;
    }
    const base = frames[0],
      size = cost(base);
    const cap = capacity(group);
    const limit = job.self || group.walk ? (budget.ceiling ?? budget.limit) : budget.limit;
    function warm(x, y) {
      x = column(group, x, y);
      if (frames.some((f) => f.sx === x && f.sy === y)) return true;
      if (frames.length >= cap || budget.used + size > limit) return false;
      const frame = cell(group, base.w, base.h, base.pad);
      try {
        paint(frame, image, x, y, p);
      } catch {
        release(frame);
        return false;
      }
      frames.push(frame);
      bytes += size;
      budget.used += size;
      return true;
    }
    if (grid.rows === 4) {
      for (let y = 0; y < grid.height; y += base.h) if (!warm(0, y)) break;
    }
    // Predict only the active row once a walk has actually started.
    // At most one extra step per job, in addition to the direction anchors.
    if (group.walk && base.sy === group.walk.sy && base.sx === group.walk.sx) {
      warm(group.walk.next, base.sy);
    }
    group.walk = null;
  }
  function capacity(group) {
    const grid = group.grid;
    if (group.field && group.sheet?.stacked) return 1;
    if (grid?.rows !== 4) return grid?.rows === 1 ? grid.columns : 3;
    return group.own && group.field ? grid.columns * 4 : grid.columns + 3;
  }
  function predict(group, image, p, self, sx, sy, prev) {
    const grid = group.grid;
    if (
      !grid ||
      !budget.requestIdle ||
      group.unreadable ||
      grid.columns < 2 ||
      group.frames.length >= capacity(group)
    )
      return;
    const delta = prev === (sx + 32) % grid.width ? -32 : 32;
    const next = column(group, (sx + delta + grid.width) % grid.width, sy);
    if (group.frames.some((f) => f.sx === next && f.sy === sy)) return;
    group.walk = { sx, sy, next };
    if (!jobs.has(group)) jobs.set(group, { image, p, grid, self });
    schedule();
  }
  function schedule() {
    if (idle !== null || !jobs.size) return;
    const token = epoch;
    idle = budget.requestIdle((deadline) => {
      if (token !== epoch) return;
      idle = null;
      const start = budget.clock();
      let n = 0;
      for (const [group, job] of jobs) {
        if (deadline.timeRemaining() < 2 || n++ >= 16 || budget.clock() - start >= 1.2) break;
        jobs.delete(group);
        try {
          prepare(group, job);
        } catch {
          drop(group);
        }
      }
      schedule();
    });
  }
  function get(hero, p, stats, standalone = false, self = false, view) {
    if (!hero?.drawIcon || temporaryOutfit(hero)) return null;
    const timer = stats?.timer;
    const begin = timer?.now();
    probe.globalAlpha = 1;
    let group;
    try {
      if (!playerCell(hero, view, sprite)) hero.drawIcon(probe, true);
      if (!sprite.image) return null;
      const { image, sy, w, h } = sprite;
      let sx = sprite.sx;
      if (
        view &&
        typeof hero.getBgY === 'function' &&
        Number.isFinite(view.x) &&
        Number.isFinite(view.y) &&
        Number.isFinite(sprite.dx) &&
        Number.isFinite(sprite.dy) &&
        sprite.dw === w &&
        sprite.dh === h
      ) {
        view.iconDX = sprite.dx + Math.round(w / 2) - view.x;
        view.iconDY = sprite.dy + h - 2 - view.y - (view.sink || 0);
      }

      let colour = p.c;
      if (standalone) {
        colour = palettes.get(p);
        if (!colour) {
          colour = [p.light, p.c, p.dark].join('/');
          palettes.set(p, colour);
        }
      }
      group = lookup(hero, image, colour);
      const pad = standalone || (shapes && (group.unreadable || w !== 32 || h !== 48)) ? edgePad : 1;
      group.used = true;
      if (self) group.own = true;
      const frames = group.frames;
      if (
        frames.length &&
        ((group.grid && !aligned(group.grid, sx, sy, w, h)) ||
          frames[0].w !== w ||
          frames[0].h !== h ||
          frames[0].pad !== pad)
      ) {
        jobs.delete(group);
        group.walk = group.box = group.grid = null;
        group.compacted = false;
        trim(group);
      }
      if (!frames.length)
        group.field = !!(shapes && !standalone && w === 32 && h === 48 && !group.unreadable);
      if (!frames.length && group.sheet) {
        const grid = spriteGrid(image, w, h);
        group.packed = false;
        if (aligned(grid, sx, sy, w, h)) {
          group.packed = !!(
            !shapes &&
            !standalone &&
            view?.pack &&
            atlas.enabled() &&
            /^#[0-9a-f]{6}$/i.test(colour)
          );
          group.grid = grid;
          group.anchor = 0;
          if (budget.requestIdle && !group.unreadable) {
            jobs.set(group, { image, p, grid, self });
            schedule();
          }
        }
      }
      if (group.box) sx = column(group, sx, sy);
      for (let i = 0; i < frames.length; i++) {
        const f = frames[i];
        if (f.sx === sx && f.sy === sy) {
          if (i) {
            group.moved = true;
            if (frames[0].sy === sy) predict(group, image, p, self, sx, sy, frames[0].sx);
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
      const prev = old?.sx,
        prevRow = old?.sy;
      const size = old ? cost(old) : 0;
      // A verified, finite grid can retain steps immediately. Unknown sheets
      // still need to demonstrate a repeated crop before borrowing capacity.
      const grid = group.grid;
      const directional = grid?.rows === 4;
      const cap = capacity(group);
      let frame,
        expand = false;
      if (old && group.sheet) {
        const key = sy * 65536 + sx;
        const known = key === group.recent || key === group.previous || key === group.older;
        group.older = group.previous;
        group.previous = group.recent;
        group.recent = key;
        if (known) group.reuse = true;

        const room =
          budget.used + size <= (group.reuse || grid ? (budget.ceiling ?? budget.limit) : budget.limit);
        expand = frames.length < cap && room;
        if (stats && stats.evicted !== undefined) {
          if (known) stats.returns++;
          if (!expand) stats.evicted++;
          if (!room && frames.length < cap) stats.denied++;
          if (expand && budget.used + size > budget.limit) stats.grown++;
        }
      }
      if (!old || expand) {
        frame = cell(group, w, h, pad);
        bytes += cost(frame);
        budget.used += size;
      } else {
        let i = frames.length - 1;
        if (directional) while (i > 0 && frames[i].sx === group.anchor) i--;
        frame = frames.splice(i, 1)[0];
      }
      frames.unshift(frame);
      try {
        paint(frame, image, sx, sy, p, stats);
      } catch (error) {
        if (!frame.field) throw error;
        trim(group);
        jobs.delete(group);
        group.unreadable = true;
        group.field = false;
        frame = cell(group, w, h, edgePad);
        frames.push(frame);
        bytes += cost(frame);
        paint(frame, image, sx, sy, p, stats);
      }
      if (old && group.grid && prevRow === sy) predict(group, image, p, self, sx, sy, prev);
      frame.generated = true;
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
    atlas,
    prepareActor(hero, p, pack) {
      const image = hero.img || hero.sprite;
      if (!image || !stable(image, animationKey(hero, image))) return;
      get(hero, p, null, false, false, { pack });
    },
    bytes: () => bytes + edge.bytes() + atlas.overhead(),
    fieldBytes: () => fields,
    prune() {
      edge.prune();
      for (const group of groups) {
        if (!group.used) drop(group);
        else {
          if (group.grid?.rows === 4) {
            if (!group.moved)
              for (let i = group.frames.length - 1; i > 0; i--) {
                const f = group.frames[i];
                if (f.sx === group.anchor) continue;
                removeExtra(group, i);
              }
          } else if (!group.moved && group.frames.length > 1) trim(group, 1);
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
      // After a crowd leaves, a handful of actors should not pin entire pages.
      if (atlas.sparse()) {
        for (const group of groups)
          if (group.packed) {
            for (const cell of group.frames) if (cell.page) atlas.spill(cell);
            group.packed = false;
          }
      }
    },
    clear() {
      epoch++;
      if (idle !== null) budget.cancelIdle?.(idle);
      idle = null;
      jobs.clear();
      edge.clear();
      atlas.reset();
      for (const group of groups) drop(group);
      sheets = new WeakMap();
      actors = new WeakMap();
    },
  };
}
