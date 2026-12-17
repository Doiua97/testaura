// Capture only integer, axis-aligned colour fills on newly created private layers.
// Gradients, paths and transforms with fractional edges stay outside this experiment.
export function captureRects(doc, renderer, p, tick) {
  const canvas = doc.createElement('canvas');
  canvas.width = canvas.height = 256;
  const g = canvas.getContext('2d'),
    values = [],
    styles = [];
  const observer = {
    canvas(c) {
      const ctx = c.getContext('2d');
      ctx.fillRect = function (x, y, w, h) {
        const colour = this.fillStyle,
          m = this.getTransform();
        x += m.e;
        y += m.f;
        if (
          typeof colour === 'string' &&
          /^#[a-f0-9]{6}$/i.test(colour) &&
          m.a === 1 &&
          m.d === 1 &&
          !m.b &&
          !m.c &&
          Number.isInteger(x) &&
          Number.isInteger(y) &&
          Number.isInteger(w) &&
          Number.isInteger(h) &&
          w > 0 &&
          h > 0
        ) {
          const r = Math.min(c.width, x + w),
            b = Math.min(c.height, y + h);
          x = Math.max(0, x);
          y = Math.max(0, y);
          if (x < r && y < b) {
            const rgb = parseInt(colour.slice(1), 16);
            values.push(
              x,
              y,
              r - x,
              b - y,
              (rgb >>> 16) / 255,
              ((rgb >>> 8) & 255) / 255,
              (rgb & 255) / 255,
              this.globalAlpha,
            );
            styles.push(colour);
          }
        }
      };
    },
    tools() {},
  };
  renderer.reset();
  try {
    renderer.observe(observer, () =>
      renderer.paint(g, p, (tick + 0.001) / 30, false, { self: true, height: 48, scale: 1 }),
    );
    if (!styles.length) throw Error('Brak operacji prostokątnych');
    return { values: new Float32Array(values), styles };
  } finally {
    renderer.reset();
    canvas.width = canvas.height = 0;
  }
}
