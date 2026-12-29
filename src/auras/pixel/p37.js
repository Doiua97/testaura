export const preset = { id: "p37", kind: "pixel", name: "Różane scherzo", order: 16, art: true, dark: "#380f34", alt: "#891841", metal: "#d92572", c: "#ff8cb1", light: "#fff3bf" };
export const scenery = { ground: "authored", motif: "note", motion: "chime", tint: "#3a082c", accent: "#ffe09a" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, path, halo, disc, at, mirror, alpha, glint, dash, gem, gleam, curl, blade, drift, cloud, sin, cos, A, T, gold, fr, wave } = kit;
  const { t, d, a, b, c, h, v, m } = z;
  if (pass === "ground") {
    cloud(z);
    dash(0, 22, 32, 8, b, 8, t * 0.2, 0.75);
    return;
  }
  function rose(x, y, r) {
    at(x, y, () => {
      disc(0, 0, r, r, a);
      for (let j = 0; j < 6; j++) {
        let u = j * T / 6 + t * 0.47;
        disc(cos(u) * r * 0.58, sin(u) * r * 0.58, r * 0.49, r * 0.46, j % 2 ? b : c);
      }
      disc(0, 0, r * 0.66, r * 0.66, b);
      curl(0, 0, r * 0.72, t * 0.5, h);
      box(0, 0, a, 2, 2);
    });
  }
  if (!front) {
    mirror((s) => {
      let x = 18 + v * 3 - z.dx * s * 3;
      at(x, 0, () => {
        let rim = [0, 19, 10, 9, 16, -7, 16, -21, 12, -27, 6, -29, 3, -26, 5, -23, 8, -24, 7, -26];
        path(d, rim, 5);
        path(gold, rim, 3);
        path(h, rim);
        gleam(rim, fr(0.55 * t), h);
        path(a, [-6, 18, -6, -16, 3, -14, 14, -21], 4);
        path(gold, [-6, 18, -6, -16, 3, -14, 14, -21], 2);
        for (let i = 0; i < 6; i++) {
          let X = -4 + i * 3, Y = -13 - A(2 - i) * 2, p = wave(t * 6 - i * 1.1);
          let q = [X, Y, X + sin(t * 19 + i) * p, 0, X, 16 - i * 3];
          path(p > 0.81 ? h : c, q);
          if (p > 0.9) glint(X, Y + 6, p > 0.97 ? h : c, 2);
        }
        rose(-5, -16, 5);
        rose(13, -22, 4);
      });
    });
    for (let i = 0; i < 5; i++) {
      let l = [];
      for (let j = -38; j <= 38; j += 2) l.push(j, -24 + i * 2 + sin(t * 2 + j * 0.11) * 4 - j * 0.26);
      alpha(0.4, () => path(c, l));
    }
    for (let i = 0; i < 6; i++) {
      let u = fr(i / 6 + t * 0.19), x = u * 72 - 36, y = -18 - 11 * u + sin(t * 2 + x * 0.11) * 4 - v * 7;
      at(x, y, () => {
        halo(0, 0, 7, b);
        disc(0, 0, 2, 1, h);
        path(h, [1, 0, 1, -7, 4, -4, 4, -3]);
        box(0, -1, c);
      });
    }
    drift(z, 17, c, h);
  } else if (z.ground) kit.floor(z, () => {
    mirror((s) => {
      for (let j = 0; j < 4; j++) blade(11 + j * 5, 25 - j, 14 + j * 6, 20 - j * 2, 3, d, a, b, c);
      rose(21, 22, 4);
      rose(13, 25, 5);
      rose(6, 27, 3);
    });
    gem(0, 27, 4, 5, a, b, gold, h);
  });
}
