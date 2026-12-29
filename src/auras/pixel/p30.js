export const preset = {
  id: "p30",
  kind: "pixel",
  name: "Straż sekund",
  order: 9,
  art: true,
  staticGround: true,
  dark: "#291427",
  alt: "#6b3428",
  metal: "#bd692b",
  c: "#eec072",
  light: "#fffac2"
};
export const scenery = { ground: "authored", motif: "cog", motion: "orbit", tint: "#361c19", accent: "#65f5d9" };
export function draw(z, pass, kit) {
  const front = pass === "front", { rotate, box, line, path, halo, arc, disc, poly, at, mirror, beam, gem, blade, drift, cloud, sin, cos, PI, T, gold, milk, ink, shade, sat } = kit;
  function gear(x, y, r, u, br, ac, hi, sec) {
    at(x, y, () => {
      disc(0, 0, r, r, ink);
      let n = r >= 10 ? 12 : 8;
      for (let j = 0; j < n; j++) {
        let f = j * T / n + u;
        beam(0, 0, r - 2, f, r + 1, shade, 4);
        beam(0, 0, r - 1, f, r + 1, ac, 2);
        if (!(j % 2)) beam(0, 0, 1, f, r, br, 2);
        box(cos(f) * r, sin(f) * r, hi);
      }
      arc(0, 0, r - 1, r - 1, 0, T, br, 2);
      arc(0, 0, r - 2, r - 2, 0, T, ac);
      arc(0, 0, r - 1, r - 1, PI, PI, hi);
      disc(0, 0, 3, 3, shade);
      disc(0, 0, 2, 2, hi);
      box(-1, -1, sec, 2, 2);
    });
  }
  const { t, a, b, c, h, d, v, m, p } = z, te = t - (m ? 0 : 1.75 * Math.sin(PI * Math.min(p, 1.8) / 1.8) ** 2);
  if (pass === "ground") {
    cloud(z);
    return;
  }
  if (!front) {
    at(-z.dx * 3, -5, () => {
      halo(0, 0, 36, b);
      disc(0, 0, 30, 30, d);
      disc(0, 0, 27, 27, "#141623");
      for (let n = 0; n < 4; n++) arc(0, 0, 30 - n, 30 - n, 0, T, [a, c, b, d][n]);
      arc(0, 0, 22, 22, 0, T, b);
      for (let j = 0; j < 60; j++) {
        let f = j * T / 60;
        beam(0, 0, j % 5 ? 25 : 22, f, 26, j % 5 ? a : h);
        if (!(j % 5)) box(cos(f) * 29, sin(f) * 29, h);
      }
      const u = te * 1.55 - PI / 2;
      for (let r of [u, u * 0.21 - 1.7]) {
        beam(0, 0, 0, r, 24, b, 2);
        blade(0, 0, cos(r) * 25, sin(r) * 25, 2, a, b, c, h);
        halo(cos(r) * 24, sin(r) * 24, 5, h);
      }
      for (let j = 0; j < 6; j++) {
        let f = te * 0.3 + j * T / 6;
        gem(cos(f) * 32, sin(f) * 32, 2, 3, d, b, c, h);
      }
    });
    mirror((s) => {
      let x = 34 + sin(t * 2 + s) * 1.5;
      line(x, -6, x, 18, d, 2);
      for (let j = 0; j < 6; j++) box(x, j * 4 - 6, c, 2, 2);
      gem(x, 18, 2, 4, a, b, c, h);
      gear(27 + v * 3, s === 1 ? 7 : -9, 9, te * s * 1.3, b, c, h, "#4de9d6");
      gear(21 + v * 3, s === 1 ? 19 : 3, 6, -te * s * 1.95, b, gold, milk, a);
    });
    drift(z, 14, c, h);
  } else {
    if (z.ground) kit.floor(z, () => {
      mirror((s) => {
        arc(0, 22, 24, 7, 0, PI / 2, c);
        for (let i = 0; i < 5; i++) box(3 + i * 4, 29 - i * i * 0.15, i % 2 ? gold : h, 1, 2);
      });
    });
    at(0, -34, () => {
      halo(0, 0, 10, c);
      rotate((m ? 0 : sat((p - 0.2) * 1.2)) * PI);
      poly("#173846", [-5, -6, 5, -6, -5, 6, 5, 6]);
      path(h, [-5, -6, 5, -6, -5, 6, 5, 6, -5, -6]);
      box(-6, -7, gold, 13, 2);
      box(-6, 6, gold, 13, 2);
      box(-3, -4, "#88fddd", 7);
      box(0, -2, "#88fddd", 1, 6);
      box(-2, 4, "#88fddd", 5);
    });
  }
}
