// Diagnostic only. Two private sources, each copied into its own Canvas 2D
// destination. No readback in the timed loop and no WebGL on the game canvas.
const size = 160,
  counts = [256, 2048],
  warm = 6,
  samples = 40;
const vertex = `#version 300 es
layout(location=0) in vec4 box;
void main(){
 vec2 corner=vec2(gl_VertexID & 1,gl_VertexID >> 1);
 vec2 p=box.xy+corner*box.zw;
 gl_Position=vec4((p/80.0-1.0)*vec2(1.0,-1.0),0.0,1.0);
}`;
const fragment = `#version 300 es
precision highp float;
out vec4 color;
void main(){
 color=vec4(1.,128./255.,32./255.,1.)*(166./255.);
}`;
function stats(a) {
  a.sort((x, y) => x - y);
  return { avg: a.reduce((x, y) => x + y, 0) / a.length, p95: a[Math.ceil(0.95 * a.length) - 1] };
}
export function createHybrid(doc, now) {
  const canvases = [];
  function surface() {
    const c = doc.createElement('canvas');
    c.width = c.height = size;
    canvases.push(c);
    return c;
  }
  let gl, buffer, program;
  const shaders = [];
  const rows = [];
  let phase = 0,
    tick = -warm,
    plain = [],
    batch = [];
  function dispose() {
    if (gl) {
      if (buffer) gl.deleteBuffer(buffer);
      if (program) gl.deleteProgram(program);
      for (const s of shaders) gl.deleteShader(s);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      gl = null;
    }
    for (const c of canvases) c.width = c.height = 0;
    canvases.length = 0;
  }
  function skip(message) {
    dispose();
    return { next: () => ({ message, rows: [] }), dispose };
  }
  try {
    const start = now(),
      source = surface();
    gl = source.getContext('webgl2', {
      alpha: true,
      antialias: false,
      premultipliedAlpha: true,
      depth: false,
      stencil: false,
    });
    if (!gl) return skip('WebGL 2 niedostępne.');
    program = gl.createProgram();
    function attach(type, code) {
      const s = gl.createShader(type);
      shaders.push(s);
      gl.shaderSource(s, code);
      gl.compileShader(s);
      gl.attachShader(program, s);
    }
    attach(gl.VERTEX_SHADER, vertex);
    attach(gl.FRAGMENT_SHADER, fragment);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return skip('Błąd kompilacji WebGL 2.');
    gl.useProgram(program);
    gl.enable(gl.BLEND);
    gl.disable(gl.DITHER);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(0, 1);
    const init = now() - start;
    const ctx = surface().getContext('2d'),
      a = surface().getContext('2d'),
      b = surface().getContext('2d');
    ctx.fillStyle = 'rgba(255,128,32,0.65)';
    const data = counts.map((n) => new Float32Array(4 * n));
    function draw2d(rects) {
      const before = now();
      ctx.clearRect(0, 0, size, size);
      for (let i = 0; i < rects.length; i += 4)
        ctx.fillRect(rects[i], rects[i + 1], rects[i + 2], rects[i + 3]);
      a.clearRect(0, 0, size, size);
      a.drawImage(ctx.canvas, 0, 0);
      return now() - before;
    }
    function drawGl(rects) {
      const before = now();
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, rects, gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rects.length / 4);
      b.clearRect(0, 0, size, size);
      b.drawImage(source, 0, 0);
      return now() - before;
    }
    function verify() {
      // Keep the measurement surfaces free of readback hints.
      const ref = surface().getContext('2d', { willReadFrequently: true });
      ref.drawImage(a.canvas, 0, 0);
      const left = ref.getImageData(0, 0, size, size).data;
      ref.clearRect(0, 0, size, size);
      ref.drawImage(b.canvas, 0, 0);
      const right = ref.getImageData(0, 0, size, size).data;
      let mismatch = 0,
        painted = 0;
      for (let i = 0; i < left.length; i += 4) {
        if (left[i + 3]) painted++;
        if (
          left[i] !== right[i] ||
          left[i + 1] !== right[i + 1] ||
          left[i + 2] !== right[i + 2] ||
          left[i + 3] !== right[i + 3]
        )
          mismatch++;
      }
      if (!painted || gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw Error('WebGL 2');
      return mismatch;
    }
    function next() {
      try {
        if (gl.isContextLost()) throw Error('WebGL 2');
        const rects = data[phase];
        let random = 17407 + tick;
        for (let i = 0; i < rects.length; i += 4) {
          random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
          rects[i] = (random >>> 16) % 154;
          rects[i + 1] = (random & 65535) % 154;
          rects[i + 2] = 1 + ((random >>> 7) & 3);
          rects[i + 3] = 1 + ((random >>> 18) & 1);
        }
        const first = tick % 2 === 0;
        let x, y;
        if (first) x = draw2d(rects);
        y = drawGl(rects);
        if (!first) x = draw2d(rects);
        if (tick >= 0) {
          plain.push(x);
          batch.push(y);
        }
        if (++tick === samples) {
          rows.push({ count: counts[phase], plain: stats(plain), batch: stats(batch), mismatch: verify() });
          if (++phase === counts.length) return { rows, init, samples };
          tick = -warm;
          plain = [];
          batch = [];
        }
      } catch {
        return { message: 'Nie udało się potwierdzić obrazu WebGL 2.', rows: [] };
      }
    }
    return { next, dispose };
  } catch {
    return skip('Nie udało się uruchomić WebGL 2.');
  }
}
