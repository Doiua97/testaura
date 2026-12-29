export const preset = {
  id: "p22",
  kind: "pixel",
  name: "Złoty cierń",
  order: 1,
  art: true,
  dark: "#4a1420",
  alt: "#a52e11",
  metal: "#ff6715",
  c: "#ffbd28",
  light: "#fff4a8"
};
export const scenery = { ground: "authored", motif: "sunburst", motion: "solar", tint: "#451519", accent: "#ff9b24" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, path, halo, arc, disc, at, mirror, stroke, dash, gem, gleam, blade, drift, cloud, plume, sin, cos, PI, R, T, white, fr, wave } = kit;
  const { t, d, a, b, c, h, v, m, p } = z, y = -10 - 3 * v;
  if (pass === "ground") {
    cloud(z, 40);
    halo(0, y, 40, b, 0.78);
    return;
  }
  if (!front) {
    if (!z.ground) halo(0, y, 40, b, 0.78);
    at(-z.dx * 3, y, () => {
      disc(0, 0, 20, 20, a);
      disc(0, 0, 18, 18, d);
      arc(0, 0, 18, 18, 0, T, c);
      arc(0, 0, 21, 21, 0, T, b);
      dash(0, 0, 23, 23, h, 12, t * 0.27, 0.33);
      for (let i = 0; i < 24; i++) {
        let u = T * i / 24 - 0.1 + 0.09 * sin(t), w = i % 3 ? 2 : 4, l = 26 + wave(i * 3 + t * 4) * 2 + v * 2 + (i % 3 ? 0 : 5);
        blade(cos(u) * 20, sin(u) * 20, cos(u) * l, sin(u) * l, w, a, b, c, h);
      }
      arc(0, 0, 20, 20, 0, T, h);
      for (let i = 0; i < 8; i++) {
        let u = i * PI / 4;
        halo(20 * cos(u), 20 * sin(u), 6, c);
        box(20 * cos(u), 20 * sin(u), white, 2, 2);
      }
    });
    if (z.ground) kit.floor(z, () => { for (let j = 0; j < 3; j++) dash(0, 22, 32 - 3 * j, 9 - j * 1.6, j === 1 ? c : b, 8, (j % 2 ? 1 : -1) * t * 0.55, 0.76); });
    drift(z, 26, c, h, 22, 60);
    mirror((s) => {
      for (let j = 0; j < 4; j++) plume(16 + 4 * j, 23 - j * 2, t, j + s * 4, 7 + 2 * j + R(6 * v + sin(t * 3 + j) * 2), a, b, c, h, s * z.dx);
    });
  } else {
    mirror((s) => {
      let q = [2, 26, 12, 24, 21, 18, 27, 6, 26, 1, 24, 0, 21, 3, 22, 7, 24, 5];
      stroke(q, c, d, 3);
      path(h, q.slice(0, 8));
      for (let j = 0; j < 4; j++) {
        let x = 10 + j * 5, y2 = 25 - j * j * 1.45;
        blade(x, y2, x + 8, y2 - 4 - j, 2, a, b, c, h);
      }
      gleam(q, fr(t * 0.36), h);
    });
    gem(0, 25, 4, 6, d, b, c, h);
    halo(0, 24, 8, b);
  }
}
