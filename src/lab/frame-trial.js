// Only private throwaway renderers. The live Canvas and its prototype are never patched.
const W = 384,
  H = 256,
  warm = 4,
  samples = 12;
function stats(values) {
  values.sort((a, b) => a - b);
  return {
    avg: values.reduce((a, b) => a + b) / values.length,
    p95: values[Math.ceil(0.95 * values.length) - 1],
  };
}

// Offload consecutive runs of axis-aligned colour fills. Preserve gradients,
// transforms, clipping and ordering by flushing before every other operation.
function recorder(gl, source, threshold) {
  const values = new Float32Array(4096 * 8);
  const styles = new Array(4096),
    alphas = new Float64Array(4096),
    inks = new Map();
  let batches = 0,
    boxes = 0;
  function canvas(c) {
    const g = c.getContext('2d'),
      fill = g.fillRect.bind(g),
      save = g.save.bind(g),
      restore = g.restore.bind(g),
      blit = g.drawImage.bind(g),
      identity = g.resetTransform.bind(g);
    let count = 0,
      m;
    function flush() {
      if (!count) return;
      if (count < threshold) {
        save();
        try {
          identity();
          for (let i = 0; i < count; i++) {
            if (!i || styles[i] !== styles[i - 1]) g.fillStyle = styles[i];
            if (!i || alphas[i] !== alphas[i - 1]) g.globalAlpha = alphas[i];
            const k = i * 8;
            fill(values[k], values[k + 1], values[k + 2], values[k + 3]);
          }
        } finally {
          restore();
        }
        count = 0;
        return;
      }
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, values, gl.STREAM_DRAW, 0, count * 8);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
      save();
      try {
        identity();
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
        blit(source, 0, 0);
      } finally {
        restore();
      }
      batches++;
      boxes += count;
      count = 0;
    }
    for (const key of [
      'clearRect',
      'drawImage',
      'translate',
      'rotate',
      'scale',
      'transform',
      'setTransform',
      'resetTransform',
      'save',
      'restore',
      'clip',
      'fill',
      'stroke',
      'strokeRect',
      'putImageData',
      'fillText',
      'strokeText',
    ]) {
      const original = g[key].bind(g);
      g[key] = function (...args) {
        flush();
        m = null;
        return original(...args);
      };
    }
    g.fillRect = function (x, y, w, h) {
      const col = g.fillStyle;
      m ??= g.getTransform();
      if (
        typeof col !== 'string' ||
        !/^#[0-9a-f]{6}$/i.test(col) ||
        g.globalCompositeOperation !== 'source-over' ||
        m.a !== 1 ||
        m.d !== 1 ||
        m.b ||
        m.c ||
        !Number.isInteger(x + m.e) ||
        !Number.isInteger(y + m.f) ||
        !Number.isInteger(w) ||
        !Number.isInteger(h) ||
        w <= 0 ||
        h <= 0 ||
        c.width > 256 ||
        c.height > 256
      ) {
        flush();
        return fill(x, y, w, h);
      }
      if (threshold > 1) {
        styles[count] = col;
        alphas[count] = g.globalAlpha;
      }
      let rgb = inks.get(col);
      if (rgb === undefined) {
        rgb = parseInt(col.slice(1), 16);
        inks.set(col, rgb);
      }
      const k = count * 8;
      values[k] = x + m.e;
      values[k + 1] = y + m.f;
      values[k + 2] = w;
      values[k + 3] = h;
      values[k + 4] = (rgb >>> 16) / 255;
      values[k + 5] = ((rgb >>> 8) & 255) / 255;
      values[k + 6] = (rgb & 255) / 255;
      values[k + 7] = g.globalAlpha;
      if (++count === 4096) flush();
    };
  }
  return {
    canvas,
    tools() {},
    get batches() {
      return batches;
    },
    get boxes() {
      return boxes;
    },
  };
}
function compositor(gl, source) {
  source.width = W;
  source.height = H;
  gl.viewport(0, 0, W, H);
  const program = gl.createProgram();
  for (const [type, body] of [
    [
      gl.VERTEX_SHADER,
      `out vec2 uv;
    void main(){vec2 v=vec2(gl_VertexID&1,gl_VertexID>>1);uv=vec2(v.x,1.-v.y);gl_Position=vec4(2.*v-1.,0.,1.);}`,
    ],
    [
      gl.FRAGMENT_SHADER,
      `precision highp float;in vec2 uv;uniform sampler2D tex;out vec4 color;
     void main(){color=texture(tex,uv);}`,
    ],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\n' + body);
    gl.compileShader(s);
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('shader');
  gl.useProgram(program);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.disableVertexAttribArray(0);
  gl.disableVertexAttribArray(1);
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  for (const key of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, key, gl.NEAREST);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, W, H);
  return {
    draw(layers, dest) {
      gl.clear(gl.COLOR_BUFFER_BIT);
      for (const g of layers) {
        gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, g.canvas);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      dest.drawImage(source, 0, 0);
    },
    dispose() {
      gl.deleteTexture(tex);
      gl.deleteProgram(program);
    },
  };
}
export function frameTrial(doc, now, gl, source, jobs) {
  const canvases = [],
    rows = [];
  function make(read = false) {
    const c = doc.createElement('canvas');
    c.width = W;
    c.height = H;
    canvases.push(c);
    return c.getContext('2d', { willReadFrequently: read });
  }
  const a = make(),
    b = make(),
    check = make(true),
    layers = [make(), make(), make()],
    pair = layers.slice(1);
  const plan = [
    ...[1, 256].flatMap((batch) => jobs.filter((j) => j.p.kind === 'pixel').map((j) => ({ ...j, batch }))),
    ...jobs,
  ];
  let composite,
    plain,
    other,
    observer,
    base,
    candidate,
    changed,
    differences,
    painted,
    tick = -warm;
  function release() {
    plain?.reset();
    other?.reset();
    plain = other = observer = null;
  }
  function dispose() {
    release();
    composite?.dispose();
    composite = null;
    for (const c of canvases) c.width = c.height = 0;
    canvases.length = 0;
  }
  function read(g) {
    check.clearRect(0, 0, W, H);
    check.drawImage(g.canvas, 0, 0);
    return new Uint32Array(check.getImageData(0, 0, W, H).data.buffer);
  }
  function next() {
    const job = plan[rows.length];
    if (!job) return rows;
    const { p, renderer, batch } = job;
    if (!plain) {
      plain = renderer.fork();
      other = renderer.fork();
      if (batch) observer = recorder(gl, source, batch);
      else composite ??= compositor(gl, source);
      base = [];
      candidate = [];
      changed = differences = painted = 0;
    }
    const parts = p.kind === 'contour' ? layers : pair;
    const f = { height: 48, self: true, scale: 1, facing: (tick + warm) % 4 };
    const t = ((tick + warm) * 17 + 0.001) / 30;
    function draw(r, dest, hybrid) {
      const start = now();
      dest.clearRect(0, 0, W, H);
      // The reference composites directly. The texture trial pays for its staging surfaces.
      function render() {
        for (const g of parts) {
          const out = hybrid && !batch ? g : dest;
          if (out === g) g.clearRect(0, 0, W, H);
          out.save();
          try {
            if (g === layers[0]) r.sky(out, p, t, W, H);
            else {
              out.translate(W / 2, 165);
              r.paint(out, p, t, g === layers[2], f);
            }
          } finally {
            out.restore();
          }
        }
      }
      if (hybrid && batch) r.observe(observer, render);
      else render();
      if (hybrid && !batch) composite.draw(parts, dest);
      return now() - start;
    }
    const first = tick % 2 === 0;
    let x, y;
    if (first) x = draw(plain, a, false);
    y = draw(other, b, true);
    if (!first) x = draw(plain, a, false);
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('GL');
    if (tick >= 0) {
      base.push(x);
      candidate.push(y);
      const left = read(a),
        right = read(b);
      let mismatch = 0,
        coverage = 0;
      for (let i = 0; i < left.length; i++) {
        if (left[i]) coverage++;
        if (left[i] !== right[i]) mismatch++;
      }
      if (!coverage) throw Error('empty');
      painted++;
      differences += mismatch;
      if (mismatch) changed++;
    }
    if (++tick === samples) {
      if (batch === 1 && !observer.boxes) throw Error('empty batch');
      rows.push({
        name: p.name,
        mode: batch === 256 ? 'serie ≥256' : batch ? 'prostokąty' : 'tekstury',
        transfers: observer?.batches,
        boxes: observer?.boxes,
        plain: stats(base),
        hybrid: stats(candidate),
        changed,
        differences,
        painted,
      });
      release();
      tick = -warm;
      if (rows.length === plan.length) return rows;
    }
  }
  return { next, dispose };
}
