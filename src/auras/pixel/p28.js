export const preset = {
  id: "p28",
  kind: "pixel",
  name: "Błędne ogniki",
  order: 7,
  art: true,
  dark: "#052437",
  alt: "#045777",
  metal: "#03bea9",
  c: "#57ffd6",
  light: "#f3fff2"
};
export const scenery = { ground: "authored", motif: "fish", motion: "shoal", tint: "#04373c", accent: "#84dfff" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, halo, arc, disc, mirror, alpha, dash, blade, drift, cloud, plume, sin, cos, PI, A, T, fr, rng } = kit;
  let { t, dx, dy, m, v, a, b, c, h, d } = z;
  if (pass === "ground") {
    cloud(z);
    disc(0, 22, 32, 8, d);
    disc(0, 22, 30, 7, a);
    for (let j = 0; j < 5; j++) dash(0, 22, 15 + j * 4, 3 + j * 1.5, j % 2 ? c : b, j + 3, t * 0.66 + j, 0.55);
    return;
  }
  if (!front) {
    drift(z, 22, c, h, 25, 45);
    for (let j = 0; j < 12; j++) {
      let p = fr(t * 0.36 + j * 0.63), x = (j % 2 ? 1 : -1) * (16 + 18 * rng(j)) + 3 * cos(t * 3 + j), y = 20 - 48 * p;
      alpha(sin(p * PI), () => {
        let r = 1 + j % 2;
        arc(x, y, r, r, 0, T, b);
        box(x - 1, y - 1, h);
      });
    }
  }
  for (let s of [-1, 1]) {
    let point = function(j) {
      const w = u - j * 0.052, r = rad + 2.6 * cos(j * 0.24 - t * 4.5) * (j / 26);
      return [r * cos(w) - dx * j * 0.23, -4 + 24 * sin(w) + 6 * sin(2 * w) - dy * j * 0.2];
    };
    let u = t * 1.34 + (s > 0 ? 0 : PI), rad = 26 + v * 5;
    let near = sin(u) > 0.46 && A(cos(u)) < 0.9;
    if (near !== front) continue;
    const C = s === 1 ? c : "#88dcff", H = s === 1 ? h : "#fff5ad", B = s === 1 ? b : "#1388d8";
    const [x0, y0] = point(0);
    halo(x0, y0, 14, C, 0.66);
    for (let j = 34; j >= 0; j--) {
      let [x2, y2] = point(j), [x12, y12] = point(j + 1), f = j / 34, k = Math.atan2(y12 - y2, x12 - x2) + PI / 2, l = cos(k), r = sin(k), width = 1.1 + 3.4 * Math.exp(-((j - 5) ** 2) / 50);
      if (j === 22 || j === 9) for (let f2 of [-1, 1]) {
        let [ex, ey] = point(j + 8);
        blade(x2, y2, ex + f2 * l * (j === 22 ? 6 : 8), ey + f2 * r * (j === 22 ? 6 : 8), 2, a, B, C, H);
      }
      if (j > 24) {
        let w = 2 + sin(t * 5 + j * 0.33) * 1.8;
        for (let q of [-1, 1]) box(x2 + l * w * q, y2 + r * w * q, C, 1, 1);
        continue;
      }
      disc(x2, y2, width + 0.5, width + 0.5, d);
      disc(x2, y2, width, width, B);
      disc(x2 - l * 0.8, y2 - r * 0.8, width * 0.68, width * 0.68, C);
      if (j < 12) box(x2, y2, H, 2, 1);
    }
    for (let j = 1; j <= 12; j++) {
      let [x2, y2] = point(j);
      if (j % 4 === 0) box(x2, y2, s > 0 ? "#076664" : "#bf7333", 2, 2);
      else box(x2, y2, H);
    }
    let [x, y] = point(0), [x1, y1] = point(2), u1 = Math.atan2(y1 - y, x1 - x) + PI / 2;
    for (let f of [-1, 1]) {
      box(x + cos(u1) * f * 2, y + sin(u1) * f * 2, d);
      box(x + cos(u1) * f * 3, y + sin(u1) * f * 3, H);
    }
  }
  if (!front) {
    mirror((s) => {
      plume(18 + sin(t * 3 + s) * 3, -13 + 3 * cos(t * 2 + s), t, s, 10, d, b, c, h, dx * s);
    });
  }
}
