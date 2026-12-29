import { ramp } from "../effects/living-phase.js";
import { playerCell, temporaryOutfit } from "./outfit.js";
// One timeline per wearer. A map switch, teleport or outfit assignment discards
// the previous trajectory through the existing pose clock's continuity check.
export function actionFor(state, f, now) {
  const moving = !!f.walking;
  let a = state.action;
  if (!a) {
    const id = Number(state.id) || 0;
    const offset = f.self ? 0 : (Math.imul(id, 2654435761) >>> 0) / 4294967296 * 16;
    a = state.action = { dir: f.facing, moving, turned: -1, changed: -1, offset, run: +moving };
  }
  if (a.moving !== moving) {
    a.moving = moving;
    a.from = a.run;
    a.changed = now;
  }
  if (a.dir !== f.facing) {
    a.dir = f.facing;
    a.turned = now;
  }
  const elapsed = now - a.turned;
  a.bend = elapsed < 0.54 ? 1.6 * Math.sin(elapsed * 12) * Math.exp(-5 * elapsed) : 0;
  a.run = now - a.changed < 0.52 ? a.from + (+moving - a.from) * ramp(now - a.changed, 0, 0.52) : +moving;
  const phase = (now - state.start + a.offset) % 16;
  a.q = f.p.live !== 8 && phase >= 12 ? (phase - 12) / 4 : -1;
  a.time = now;
  return a;
}
export function readCell(frame) {
  const h = frame.hero;
  if (!h || temporaryOutfit(h)) return;
  const cell = {};
  if (playerCell(h, frame, cell)) return cell;
  if (!h.drawIcon) return;
  try {
    h.drawIcon({
      globalAlpha: 1,
      save() {
      },
      restore() {
      },
      fillRect() {
      },
      strokeRect() {
      },
      fillText() {
      },
      drawImage(image, sx, sy, w, h2) {
        if (arguments.length === 9 && w === 32 && h2 === 48 && !cell.image)
          Object.assign(cell, { image, sx, sy, w, h: h2 });
      }
    }, true);
  } catch {
    return;
  }
  if (cell.image) return cell;
}
// Sprite references are held for at most 0.95s of visible travel.
// Positions are in world pixels so camera movement cannot generate a ghost.
export function trackPath(a, f, cell) {
  const now = a.time, x = f.rx * 32, y = f.ry * 32;
  if (!Number.isFinite(x + y + now)) return;
  const samples = a.samples ??= [];
  const last = samples.at(-1);
  if (last?.time === now) return;
  if (last && cell && last.cell?.image !== cell.image && f.hero?.img) samples.length = 0;
  let point;
  while (samples.length >= 64 || samples[0]?.time < now - 0.95) point = samples.shift();
  point ??= {};
  point.time = now;
  point.x = x;
  point.y = y;
  point.row = f.facing;
  point.cell = cell;
  samples.push(point);
}
export function previous(a, age) {
  const samples = a.samples;
  if (!samples?.length) return { distance: 0 };
  const end = samples.at(-1), time = end.time - age;
  let k = samples.length - 1;
  while (k > 0 && samples[k].time > time) k--;
  const p = samples[k], next = samples[k + 1] ?? p;
  const u = Math.max(0, (time - p.time) / (next.time - p.time || 1));
  const x = p.x + (next.x - p.x) * u - end.x, y = p.y + (next.y - p.y) * u - end.y;
  return { x, y, row: p.row, cell: p.cell, distance: Math.hypot(x, y) };
}
