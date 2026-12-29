export const preset = { id: "p35", kind: "pixel", name: "Koci zmierzch", order: 14, art: true, dark: "#190d39", alt: "#4b1f82", metal: "#9246ec", c: "#e399ff", light: "#fff2ae" };
export const scenery = { ground: "authored", motif: "catlamp", motion: "lantern", tint: "#24103e", accent: "#ffae65" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, halo, disc, poly, at, mirror, alpha, stroke, dash, gem, gleam, drift, cloud, plume, sin, cos, PI, T, gold, white, fr } = kit;
  const { t, d, a, b, c, h, v, m } = z;
  if (pass === "ground") {
    cloud(z);
    dash(0, 22, 32, 8, c, 7, t * 0.34, 0.6);
    return;
  }
  if (!front) {
    let rope = [];
    for (let i = 0; i < 17; i++) rope.push(i * 4 - 32, -33 + sin(i * PI / 16) * 8 + cos(i * 0.54 + t) * 2);
    stroke(rope, c, a);
    gleam(rope, fr(t * 0.19), h);
    for (let j = 0; j < 5; j++) {
      let q = t * 1.2 + j * T / 5, x = cos(q) * 32 - z.dx * 5, y = -22 + sin(q) * 15 - v * 3;
      halo(x, y, 11, "#ffb35c");
      at(x, y, () => {
        box(-1, -9, c, 1, 6);
        disc(0, 0, 4, 5, a);
        disc(0, 0, 3, 4, "#ff8b67");
        box(-1, -4, h, 3, 9);
        for (let i of [-5, 5]) box(-3, i, d, 7, 2);
        box(-3, -2, b, 7);
        box(-3, 2, b, 7);
        box(0, 6, gold, 1, 3);
        box(0, 9, c, 2, 2);
      });
    }
    mirror((s) => {
      let x = 22 + 4 * v - 3 * z.dx * s, y = 6 + sin(t * 2.7 + s) * 3 - v * 5;
      at(x, y, () => {
        let tail = [2, 10, 12, 9, 17, 5, 17, -2, 12, -7, 11, -11, 15, -16, 17 + 2 * sin(t * 4 + s) - z.dx * s * 2, -15 + sin(t * 3) * 4];
        path(d, tail, 5);
        path(b, tail, 3);
        path(c, tail);
        gleam(tail, fr(t * 0.36), h);
        disc(1, 6, 6, 7, d);
        path(c, [6, 2, 7, 7, 5, 10]);
        box(-4, 9, c, 2, 3);
        box(1, 9, c, 2, 3);
        let ears = [-8, -4, -8, -14, -2, -9, 3, -9, 8, -14, 8, -3, 6, 1, 0, 3, -6, 1, -8, -4];
        poly(d, ears);
        path(c, ears);
        mirror(() => {
          poly(b, [4, -8, 7, -12, 6, -6]);
          path(h, [7, -3, 11, -4]);
          line(7, -1, 11, 0, c);
          if (v > 0.92) path(h, [1, -3, 3, -4, 5, -3]);
          else {
            box(2, -5, h, 3, 3);
            box(3, -5, d, 1, 2);
          }
        });
        gem(0, -7, 1, 2, b, c, h, white);
        box(-1, -1, c, 2);
        box(-5, 3, "#ec456f", 10, 2);
        disc(-1, 5, 2, 2, gold);
        box(-1, 4, h);
        plume(0, -12, t, s, 7 + 5 * v, a, b, c, h, z.dx * s);
      });
    });
    drift(z, 12, c, h);
  } else if (z.ground) kit.floor(z, () => {
    for (let j = 0; j < 7; j++) {
      let u = fr(j / 7 + t * 0.18), x = -29 + u * 58, y = 24 + sin(u * PI) * 5 + 2 * (j % 2);
      alpha(sin(u * PI), () => {
        disc(x, y, 2, 1, c);
        for (let n = -1; n <= 1; n++) box(x + n * 2, y - 2 - (n === 0), h);
      });
    }
  });
}
