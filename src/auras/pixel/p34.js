export const preset = { id: "p34", kind: "pixel", name: "Dłonie zenitu", order: 13, art: true, dark: "#321427", alt: "#79341d", metal: "#d97417", c: "#ffd15c", light: "#fffbcd" };
export const scenery = { ground: "authored", motif: "palm", motion: "solar", tint: "#371525", accent: "#ffb328" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, halo, poly, at, stroke, glint, beam, dash, gem, blade, drift, cloud, sin, cos, A, T, gold, wave } = kit;
  const { t, d, a, b, c, h, v, m } = z;
  if (pass === "ground") {
    cloud(z);
    dash(0, 22, 33, 10, c, 13, t * 0.18, 0.71);
    return;
  }
  if (!front) {
    halo(0, -11, 39, c, 0.7);
    for (let i = 0; i < 32; i++) {
      let f = i * T / 32 + t * 0.18, r = 31 + 4 * v;
      beam(0, -8, r, f, r + 2 + (i % 2 ? 2 : 6), c);
    }
    for (let i = 0; i < 3; i++) dash(0, -8, 28 - i * 3, i === 2 ? 23 : 28 - i * 3, [h, b, c][i], 12, i % 2 ? t * 0.3 : -t * 0.28, 0.83);
    for (let j = -4; j <= 4; j++) {
      let f = j * 0.478 + sin(t * 1.6 + j) * 0.04 - z.dx * 0.09, r = 25 + v * 6 + sin(t * 3 + j) * 2, x = sin(f) * r, y = -7 - cos(f) * r + z.dy * 3;
      blade(x * 0.48, y * 0.34, x, y, 4, d, a, c, h);
      at(x, y, () => {
        let hand = [-4, 2, -6, -2, -6, -6, -4, -6, -3, -3, -3, -10, -1, -11, 0, -13, 2, -12, 4, -10, 5, -4, 4, 0, 2, 4, -2, 4];
        poly(a, hand);
        path(d, hand, 2);
        poly(b, [-4, -3, -1, -2, 0, -10, 3, -8, 4, -2, 2, 3, -2, 3]);
        path(c, [-3, 1, -6, -4, -5, -5, -2, -2]);
        for (let i = 0; i < 4; i++) {
          let x2 = i * 2 - 3, l = [9, 12, 11, 8][i];
          line(x2, -4, x2, -l, b, 2);
          line(x2, -4, x2, -l, h);
        }
        box(-4, 3, c, 9, 2);
        box(-3, 4, h, 7);
        box(-4, 6, b, 9);
        gem(0, -1, 2, 3, d, a, c, h);
        if (wave(t * 4 - j * 0.88) + v > 0.99) glint(0, -2, h, 3);
      }, j < 0 ? -1 : 1);
    }
    drift(z, 12, gold, h);
  } else if (z.ground) kit.floor(z, () => {
    for (let j = -3; j <= 3; j++) {
      let x = j * 6;
      blade(x * 0.72, 29 - A(j), x * 1.45, 22 - A(j) * 2 - v * 4, 4, a, b, c, h);
    }
    stroke([-19, 25, -10, 29, 0, 30, 10, 29, 19, 25], c, a);
    gem(0, 29, 3, 4, d, b, c, h);
  });
}
