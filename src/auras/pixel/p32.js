export const preset = { id: "p32", kind: "pixel", name: "Maski oni", order: 11, art: true, dark: "#210e1f", alt: "#6e1230", metal: "#e52938", c: "#ff672f", light: "#fff1a6" };
export const scenery = { ground: "authored", motif: "oni", motion: "rise", tint: "#401023", accent: "#ffdd64" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, halo, disc, poly, at, mirror, stroke, dash, gem, gleam, blade, drift, cloud, plume, sin, PI, R, A, gold, white, fr } = kit;
  const { t, d, a, b, c, h, v, m } = z;
  if (pass === "ground") {
    cloud(z);
    dash(0, 22, 32, 8, b, 11, t * 0.5, 0.8);
    return;
  }
  if (!front) {
    mirror((s) => {
      let x = 25 + v * 5 + z.dx * s * 5, y = -7 + 5 * sin(t * 2 + s) - 6 * v - z.dy * 3;
      let cord = [9, -15, 14, -26, 20, -28, 31, -22, x + 6, y - 2, x + 10, y + 11, 21, 21];
      stroke(cord, gold, d, 3);
      gleam(cord, fr(t * 0.36), h);
      for (let j = 0; j < 7; j++) {
        let u = j / 6, X = 10 + (x - 10) * u, Y = -14 - 16 * sin(u * PI) + (y + 14) * u;
        disc(X, Y, 3, 3, d);
        disc(X, Y, 2, 2, j % 2 ? a : b);
        box(X - 1, Y - 1, j === 3 ? h : c, 2);
      }
      for (let j = 0; j < 4; j++) plume(x + j * 4 - 5, y + 6, t, j, 21 + j * 3 + v * 5, a, b, c, h, z.dx * s - 0.8);
      at(x, y, () => {
        halo(0, 0, 20, b);
        for (let i of [-1, 1]) {
          let u = i * 6;
          blade(u, -6, u + i * 4, -18 - v * 4, 3, d, gold, h, white);
          path(gold, [u, -8, u + i * 4, -9, u + i * 3, -12]);
          poly(a, [u, 0, i * 14, -7, i * 11, 3, u, 6]);
          line(u, 1, i * 11, -3, c);
        }
        let jaw = R(1 + v * 2 + sin(t * 3 + s) * 1.5);
        disc(0, 6, 7, 5 + jaw, d);
        path(c, [-6, 7 + jaw, -4, 9 + jaw, 2, 10 + jaw, 6, 6 + jaw], 2);
        for (let j = -4; j <= 4; j += 2) box(j, 7 + jaw - A(j) * 0.42, h, 1, 2);
        path(b, [-4, 7 + jaw, -2, 5 + jaw, 2, 5 + jaw, 4, 7 + jaw]);
        poly(a, [-10, -7, 0, -12, 9, -7, 10, 1, 5, 6, -6, 6, -10, 0]);
        poly(b, [-9, -7, 0, -10, 8, -7, 6, 2, 0, 5, -6, 3]);
        mirror((i) => {
          path(c, [0, -6, 5, -8, 8, -7, 9, -3]);
          path(d, [0, -2, 7, -5, 6, 0, 2, 1], 2);
          line(2, -1, 6, -3, h, 2);
          box(4, -2, d, 1, 2);
          path(c, [3, 3, 7, 1, 9, -2]);
          poly(h, [4, 5, 7, 4, 5, 9 + jaw / 2]);
          box(4, 5, gold);
        });
        gem(0, -7, 2, 3, d, gold, h, white);
        path(d, [-2, 3, 0, 1, 2, 3]);
        box(0, 0, h, 1, 2);
      });
      let lash = [x - 6, y + 6, x - 12, y + 15, x - 8, 20, 30, 18, 37, 8, 35, 3, 31, 5];
      path(a, lash, 3);
      path(b, lash, 2);
      path(c, lash);
      gleam(lash, fr(t * 0.7), h);
      if (z.ground) kit.floor(z, () => {
        for (let j = 0; j < 5; j++) {
          let q = j / 5;
          plume(14 + q * 17, 23 - 5 * q, t, j, 9 + 9 * q + sin(t * 5 + j) * 3, a, b, c, h, -0.7);
        }
      });
    });
    drift(z, 15, c, h);
  } else if (z.ground) kit.floor(z, () => {
    mirror((s) => {
      let q = [3, 27, 15, 28, 24, 24, 20, 20, 15, 23, 19, 25, 30, 22, 37, 15];
      stroke(q, c, a, 3);
      gleam(q, fr(t * 0.55), h);
    });
    gem(0, 27, 4, 4, d, b, c, h);
  });
}
