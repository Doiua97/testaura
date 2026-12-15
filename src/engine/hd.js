import { createPool, surfaceBytes } from './pool.js';
import { piecesRenderer } from './pieces.js';
import { layeredRenderer } from './layers.js';
import { lights } from '../effects/pieces.js';
import { glows } from '../effects/layers.js';

export function createRenderer(images) {
  const pool = createPool(24, 12 * 1024 * 1024);
  const styles = { pieces: piecesRenderer(images, pool), layers: layeredRenderer(images, pool) };
  return {
    paint(ctx, p, t, front, frame) {
      styles[p.style].paint(ctx, p, t, front, frame);
    },
    drawName(ctx, frame, below) {
      styles[frame.p.style].drawName(ctx, frame, below);
    },
    layers: pool.size,
    prune: pool.prune,
    bytes() {
      let total = pool.bytes();
      for (const img of lights.values()) total += surfaceBytes(img);
      for (const img of glows.values()) total += surfaceBytes(img);
      return total;
    },
    reset() {
      pool.clear();
      lights.clear();
      glows.clear();
    },
  };
}
