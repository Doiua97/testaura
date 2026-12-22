export const preset = { id: "p36", kind: "pixel", name: "Jad bazyliszka", order: 15, art: true, dark: "#072226", alt: "#075346", metal: "#09b678", c: "#8cef57", light: "#fff8ad" };
export const scenery = { ground: "authored", motif: "cobra", motion: "spore", tint: "#063027", accent: "#eaff7b" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, halo, disc, poly, at, mirror, dash, gem, blade, drift, cloud, sin, cos, PI, T, gold, white } = kit;
  const { t, d, a, b, c, h, v, dx, dy, m } = z;
  if (pass === "ground") {
    cloud(z);
    dash(0, 21, 30, 9, b, 6, -t * 0.5, 0.92);
    return;
  }
  if (!front) {
    mirror((s) => {
      let f = t * 1.9 + s * 1.4, X = 22 + sin(f) * 6 - dx * s * 5, Y = -18 + cos(f) * 5 - v * 6 - dy * 3;
      for (let j = 0; j <= 34; j++) {
        let u = j / 34, x = X * u + (1 - u) * 7 + sin(u * T * 1.4 - f) * (9 + 4 * v) * sin(u * PI) + 8 * sin(u * PI), y2 = 23 + u * (Y - 23), r = 2 + 2 * u;
        disc(x, y2, r + 1, 3, d);
        disc(x, y2, r, 2, a);
        disc(x - 1, y2, r - 1, 2, b);
        if (j % 3 === 0) {
          line(x - r, y2 - 1, x, y2 + 1, c);
          line(x, y2 + 1, x + r, y2 - 1, a);
          box(x - 2, y2, h);
        }
      }
      at(X, Y, () => {
        let r = 7 + 4 * v;
        halo(0, 0, 19, b);
        mirror(() => {
          poly(a, [0, -6, r, -4, r + 2, 1, 5, 12, 0, 15]);
          path(c, [0, -6, r, -4, r + 2, 1, 5, 12, 0, 15]);
          for (let j = 0; j < 4; j++) line(3, 3 + j * 2, r - j, 1 + j * 2, j === 1 ? gold : b);
          gem(6, 1, 2, 3, d, a, c, h);
        });
        poly(d, [-8, -5, -3, -9, 4, -6, 5, -1, 0, 4, -8, 4, -11, 1]);
        poly(b, [-9, 0, -6, -5, 1, -6, 5, -3, 0, -1, -2, 2]);
        path(h, [-11, 1, -8, -2, -5, -6, 0, -6]);
        path(gold, [-5, -2, 0, -4, -1, -2, -5, 0]);
        box(-3, -3, d, 1, 3);
        for (let j = 0; j < 2; j++) blade(-8 + j * 4, 3, -7 + j * 4, 5 + v * 4, 1, a, c, h, white);
        if (sin(t * 6 + s) > 0.1) path("#ff5377", [-10, 3, -14, 5, -17, 4, -14, 5, -16, 7]);
      });
    });
    let y = -32 - 5 * v + sin(t * 3) * 2;
    halo(0, y, 14, c);
    gem(0, y, 5, 9, d, b, c, h);
    dash(0, y, 10, 10, gold, 6, t * 0.6, 0.68);
    drift(z, 16, c, h);
  } else {
    for (let j = 0; j < 29; j++) {
      let x = j * 2 - 28, y = 22 + sin(j * 0.32 + t) * 3 + sin(j * PI / 28) * 6;
      disc(x, y, 3, 3, d);
      disc(x, y - 1, 2, 2, b);
      line(x - 1, y - 2, x + 1, y, c);
      if (j % 3 === 0) box(x, y - 2, h);
    }
  }
}
