import { atlasTrial } from './atlas-trial.js';
import { frameTrial } from './frame-trial.js';
import { captureRects } from './rectangles.js';
// Diagnostic only. Two private sources, each copied into its own Canvas 2D
// destination. No readback in the timed loop and no WebGL on the game canvas.
const size = 256,
  counts = [256, 2048],
  warm = 6,
  samples = 40;
const vertex = `#version 300 es
layout(location=0) in vec4 box;
layout(location=1) in vec4 ink;
out vec4 tint;
void main(){
 vec2 corner=vec2(gl_VertexID & 1,gl_VertexID >> 1);
 tint=ink;
 vec2 p=box.xy+corner*box.zw;
 gl_Position=vec4((p/128.0-1.0)*vec2(1.0,-1.0),0.0,1.0);
}`;
const fragment = `#version 300 es
precision highp float;
in vec4 tint;
out vec4 color;
void main(){
 color=vec4(tint.rgb*tint.a,tint.a);
}`;
function stats(a) {
  a.sort((x, y) => x - y);
  return { avg: a.reduce((x, y) => x + y, 0) / a.length, p95: a[Math.ceil(0.95 * a.length) - 1] };
}
export function createHybrid(doc, now, patterns = [], contours = []) {
  const canvases = [];
  function surface() {
    const c = doc.createElement('canvas');
    c.width = c.height = size;
    canvases.push(c);
    return c;
  }
  let gl, buffer, program, full, frames, atlas;
  const shaders = [];
  const rows = [];
  let phase = 0,
    tick = -warm,
    plain = [],
    batch = [];
  function dispose() {
    atlas?.dispose();
    atlas = null;
    full?.dispose();
    full = null;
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
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 32, 16);
    gl.vertexAttribDivisor(1, 1);
    gl.vertexAttribDivisor(0, 1);
    const init = now() - start;
    const ctx = surface().getContext('2d'),
      a = surface().getContext('2d'),
      b = surface().getContext('2d');
    ctx.fillStyle = 'rgba(255,128,32,0.65)';
    const data = counts.map((n) => new Float32Array(8 * n));
    let recordings = [];
    const total = counts.length + patterns.length;
    function draw2d(rects, styles) {
      const before = now();
      ctx.clearRect(0, 0, size, size);
      let last, alpha;
      for (let i = 0; i < rects.length; i += 8) {
        if (styles) {
          if (last !== styles[i / 8]) ctx.fillStyle = last = styles[i / 8];
          if (alpha !== rects[i + 7]) ctx.globalAlpha = alpha = rects[i + 7];
        }
        ctx.fillRect(rects[i], rects[i + 1], rects[i + 2], rects[i + 3]);
      }
      a.clearRect(0, 0, size, size);
      a.drawImage(ctx.canvas, 0, 0);
      return now() - before;
    }
    function drawGl(rects) {
      const before = now();
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.bufferData(gl.ARRAY_BUFFER, rects, gl.STREAM_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, rects.length / 8);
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
        if (phase === total) {
          try {
            if (!frames) {
              full ??= frameTrial(doc, now, gl, source, [...patterns, ...contours]);
              frames = full.next();
              if (frames) {
                full.dispose();
                full = null;
              }
              return;
            }
            atlas ??= atlasTrial(doc, now, gl, source, contours);
            const retained = atlas.next();
            if (retained) return { rows, init, samples, frames, retained };
          } catch {
            return { rows, init, samples, frames, failed: true };
          }
          return;
        }
        const job = patterns[phase - counts.length];
        if (job && recordings.length < 4) {
          recordings.push(captureRects(doc, job.renderer, job.p, recordings.length * 23 + 1));
          return;
        }
        const { values: rects, styles } = job ? recordings[(tick + warm) % 4] : { values: data[phase] };
        let random = 17407 + tick;
        if (!job)
          for (let i = 0; i < rects.length; i += 8) {
            random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
            rects[i] = (random >>> 16) % 154;
            rects[i + 1] = (random & 65535) % 154;
            rects[i + 2] = 1 + ((random >>> 7) & 3);
            rects[i + 3] = 1 + ((random >>> 18) & 1);
            rects[i + 4] = 1;
            rects[i + 5] = 128 / 255;
            rects[i + 6] = 32 / 255;
            rects[i + 7] = 166 / 255;
          }
        const first = tick % 2 === 0;
        let x, y;
        if (first) x = draw2d(rects, styles);
        y = drawGl(rects);
        if (!first) x = draw2d(rects, styles);
        if (tick >= 0) {
          plain.push(x);
          batch.push(y);
        }
        if (++tick === samples) {
          rows.push({
            count: job ? job.p.name + ' (' + styles.length + ')' : counts[phase],
            plain: stats(plain),
            batch: stats(batch),
            mismatch: verify(),
          });
          recordings = [];
          phase++;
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
