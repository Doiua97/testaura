import { createPool } from './pool.js';
import { piecesRenderer } from './pieces.js';
import { layeredRenderer } from './layers.js';
import { lights } from '../effects/pieces.js';
import { glows } from '../effects/layers.js';

export function createRenderer(images) {
  const pool = createPool(24);
  const styles = { pieces: piecesRenderer(images, pool), layers: layeredRenderer(images, pool) };
  return {
    paint(ctx, p, t, front, frame) {
      styles[p.style].paint(ctx, p, t, front, frame);
    },
    drawName(ctx, frame, below) {
      styles[frame.p.style].drawName(ctx, frame, below);
    },
    layers: pool.size,
    reset() {
      pool.clear();
      lights.clear();
      glows.clear();
    },
  };
}
