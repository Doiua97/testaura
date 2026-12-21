// One retained sprite atlas per trial. Only contiguous layers that lie below
// the actors may be flattened, never a foreground and a background together.
const size = 1024,
  stride = 10,
  cap = 1024;
function pipeline(gl, source, w, h) {
  source.width = w;
  source.height = h;
  gl.viewport(0, 0, w, h);
  const program = gl.createProgram();
  for (const [type, body] of [
    [
      gl.VERTEX_SHADER,
      `
    layout(location=0) in vec4 box;
    layout(location=1) in vec4 crop;
    layout(location=2) in vec2 style;
    out vec2 uv;
    flat out vec2 opt;
    flat out vec4 bounds;
    void main(){
      vec2 k=vec2(gl_VertexID&1,gl_VertexID>>1);
      vec2 v=(box.xy+box.zw*k)/vec2(${w}.,${h}.);
      gl_Position=vec4(2.*v.x-1.,1.-2.*v.y,0.,1.);
      uv=crop.xy+crop.zw*k;
      opt=style; bounds=vec4(crop.xy+.5,crop.xy+crop.zw-.5);
    }`,
    ],
    [
      gl.FRAGMENT_SHADER,
      `
    precision highp float;
    uniform sampler2D tex;
    in vec2 uv;
    flat in vec2 opt;
    flat in vec4 bounds;
    out vec4 color;
    void main(){
      vec2 px=clamp(uv,bounds.xy,bounds.zw);
      color=opt.x*(opt.y>.5 ? textureLod(tex,px/${size}.,0.) : texelFetch(tex,ivec2(px),0));
    }`,
    ],
  ]) {
    const s = gl.createShader(type);
    gl.shaderSource(s, '#version 300 es\n' + body);
    gl.compileShader(s);
    gl.attachShader(program, s);
    gl.deleteShader(s);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    throw Error('atlas shader');
  }
  gl.useProgram(program);
  const vao = gl.createVertexArray(),
    buffer = gl.createBuffer(),
    texture = gl.createTexture();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  const data = new Float32Array(stride * cap);
  gl.bufferData(gl.ARRAY_BUFFER, data.byteLength, gl.STREAM_DRAW);
  for (let i = 0; i < 3; i++) {
    gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i, i === 2 ? 2 : 4, gl.FLOAT, false, stride * 4, i * 16);
    gl.vertexAttribDivisor(i, 1);
  }
  gl.bindTexture(gl.TEXTURE_2D, texture);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, size, size);
  for (const k of [gl.TEXTURE_MAG_FILTER, gl.TEXTURE_MIN_FILTER])
    gl.texParameteri(gl.TEXTURE_2D, k, gl.LINEAR);
  const slots = new Map();
  let left = 0,
    top = 0,
    bottom = 0,
    n = 0,
    bytes = 0;
  function upload(image, tick) {
    let slot = slots.get(image);
    if (!slot) {
      if (left + image.width > size) {
        left = 0;
        top = bottom;
      }
      if (image.width > size || top + image.height > size) throw Error('atlas size');
      slots.set(image, (slot = { x: left, y: top, tick: -1 }));
      left += image.width;
      bottom = Math.max(bottom, top + image.height);
    }
    if (slot.tick !== tick) {
      gl.texSubImage2D(gl.TEXTURE_2D, 0, slot.x, slot.y, gl.RGBA, gl.UNSIGNED_BYTE, image);
      bytes += image.width * image.height * 4;
      slot.tick = tick;
    }
    return slot;
  }
  function put(slot, u, v, sw, sh, x, y, dw, dh, opacity, linear) {
    if (n === cap) throw Error('atlas commands');
    const j = n++ * stride;
    data[j] = x;
    data[j + 1] = y;
    data[j + 2] = dw;
    data[j + 3] = dh;
    data[j + 4] = slot.x + u;
    data[j + 5] = slot.y + v;
    data[j + 6] = sw;
    data[j + 7] = sh;
    data[j + 8] = opacity;
    data[j + 9] = linear ? 1 : 0;
  }
  function sky(atlas, veil, sheet, batch, count, theme, width, height, tick) {
    const shapes = upload(atlas.image, 0),
      kx = w / width,
      ky = h / height;
    put(upload(veil, 0), 0, 0, veil.width, veil.height, 0, 0, w, h, theme.opacity, true);
    const dynamic = theme.sheet && upload(sheet, tick);
    for (let i = 0; i < count * 6; i += 6) {
      const id = batch[i],
        x = batch[i + 1] * kx,
        y = batch[i + 2] * ky,
        dw = batch[i + 4] * kx,
        dh = batch[i + 5] * ky;
      if (id < 0) {
        const s = theme.sheet,
          k = -id - 1;
        put(
          dynamic,
          (k % s.columns) * s.w,
          Math.floor(k / s.columns) * s.h,
          s.w,
          s.h,
          x,
          y,
          dw,
          dh,
          batch[i + 3],
          false,
        );
      } else {
        const tile = atlas.tiles[id];
        put(shapes, tile[0], tile[1], tile[2], tile[3], x, y, dw, dh, batch[i + 3], tile[4]);
      }
    }
  }
  return {
    sky,
    reset() {
      left = top = bottom = n = bytes = 0;
      slots.clear();
    },
    ground(image, x, y, tick) {
      put(upload(image, tick), 0, 0, image.width, image.height, x, y, image.width, image.height, 1, false);
    },
    submit(dest) {
      if (!n) throw Error('empty atlas');
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, data, 0, n * stride);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
      dest.drawImage(source, 0, 0);
      const sent = bytes + n * stride * 4;
      n = bytes = 0;
      return sent;
    },
    dispose() {
      slots.clear();
      gl.bindVertexArray(null);
      gl.deleteVertexArray(vao);
      gl.deleteTexture(texture);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
    },
  };
}
export function atlasTrial(doc, now, gl, source, patterns) {
  const w = 768,
    h = 432;
  const jobs = patterns.map(({ p }) => ({ deck: [p], count: 1, sky: true }));
  if (patterns.length)
    for (const count of [50, 200]) jobs.push({ deck: patterns.map((j) => j.p), count, sky: false });
  const pipe = pipeline(gl, source, w, h);
  function output(read = false) {
    const c = doc.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d', { willReadFrequently: read });
  }
  const a = output(),
    b = output(),
    read = output(true),
    rows = [];
  function pixels(g) {
    read.clearRect(0, 0, w, h);
    read.drawImage(g.canvas, 0, 0);
    return new Uint32Array(read.getImageData(0, 0, w, h).data.buffer);
  }
  const summary = (values) => {
    values.sort((a, b) => a - b);
    return {
      avg: values.reduce((s, v) => s + v, 0) / values.length,
      p95: values[Math.ceil(0.95 * values.length) - 1],
    };
  };
  let index = 0,
    base,
    other,
    actors,
    plain,
    hybrid,
    changed,
    differences,
    bytes,
    peak;
  function release() {
    base?.reset();
    other?.reset();
    base = other = null;
    pipe.reset();
  }
  function next() {
    const job = jobs[rows.length];
    if (!job) return rows;
    const { count, deck, sky } = job;
    if (!base) {
      base = patterns[0].renderer.fork();
      other = patterns[0].renderer.fork();
      // Retain every active ground, matching the engine on a live map.
      base.setActiveCount(deck.length);
      other.setActiveCount(deck.length);
      actors = Array.from({ length: count }, (_, i) => ({
        height: 48,
        self: i === 0,
        scale: 1,
        isolated: true,
        p: deck[i % deck.length],
      }));
      index = changed = differences = bytes = peak = 0;
      plain = [];
      hybrid = [];
    }
    const tick = Math.floor(index / 2) * 17,
      t = (tick + 0.001) / 30;
    for (let i = 0; i < count; i++) {
      const actor = actors[i];
      actor.x = count === 1 ? w / 2 : Math.round(23 + ((i * 73 + index * 2) % (w - 46)));
      actor.y = count === 1 ? h / 2 + 26 : Math.round(54 + ((i * 41 + index) % (h - 68)));
    }
    let sent = 0,
      actor;
    const sink = {
      drawImage(image, x, y) {
        pipe.ground(image, x + actor.x, y + actor.y, tick);
      },
    };
    function draw(g, r, useGL) {
      const start = now();
      g.clearRect(0, 0, w, h);
      g.save();
      r.sky(g, deck[0], t, w, h, useGL && sky ? pipe.sky : null);
      g.restore();
      if (useGL && sky) sent = pipe.submit(g);
      for (const front of [false, true]) {
        for (actor of actors) {
          if (useGL && !sky && !front) r.paint(sink, actor.p, t, false, actor);
          else {
            g.save();
            g.translate(actor.x, actor.y);
            r.paint(g, actor.p, t, front, actor);
            g.restore();
          }
        }
        if (useGL && !sky && !front) sent = pipe.submit(g);
      }
      return now() - start;
    }
    let x, y;
    if (index % 4 < 2) {
      x = draw(a, base, false);
      y = draw(b, other, true);
    } else {
      y = draw(b, other, true);
      x = draw(a, base, false);
    }
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('atlas unavailable');
    if (index >= 4) {
      plain.push(x);
      hybrid.push(y);
      bytes += sent;
      const l = pixels(a),
        r = pixels(b);
      let mismatch = 0,
        coverage = 0;
      for (let j = 0; j < l.length; j++) {
        if (l[j]) coverage++;
        if (l[j] !== r[j]) {
          mismatch++;
          for (let k = 0; k < 32; k += 8)
            peak = Math.max(peak, Math.abs(((l[j] >>> k) & 255) - ((r[j] >>> k) & 255)));
        }
      }
      if (!coverage) throw Error('empty');
      differences += mismatch;
      if (mismatch) changed++;
    }
    if (++index === 20) {
      rows.push({
        name: sky ? deck[0].name : 'Podłoże ×' + count,
        plain: summary(plain),
        hybrid: summary(hybrid),
        painted: plain.length,
        changed,
        differences,
        peak,
        bytes: bytes / plain.length,
      });
      release();
      if (rows.length === jobs.length) return rows;
    }
  }
  return {
    next,
    dispose() {
      release();
      pipe.dispose();
      for (const g of [a, b, read]) g.canvas.width = g.canvas.height = 0;
    },
  };
}
