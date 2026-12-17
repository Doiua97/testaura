// Independent GL command stream. No readback from the game and no synchronous wait.
const vertex = `#version 300 es
uniform vec2 size;
uniform vec2 grid;
out vec2 uv;
void main(){
 uv=vec2(gl_VertexID&1,gl_VertexID>>1);
 float i=float(gl_InstanceID);
 vec2 center=(vec2(mod(i,grid.x),floor(i/grid.x))+0.5)/grid;
 gl_Position=vec4((center+(uv-0.5)*size)*2.0-1.0,0.,1.);
}`;
const fragment = `#version 300 es
precision mediump float;
in vec2 uv;
uniform sampler2D image;
out vec4 color;
void main(){color=texture(image,uv);}`;
const cases = [
  [1280, 720, 1, false],
  [1280, 720, 1, true],
  [1280, 720, 10, true],
  [1280, 720, 200, true],
  [1920, 1080, 1, true],
  [2560, 1440, 1, true],
];
export function createGpu(doc, now, runtime, p) {
  const canvas = doc.createElement('canvas'),
    rows = [],
    times = [],
    pending = [];
  let gl,
    ext,
    program,
    size,
    grid,
    tex,
    pass = 0,
    issued = 0,
    setup = false,
    done = false;
  const start = now();
  function dispose() {
    if (done) return;
    done = true;
    if (gl && !gl.isContextLost()) {
      for (const q of pending) gl.deleteQuery(q);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
    canvas.width = canvas.height = 0;
  }
  function init() {
    gl = canvas.getContext('webgl2', { antialias: false, depth: false, stencil: false });
    if (!gl) throw Error('WebGL 2 niedostępny');
    ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
    if (!ext) throw Error('Brak EXT_disjoint_timer_query_webgl2');
    program = gl.createProgram();
    for (const [kind, text] of [
      [gl.VERTEX_SHADER, vertex],
      [gl.FRAGMENT_SHADER, fragment],
    ]) {
      const shader = gl.createShader(kind);
      gl.shaderSource(shader, text);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error('Błąd programu WebGL 2');
    gl.useProgram(program);
    size = gl.getUniformLocation(program, 'size');
    grid = gl.getUniformLocation(program, 'grid');
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    const renderer = runtime.renderer(p);
    runtime.request([p]);
    const source = doc.createElement('canvas');
    tex = [
      [1280, 720],
      [340, 184],
      [136, 104],
    ].map(([w, h], i) => {
      source.width = w;
      source.height = h;
      const g = source.getContext('2d');
      if (i === 0) renderer.sky(g, p, 1, w, h);
      else {
        g.translate(w / 2, i === 1 ? 122 : 76);
        renderer.paint(g, p, 1, i === 2, { scale: 1, self: true, height: 48 });
      }
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      return texture;
    });
    source.width = source.height = 0;
  }
  function render(w, h, n, sky) {
    function draw(i, x, y, num) {
      const cols = num === 1 ? 1 : Math.ceil(Math.sqrt((num * w) / h));
      gl.bindTexture(gl.TEXTURE_2D, tex[i]);
      gl.uniform2f(size, x, y);
      gl.uniform2f(grid, cols, Math.ceil(num / cols));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, num);
    }
    gl.clear(gl.COLOR_BUFFER_BIT);
    if (sky) draw(0, 1, 1, 1);
    draw(1, 340 / w, 184 / h, n);
    draw(2, 136 / w, 104 / h, n);
  }
  function next() {
    try {
      if (!gl) init();
      if (gl.isContextLost()) throw Error('Utrata kontekstu');
      if (now() - start > 12000) throw Error('Limit czasu odczytu');
      const [w, h, n, sky] = cases[pass];
      if (!setup) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
        if (gl.drawingBufferWidth !== w || gl.drawingBufferHeight !== h) throw Error('Rozmiar niedostępny');
        render(w, h, n, sky);
        if (gl.getError() !== gl.NO_ERROR) throw Error('Błąd rysowania WebGL 2');
        setup = true;
        return;
      }
      const ready = pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE);
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) throw Error('Niespójny zegar GPU, odrzucono próbę');
      if (ready) {
        const q = pending.shift(),
          ns = gl.getQueryParameter(q, gl.QUERY_RESULT);
        gl.deleteQuery(q);
        if (!Number.isFinite(ns) || ns <= 0) throw Error('Nieprawidłowy odczyt zegara');
        times.push(ns / 1e6);
      }
      if (issued < 20 && pending.length < 4) {
        const q = gl.createQuery();
        if (!q) throw Error('Brak zapytania GPU');
        pending.push(q);
        gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
        try {
          render(w, h, n, sky);
        } finally {
          gl.endQuery(ext.TIME_ELAPSED_EXT);
        }
        issued++;
      }
      if (times.length === 20) {
        if (gl.getError() !== gl.NO_ERROR) throw Error('Błąd licznika GPU');
        times.sort((a, b) => a - b);
        rows.push({
          label: w + '×' + h + ' ×' + n + (sky ? ' z tłem' : ' bez tła'),
          count: times.length,
          median: (times[9] + times[10]) / 2,
          p95: times[18],
        });
        setup = false;
        times.length = issued = 0;
        if (++pass === cases.length) return { rows };
      }
    } catch (error) {
      return { reason: error.message || 'Błąd próby WebGL 2' };
    }
  }
  return { next, dispose };
}
