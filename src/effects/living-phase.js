export const saturate = (x) => Math.min(1, Math.max(0, x));
export function ramp(x, a, b) {
  const f = saturate((x - a) / (b - a));
  return f * f * (3 - 2 * f);
}
export function windowed(x, a, b, c, d) {
  return ramp(x, a, b) * (1 - ramp(x, c, d));
}
export function cloak(i, act) {
  let q = act.q;
  if (i === 1 || i === 3 || i === 6) return 1 - windowed(q, 0.06, 0.29, 0.71, 0.96);
  return 1;
}
