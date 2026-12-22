import { configurePose, poseRoles } from '../src/engine/poses.js';
import { pixelFrame } from '../src/engine/layout.js';
import { createBrush } from '../src/effects/pixel.js';

// Observe the real brush at build time. Keep the original origin for identical
// subpixel transforms and gradient sampling on the client.
export function measure(p, draw, front, steps, role) {
  let a = 1,
    b = 0,
    c = 0,
    d = 1,
    e = 0,
    f = 0,
    painted = false,
    st = [],
    minX,
    maxX,
    minY,
    maxY;
  const g = {
    save() {
      st.push([a, b, c, d, e, f]);
    },
    restore() {
      [a, b, c, d, e, f] = st.pop();
    },
    translate(x, y) {
      e += a * x + c * y;
      f += b * x + d * y;
    },
    rotate(t) {
      let u = Math.cos(t),
        v = Math.sin(t);
      [a, b, c, d] = [a * u + c * v, b * u + d * v, c * u - a * v, d * u - b * v];
    },
    scale(x, y) {
      a *= x;
      b *= x;
      c *= y;
      d *= y;
    },
    createRadialGradient() {
      return { addColorStop() {} };
    },
    fillRect(x, y, w, h) {
      if (w && h) painted = true;
      const X = e + a * x + c * y,
        Y = f + b * x + d * y;
      minX = Math.min(minX, X + Math.min(0, a * w) + Math.min(0, c * h));
      maxX = Math.max(maxX, X + Math.max(0, a * w) + Math.max(0, c * h));
      minY = Math.min(minY, Y + Math.min(0, b * w) + Math.min(0, d * h));
      maxY = Math.max(maxY, Y + Math.max(0, b * w) + Math.max(0, d * h));
    },
  };

  minX = front || role ? 0 : -43;
  maxX = front || role ? 0 : 43;
  minY = front || role ? 0 : -62;
  maxY = front || role ? 0 : 24;
  const brush = createBrush(g, p, front);
  for (const n of steps) {
    const tools = brush(n / 30);
    if (role) configurePose(tools, role);
    draw(tools);
  }
  if (![minX, minY, maxX, maxY].every(Number.isFinite))
    throw Error('Invalid geometry: ' + p.id + ' ' + (role || (front ? 'front' : 'back')));
  return { minX, maxX, minY, maxY, painted };
}
function* samples() {
  for (let n = 0; n < 3600; n += 2) yield n;
  for (let n = 1; n <= 600; n++) yield n * 5113;
}
export function dimensions(p, draw) {
  // Authored scenes use a fixed, clipped viewport and a common origin on all three planes.
  if (p.art) return [112, 102, 112, 102];
  const { x, y, width, height, backWidth, backHeight } = pixelFrame;
  const padded = (v) => Math.ceil((v + 8) / 4) * 4;
  let visible = false;
  const sizes = [false, true].flatMap((front) => {
    const { minX, maxX, minY, maxY, painted } = measure(p, draw, front, samples());
    visible ||= painted;
    const w = front ? width : backWidth,
      h = front ? height : backHeight;
    if (!(minX > -x && maxX < w - x && minY > -y && maxY < h - y))
      throw Error('Pixel frame overflow: ' + p.id);
    return [Math.min(w, x + padded(maxX)), Math.min(h, y + padded(maxY))];
  });
  if (!visible) throw Error('Empty drawing: ' + p.id);
  // Store independent origins for the poses used only after turning.
  if (p.mount)
    for (const role of poseRoles(p.mount)) {
      const { minX, maxX, minY, maxY } = measure(p, draw, false, samples(), role);
      const ox = padded(-minX),
        oy = padded(-minY);
      const w = ox + padded(maxX),
        h = oy + padded(maxY);
      if (w > width || h > height) throw Error('Pose overflow: ' + p.id);
      sizes.push(ox, oy, w, h);
    }
  return sizes;
}
