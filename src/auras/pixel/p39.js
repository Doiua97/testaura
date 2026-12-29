export const preset = { id: "p39", kind: "pixel", name: "Pięści kuźni", order: 18, art: true, dark: "#22172b", alt: "#553032", metal: "#c45923", c: "#ffa343", light: "#83fffb" };
export const scenery = { ground: "authored", motif: "cog", motion: "spark", tint: "#3a1518", accent: "#68efff" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, halo, arc, disc, poly, at, mirror, alpha, beam, dash, gem, drift, cloud, sin, cos, PI, A, T, gold, white, sat, fr, wave } = kit;
  const { t, d, a, b, c, h, v, m, p } = z;
  if (pass === "ground") {
    cloud(z);
    dash(0, 22, 36, 9, c, 16, t * 0.3, 0.7);
    for (let i = 0; i < 12; i++) {
      let u = i * T / 12 - t * 0.27;
      at(30 * cos(u), 22 + 9 * sin(u), () => {
        poly(a, [-5, 0, 0, -2, 5, 0, 0, 2]);
        box(-2, 0, i % 3 ? b : h, 4);
      });
    }
    return;
  }
  if (!front) {
    for (let j = 0; j < 3; j++) {
      let f = t * (j === 1 ? 0.7 : -1), x = (j - 1) * 15, y = j === 1 ? -29 : -23, r = j === 1 ? 10 : 7;
      at(x, y, () => {
        halo(0, 0, r + 6, b);
        for (let i = 0; i < 10; i++) beam(0, 0, r - 2, i * T / 10 + f, r + 1, c, 2);
        disc(0, 0, r - 1, r - 1, a);
        arc(0, 0, r - 2, r - 2, 0, T, c);
        dash(0, 0, r - 4, r - 4, h, 4, -f, 0.37);
        gem(0, 0, 3, 4, d, "#138b92", h, white);
      });
    }
    mirror((s) => {
      let age = p - (s === 1 ? 0.83 : 0.35), smash = m ? 0 : age < 0 ? -sat(1 + age * 4) : age < 0.13 ? age / 0.065 - 1 : Math.max(0, 1 - (age - 0.13) * 2.5);
      let X = 28 + z.dx * s * 6 + sin(t * 3 + s) * 2, Y = m ? -1 + s * 6 * sin(t * 7) : smash * 11 + sin(t * 3 + s);
      for (let i = 0; i < 6; i++) {
        let u = i / 5, x = 9 + u * (X - 9), y = -15 + u * (Y + 4) - 11 * sin(PI * u);
        at(x, y, () => {
          disc(0, 0, 4, i % 2 ? 2 : 4, d);
          arc(0, 0, 3, i % 2 ? 1 : 3, 0, T, c);
          box(1, -2, h, 2);
        });
      }
      at(X, Y, () => {
        halo(0, 0, 18, b);
        for (let j = 0; j < 8; j++) {
          let q = fr(t * 0.57 + j / 8);
          alpha(1 - q, () => {
            let x = sin(j * 3 + t * 4) * 6 + q * 6;
            box(x, -15 - 14 * q, c, 2, 2);
            box(x, -18 - 14 * q, h);
          });
        }
        for (let j = 0; j < 3; j++) {
          box(j * 6 - 7, -14, d, 5, 9);
          box(j * 6 - 6, -15, c, 3, 8);
          box(j * 6 - 6, -12, a, 3, 3);
        }
        poly(d, [-11, -10, 10, -10, 13, -4, 10, 8, -9, 10, -13, -2]);
        poly(b, [-10, -9, 9, -9, 11, -3, 7, 5, -8, 6, -11, -4]);
        path(c, [-10, -5, -9, -8, 8, -8, 11, -3, 8, 1], 2);
        for (let i = 0; i < 4; i++) {
          let x = -9 + 5 * i, y = 2 + A(i - 1) * -1;
          box(x, y, d, 5, 10);
          box(x + 1, y + 1, b, 4, 7);
          box(x + 1, y + 1, c, 3, 4);
          box(x + 1, y + 1, h, 2);
          box(x + 1, y + 7, a, 3);
          box(x + 1, y + 9, c, 3);
        }
        path(d, [-11, 4, -12, 0, -6, 0, -4, 4], 3);
        box(-11, 0, c, 6, 3);
        box(-10, 1, h, 3);
        disc(1, -3, 5, 5, d);
        arc(1, -3, 5, 5, 0, T, gold);
        gem(1, -3, 3, 4, a, "#1799ba", h, white);
        halo(1, -3, 7, h);
      });
      if (z.ground && age > 0.1 && age < 0.6 && !m) kit.floor(z, () => {
        let q = (age - 0.1) * 2;
        alpha(1 - q, () => {
          arc(X, 20, 6 + 15 * q, 3 + 6 * q, 0, T, h);
          for (let j = 0; j < 12; j++) {
            let l = j * 1.6;
            line(X + cos(l) * q * 10, 19 - A(sin(l)) * q * 15, X + cos(l) * q * 20, 20 - A(sin(l)) * q * 24 - q * 8, j % 2 ? c : h);
          }
        });
      });
    });
    drift(z, 13, c, h, 25, 44);
  } else if (z.ground) kit.floor(z, () => {
    for (let j = -4; j <= 4; j++) {
      let x = j * 5;
      box(x, 29 - A(j), a, 4, 2);
      box(x, 28 - A(j), wave(t * 5 + j) > 0.6 ? h : c, 3);
    }
  });
}
