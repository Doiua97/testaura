// Test hooks exist only while synchronously creating private, detached surfaces.
let observer;
export function observe(next, run) {
  const old = observer;
  observer = next;
  try {
    return run();
  } finally {
    observer = old;
  }
}
export function surface(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, w);
  canvas.height = Math.max(1, h);
  observer?.canvas(canvas);
  return canvas;
}
export function watchTools(tools) {
  observer?.tools(tools);
}
