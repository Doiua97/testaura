export const preset = { id: "p38", kind: "pixel", name: "Zew watahy", order: 17, art: true, staticGround: true, dark: "#101d44", alt: "#25458b", metal: "#538dfe", c: "#a5f5ff", light: "#ffffe5" };
export const scenery = { ground: "authored", motif: "wolf", motion: "aurora", tint: "#111d52", accent: "#47fdef" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, halo, arc, disc, poly, at, mirror, alpha, dash, gem, blade, drift, cloud, sin, cos, white, fr, wave } = kit;
  const { t, d, a, b, c, h, v, m } = z;
  if (pass === "ground") {
    cloud(z);
    return;
  }
  if (!front) {
    let y = -28 + sin(t * 1.8) * 2 - v * 6;
    halo(0, y, 18, c);
    disc(0, y, 10, 10, h);
    disc(3, y - 3, 9, 9, d);
    dash(0, y, 13, 13, c, 14, t * 0.2, 0.66);
    for (let j = -18; j <= 18; j++) {
      let x = j * 2, k = wave(j * 0.6 + t * 3), y2 = -11 - 10 * k - 8 * v + sin(j * 0.32 + t) * 4;
      alpha(0.16 + 0.27 * k, () => {
        box(x, y2, "#4cfcd2", 1, 21);
        box(x, y2 + 5, b, 2, 23);
      });
    }
    mirror((s) => {
      let X = 21 + z.dx * s * 5 + 3 * sin(t * 2 + s), Y = 4 - v * 13 + 2 * cos(t * 4 + s) - z.dy * 4;
      at(X, Y, () => {
        for (let j = 0; j < 7; j++) {
          let x = 4 - j * 2;
          blade(x, -6, x - 6 + 3 * sin(t * 3 + j), 15 + v * 8 + sin(j * 3 + t) * 5, 4, d, a, b, c);
        }
        poly(a, [-9, -12, -4, -7, 0, -12, 6, -9, 10, -4, 19, -6 - v * 6, 18, 0 - v * 6, 10, 6, 6, 9, 0, 11, -7, 2]);
        poly(b, [-9, -16, -2, -10, 1, -16, 5, -9, 11, -5, 2, -2, -6, 5]);
        path(h, [-7, 1, -9, -16, -2, -9, 1, -16, 6, -9, 10, -6, 18, -7 - v * 6]);
        poly(c, [2, 4, 8, -1, 18, -6 - v * 6, 15, 0 - v * 4, 7, 5, 4, 9, -2, 14]);
        path(d, [5, 4, 9, 1, 18, -3 - v * 6, 14, 2 - v * 5, 8, 4], 2);
        gem(16, -5 - v * 6, 2, 2, d, a, d, c);
        box(17, -6 - v * 6, d, 3, 2);
        path(d, [1, -7, 7, -3, 10, -4], 2);
        line(3, -5, 8, -3, "#ffb431", 2);
        box(6, -4, white, 2, 2);
        for (let j = 0; j < 3; j++) path(c, [-3, -5 + j * 3, -9, -8 + j * 4, -12, -6 + j * 4]);
        if (v > 0.2) for (let i = 0; i < 3; i++) {
          let q = fr(t * 1.2 + i * 0.33);
          alpha(v * (1 - q), () => arc(18, -12, 5 + q * 10, 4 + q * 10, -2, 2, h));
        }
      });
    });
    drift(z, 24, c, h, 24, 64);
  } else if (z.ground) kit.floor(z, () => {
    mirror((s) => {
      for (let i = 0; i < 4; i++) {
        let x = i * 7 + 7;
        blade(x, 27 - i * 2, x + 7, 20 - i * 4 + sin(t * 2 + i) * 3, 3, d, a, b, c);
      }
    });
    for (let i = 0; i < 2; i++) dash(0, 23, 25 + i * 6, 6 + 3 * i, i ? b : h, 8, -t * 0.47, 0.65);
  });
}
