export const preset = {
  id: "p24",
  kind: "pixel",
  name: "Przysięga ostrzy",
  order: 3,
  art: true,
  dark: "#180e24",
  alt: "#530e28",
  metal: "#ce1237",
  c: "#ff4962",
  light: "#ffd89e"
};
export const scenery = { ground: "authored", motif: "sword", motion: "shower", tint: "#41091c", accent: "#ff9328" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, star, halo, arc, disc, poly, at, mirror, alpha, stroke, glint, dash, gem, gleam, blade, drift, cloud, sin, cos, PI, R, A, T, gold, milk, white, shade, sat, fr, rng } = kit;
  const { d, a, b, c, h, t, p, m, v } = z;
  const iron = "#524059", steel = "#bdc9db", ruby = "#fb172f", amber = "#ff8d38";
  if (pass === "ground") {
    cloud(z, 35);
    drift(z, 29, c, h, 25, 53);
    disc(0, 22, 32, 10, d + "bd");
    for (let i = 0; i < 13; i++) {
      let u = i * T / 13, pts = [0, 21];
      for (let j = 1; j <= 4; j++) {
        let q = u + 0.36 * (rng(i + j) - 0.5);
        pts.push(j * 9 * cos(q), 21 + j * 3 * sin(q));
      }
      stroke(pts, i % 2 ? ruby : b, a, 2);
      if (i % 3 === 0) gleam(pts, fr(t * 0.74 + i * 0.61), amber);
    }
    for (let i = 0; i < 3; i++) dash(0, 22, 31 + i * 3, 10 + i, i === 1 ? ruby : a, 9, t * 0.3 + i, 0.58);
    return;
  }
  if (!front) {
    if (!z.ground) drift(z, 29, c, h, 25, 53);
    at(-z.dx * 3, -32 + sin(t * 3) * 1.5 - 2 * v, () => {
      halo(0, 0, 20, b, 0.86);
      mirror(() => {
        const cap = [0, 4, 8, 3, 14, -4, 9, -2, 7, -6, 5, -1, 0, 1];
        poly(shade, cap);
        path(gold, cap);
        path(milk, [1, 4, 7, 3, 12, -2]);
        line(12, -5, 15, -9, amber);
        box(14, -9, h, 2, 2);
        blade(0, -1, 6, -11, 2, d, a, c, h);
      });
      gem(0, 0, 5, 8, shade, gold, milk, h);
      gem(0, 0, 4, 6, a, ruby, c, h);
      star(0, -1, h, 1);
    });
  }
  for (let s of [-1, 1]) for (let row = 0; row < 2; row++) {
    let shape = function(v2) {
      let r = [];
      for (let i = 0; i < v2.length; i += 2) r.push(X(v2[i], v2[i + 1]), Y(v2[i], v2[i + 1]));
      return r;
    }, edge = function(col, pts, w = 1) {
      path(col, shape(pts), w);
    }, faceOf = function(col, pts) {
      poly(col, shape(pts));
    };
    if (front !== (row === 1)) continue;
    const j = (s > 0 ? 1 : 0) + row * 2, ph = t * 3 + j * 1.7;
    const pulse = p - 0.27 - j * 0.105, down = m ? 0 : sat(pulse * 8) * (1 - sat((pulse - 0.57) * 2.65));
    const resting = row ? 28 : 18;
    let x = s * (row ? 20 : 33) + 1.5 * sin(ph * 0.62) + 4 * z.dx, y = resting - (row ? 8 : 13) * (1 - down) + 2 * cos(ph) * (1 - down) - 3 * z.dy;
    const lean = (s * (row ? -0.04 : -0.12) - z.dx * 0.26) * (1 - down), len = row ? 24 : 34;
    const X = (u, q2) => R(x + u + q2 * lean), Y = (u, q2) => R(y - q2 + u * lean);
    halo(x, y - 1, 12 + down * 4, ruby, 0.55);
    if (z.ground && pulse > 0.105 && pulse < 0.68 && !m) kit.floor(z, () => {
      let u = sat((pulse - 0.105) * 1.8);
      alpha(1 - u, () => {
        arc(x, resting, 4 + 10 * u, 2 + 2 * u, 0, T, h);
        for (let i = 0; i < 9; i++) {
          let k = rng(i * 4 + j) * 2 - 1;
          line(x + k * 12 * u, resting - (17 - 7 * A(k)) * sin(PI * u), x + k * 9 * u, resting - (13 - 6 * A(k)) * sin(PI * u), i % 2 ? gold : h);
        }
      });
    });
    const bevel = [0, 0, -4, 8, -3, len - 6, -5, len - 2, 0, len + 2, 5, len - 2, 3, len - 6, 4, 8, 0, 0];
    faceOf(d, bevel);
    edge(a, bevel, 2);
    edge(b, bevel);
    faceOf(iron, [0, 1, -3, 8, -2, len - 3, 0, len - 4]);
    faceOf("#8f0b2d", [0, 1, 3, 8, 2, len - 3, 0, len - 5]);
    edge(steel, [0, 1, -3, 8, -2, len - 5, -4, len - 2]);
    edge(c, [0, 1, 3, 8, 2, len - 5, 4, len - 2]);
    edge("#ff331c", [0, 3, 0, len - 1]);
    edge(h, [0, 2, 0, 8]);
    for (let i = 0; i < 2; i++) edge(amber, [-1, len - 8 - i * 4, 0, len - 10 - i * 4, 1, len - 8 - i * 4]);
    let q = fr(ph * 0.34) * (len - 6) + 1;
    halo(X(0, q), Y(0, q), 5, c);
    box(X(0, q), Y(0, q), white, 1, 2);
    edge(d, [-1, len, -1, len + 9], 3);
    edge(gold, [0, len, 0, len + 8]);
    for (let k = 2; k < 8; k += 2) edge(shade, [-1, len + k, 1, len + k + 1]);
    gem(X(0, len + 9), Y(0, len + 9), 2, 3, shade, amber, gold, h);
    for (let k of [-1, 1]) {
      const guard = [0, len + 1, 4 * k, len + 2, 8 * k, len + 5, 7 * k, len, 4 * k, len - 1, 2 * k, len - 4, 0, len + 1];
      faceOf(shade, guard);
      edge(gold, guard);
      edge(milk, [0, len + 1, 4 * k, len + 2, 8 * k, len + 5]);
    }
    gem(X(0, len), Y(0, len), 4, 5, d, gold, amber, h);
    gem(X(0, len), Y(0, len), 3, 4, a, ruby, c, h);
    if (down > 0.8) glint(x, y, h, 2);
  }
}
