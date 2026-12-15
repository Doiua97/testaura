import { observe } from './surface.js';
import { createPool } from './pool.js';
import { piecesRenderer } from './pieces.js';
import { layeredRenderer } from './layers.js';
import { lights } from '../effects/pieces.js';
import { glows } from '../effects/layers.js';

export function createRenderer(images) {
  const pool = createPool(24, 3 * 1024 * 1024);
  const styles = { pieces: piecesRenderer(images, pool), layers: layeredRenderer(images, pool) };
  return {
    paint(ctx, p, t, front, frame) {
      return styles[p.style].paint(ctx, p, t, front, frame);
    },
    drawName(ctx, frame, below) {
      styles[frame.p.style].drawName(ctx, frame, below);
    },
    observe,
    lightBytes: () => lights.bytes() + glows.bytes(),
    geometryBytes: pool.geometryBytes,
    layers: pool.size,
    setActiveCount: pool.setActiveCount,
    prune(t) {
      pool.prune(t);
      lights.prune(t);
      glows.prune(t);
    },
    bytes() {
      return pool.bytes() + lights.bytes() + glows.bytes();
    },
    reset() {
      pool.clear();
      lights.clear();
      glows.clear();
    },
  };
}
