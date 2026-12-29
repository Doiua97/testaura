export const preset = { id: "p33", kind: "pixel", name: "Pieśń głębin", order: 12, art: true, dark: "#071939", alt: "#133d8c", metal: "#167cea", c: "#4bdfff", light: "#eafffe" };
export const scenery = { ground: "authored", motif: "whale", motion: "fleet", tint: "#062451", accent: "#539eff" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, halo, arc, disc, poly, at, mirror, alpha, stroke, dash, curl, blade, drift, cloud, sin, white, fr } = kit;
  const { t, d, a, b, c, h, v } = z;
  if (pass === "ground") {
    cloud(z);
    for (let i = 0; i < 3; i++) dash(0, 22, 22 + 7 * i, 5 + i * 2, i ? b : c, 8, -t * 0.54 + i, 0.68);
    return;
  }
  if (!front) {
    let swim = z.face || 1;
    at(0, 0, () => {
      let w = t * 2, X = sin(w) * 5 - z.dx * swim * 6, Y = -26 - 4 * v + sin(w) * 2, fl = 6 * sin(w - 1);
      at(X, Y, () => {
        halo(0, 0, 22, b);
        let tail = -1 + fl;
        poly(b, [-24, tail + 2, -30, tail - 9, -42, tail - 10, -33, tail - 3, -31, tail + 3, -39, tail + 10, -31, tail + 10, -23, tail + 3]);
        path(h, [-42, tail - 10, -30, tail - 9, -24, tail + 1]);
        path(c, [-39, tail + 10, -31, tail + 10, -23, tail + 3]);
        poly(b, [-15, -4, -18, -12, -12, -10, -6, -6]);
        path(h, [-18, -12, -13, -10, -10, -7]);
        poly(a, [-25, tail, -39, tail - 9, -34, tail + 1, -28, tail + 3, -39, tail + 8, -31, tail + 7, -23, tail + 3]);
        path(c, [-24, tail + 2, -32, tail - 4, -38, tail - 8]);
        line(-34, tail + 6, -24, tail + 2, h);
        poly(a, [-26, tail, -10, -6, 0, -9, 16, -10, 26, -6, 31, 0, 30, 4, 20, 10, 6, 12, -7, 9, -18, 3, -26, tail + 3]);
        poly(b, [-25, tail, -7, -7, 4, -10, 20, -9, 27, -5, 30, 0, 14, -3, -9, 1]);
        poly(c, [-9, 5, 10, 6, 21, 5, 30, 2, 27, 6, 14, 11, 2, 11]);
        for (let i = 0; i < 4; i++) path(i % 2 ? a : h, [i * 4, 6, i * 4 + 4, 9, 10 + i * 4, 9 - i]);
        path(h, [-24, tail, -6, -7, 6, -10, 19, -9, 26, -6, 30, -1]);
        path(d, [11, 4, 24, 3, 30, 1]);
        disc(11, 2, 1, 1, d);
        box(11, 1, white);
        path(c, [-16, -3, -5, -5, 7, -8, 17, -8, 26, -4]);
        for (let j = 0; j < 12; j++) box(-9 + 3 * j, -3 + sin(j * 3) * 2, j % 2 ? c : h);
        blade(2, 4, -16, 11 + fl, 4, d, b, c, h);
        for (let s of [-1, 1]) for (let j = 0; j < 9; j++) {
          let q = fr(t * 1.1 + j / 9);
          box(8 + s * q * q * 12, -8 - (6 + 5 * v) * sin(q * 2.65), q < 0.7 ? c : h, 1, 2);
        }
      });
    }, swim);
    if (z.ground) kit.floor(z, () => {
      mirror((s) => {
        let y = 4 + sin(t * 2 + s) * 5, x = 28 + sin(t * 3 + s) * 3 - z.dx * s * 6;
        poly(a, [10, 20, 30, 15, 36, y, 29, y - 8, 20, y - 5, 28, y, 17, 19]);
        for (let j = 0; j < 3; j++) {
          curl(x, y, 9 - j * 2, t * 0.5 + j * 0.7, [h, c, b][j]);
          stroke([14, 21 + j, 27 + j, 15, 35 - j, y, 31, y - 6, 25, y - 7], j ? c : h, b);
        }
      });
    });
    drift(z, 21, c, h);
  } else if (z.ground) kit.floor(z, () => {
    mirror((s) => {
      for (let j = 0; j < 3; j++) stroke([2 + j * 4, 26 + j * 2, 12 + j * 4, 26 + j, 24 + j * 3, 21, 29 + j * 4, 14 + sin(t * 3 + j) * 3], j === 1 ? h : c, a);
    });
    for (let j = 0; j < 10; j++) {
      let q = fr(t * 0.43 + j * 0.127), x = sin(j * 3.2) * 24;
      alpha(1 - q, () => arc(x, 28 - q * 11, 2, 2, 0, 5, h));
    }
  });
}
