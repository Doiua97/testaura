export const preset = { id: "p40", kind: "pixel", name: "Tysiąc żurawi", order: 19, art: true, dark: "#361636", alt: "#8e2341", metal: "#e63a49", c: "#ffcaa5", light: "#fffff4" };
export const scenery = { ground: "authored", motif: "crane", motion: "fly", tint: "#40162b", accent: "#ff4149" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, halo, arc, disc, poly, at, alpha, blade, drift, cloud, sin, cos, T, gold } = kit;
  const { t, d, a, b, c, h, v, m } = z;
  if (pass === "ground") {
    cloud(z);
    for (let i = 0; i < 5; i++) arc(0, 22, 25 + i * 2, 5 + i * 1.2, i * 1.3 + t * 0.9, 2.5, i % 2 ? a : d, 2);
    return;
  }
  if (!front) {
    let y = -30 - v * 3 + sin(t * 1.6) * 2;
    halo(0, y, 18, b);
    disc(0, y, 11, 11, b);
    arc(0, y, 11, 11, 3.4, 2.1, h);
    for (let j = 0; j < 4; j++) box(-13 + sin(t * 1.3 + j) * 8, y + 3 * j - 4, j % 2 ? h : d, 16 + j * 4);
    drift(z, 20, c, h);
  }
  for (let j = 0; j < 4; j++) {
    const u = t * 1.43 + j * T / 4, x = sin(u) * 32 - z.dx * 5, y = (j === 0 ? -19 : -3) + cos(u) * (j === 0 ? 6 : 19) - z.dy * 4 - v * 4;
    if (cos(u) > 0.1 !== front) continue;
    const dir = cos(u) > 0 ? 1 : -1;
    for (let i = 1; i < 6; i++) alpha(0.9 - i * 0.13, () => {
      let l = u - i * 0.11;
      box(sin(l) * 32 - z.dx * 5, y + 7 * sin(l - u), i % 2 ? c : b, 2, 2);
    });
    at(x, y, () => {
      let wing = sin(t * 6 - j * 2) * 9;
      halo(0, 0, 10, c, 0.45);
      poly(b, [-9, 2, -14, -6, -2, 0, 4, -4, 2, 1, -1, 5]);
      poly(h, [-11, -2, -4, -1, 1, 1, -2, 4]);
      poly(c, [-4, 0, 3, -7 - wing, 6, -3, -1, 3]);
      poly(h, [-6, 0, -12, -12 - wing, 1, -2, -1, 4]);
      path(b, [-12, -12 - wing, -7, -3, -1, 4]);
      poly(h, [-1, 3, 7, -10, 8, -6, 3, 3]);
      path(c, [0, 3, 7, -9, 8, -6, 12, -6]);
      box(7, -10, b, 2, 2);
      line(9, -7, 12, -6, gold);
      line(-3, 4, 3, 3, d);
      box(7, -8, d);
    }, dir);
  }
  if (front && z.ground) kit.floor(z, () => {
    for (let j = 0; j < 7; j++) {
      let x = sin(j * 3 + t) * 28, y = 23 + 4 * cos(j + t * 2);
      blade(x, y, x + sin(t * 4 + j) * 6, y + 4, 2, a, b, c, h);
    }
    arc(0, 22, 32, 8, 0.35, 2.1, c);
  });
}
