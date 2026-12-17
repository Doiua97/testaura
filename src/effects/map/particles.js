// One deterministic sequence shared by floor, ornaments and sky.
function sample(i) {
  const x = Math.sin(i * 53.879 + 13.54) * 8734.134;
  return x - Math.floor(x);
}
export const seed = Float64Array.from({ length: 931 }, (_, i) => sample(i));
export const particleSeed = (i) => seed[i] ?? sample(i);
