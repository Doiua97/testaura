import { surfaceBytes } from './pool.js';

export const edgePad = 7;

const opacities = [1, 0.88, 0.72, 0.5];
// Half-widths of successive horizontal runs. The combined radii are 1, 2, 4 and 7 pixels.
const kernels = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 1, 2, 1, 0],
  [0, 2, 2, 3, 2, 2, 0],
];
// Work only on private alpha masks, including for sprites that forbid pixel reads.
function expand(source, target, kernel) {
  const radius = kernel.length >> 1;
  target.globalCompositeOperation = 'source-over';
  target.clearRect(0, 0, target.canvas.width, target.canvas.height);
  for (let dy = -radius; dy <= radius; dy++) {
    const span = kernel[dy + radius];
    for (let dx = -span; dx <= span; dx++) target.drawImage(source.canvas, dx, dy);
  }
}

// The transparent cells stay fixed in sprite coordinates while the actor moves.
function stipple(g, tile, dense) {
  tile.clearRect(0, 0, 4, 4);
  for (let y = 0; y < 4; y++) {
    for (let x = 0; x < 4; x++) {
      if (dense ? (x + y) % 2 === 0 : (x + 2 * y) % 4 === 0 && y !== 3) tile.fillRect(x, y, 1, 1);
    }
  }
  return g.createPattern(tile.canvas, 'repeat');
}

export function createAuraEdge(buffer) {
  let a,
    b,
    dots,
    screen,
    used = false;
  function clear() {
    if (a) {
      a.canvas.width = 0;
      b.canvas.width = 0;
    }
    a = b = dots = screen = null;
    used = false;
  }
  function paint(out, image, sx, sy, w, h, palette, dx = edgePad, dy = edgePad) {
    const { width, height } = out.canvas;
    if (!a || width !== a.canvas.width || height !== a.canvas.height) {
      clear();
      a = buffer(width, height);
      b = buffer(width, height);
      const tile = buffer(4, 4);
      screen = stipple(a, tile, true);
      dots = stipple(a, tile, false);
      tile.canvas.width = 0;
    }
    used = true;
    a.globalCompositeOperation = 'source-over';
    a.clearRect(0, 0, width, height);
    a.drawImage(image, sx, sy, w, h, dx, dy, w, h);
    // Each pass consumes the previous mask after growing its successor.
    // The four shells do not overlap and the original body remains transparent.
    for (let i = 0; i < 4; i++) {
      const inside = i % 2 ? b : a,
        outside = i % 2 ? a : b;
      expand(inside, outside, kernels[i]);
      inside.globalCompositeOperation = 'source-out';
      inside.drawImage(outside.canvas, 0, 0);
      inside.globalCompositeOperation = 'source-in';
      inside.fillStyle = i === 0 ? palette.light : i === 1 ? palette.c : palette.dark;
      inside.fillRect(0, 0, width, height);
      if (i >= 2) {
        inside.globalCompositeOperation = 'destination-in';
        inside.fillStyle = i === 2 ? screen : dots;
        inside.fillRect(0, 0, width, height);
      }
      out.globalAlpha = opacities[i];
      out.drawImage(inside.canvas, 0, 0);
    }
  }
  return {
    paint,
    clear,
    bytes: () => (a ? surfaceBytes(a.canvas) + surfaceBytes(b.canvas) + 2 * 4 * 4 * 4 : 0),
    prune() {
      if (!used) clear();
      used = false;
    },
  };
}
