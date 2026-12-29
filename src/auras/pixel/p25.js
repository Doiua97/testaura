export const preset = {
  id: "p25",
  kind: "pixel",
  name: "Pętla pioruna",
  order: 4,
  art: true,
  staticGround: true,
  dark: "#151234",
  alt: "#35219d",
  metal: "#5056ff",
  c: "#4ad5ff",
  light: "#f6ffff"
};
export const scenery = { ground: "authored", motif: "bolt", motion: "strike", tint: "#171742", accent: "#6994ff" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, halo, arc, disc, at, mirror, glint, bolt, drift, cloud, sin, cos, PI, R, F, T, gold, white } = kit;
  let { d, a, b, c, h, t, v, m } = z;
  if (pass === "ground") {
    cloud(z);
    return;
  }
  if (!front) {
    let n = F(t * 8), nodes = [];
    for (let i = 0; i < 5; i++) {
      let u = -PI - 0.26 + i * (PI + 0.52) / 4 + 0.1 * sin(t * 2);
      nodes.push([R((27 + 3 * v) * cos(u) - 3 * z.dx), R(-3 + 30 * sin(u))]);
    }
    arc(-z.dx * 3, -3, 27 + 3 * v, 30, PI - 0.39, PI + 0.78, a, 4);
    arc(-z.dx * 3, -3, 27 + 3 * v, 30, PI - 0.39, PI + 0.78, c);
    for (let i = 0; i < 4; i++) bolt(...nodes[i], ...nodes[i + 1], n + i * 23, b, c, h);
    mirror((s) => {
      let x = 28 + sin(t * 6) * 4;
      bolt(27, 3, x, 23, n + 7 * s, a, c, h);
      if (z.ground) kit.floor(z, () => { for (let j = 0; j < 3; j++) bolt(x, 23, 4 + j * 16, 22 + (j % 2 ? 9 : -5), n + j * s * 3, b, c, h); });
      if (z.ground) kit.floor(z, () => { halo(x, 22, 13, c); });
    });
    nodes.forEach(([x, y], j) => at(x, y, () => {
      const active = F(t * 3) % 5 === j || v > 0.84;
      halo(0, 0, 13, active ? c : b, 0.8);
      disc(0, 0, 8, 8, d);
      disc(0, 0, 7, 7, active ? h : gold);
      disc(0, 0, 6, 6, a);
      disc(0, 0, 5, 5, active ? b : d);
      for (let q = 0; q < 3; q++) {
        let u = q * T / 3 + t * (active ? 4 : 1.75);
        arc(0, 0, 3.8, 3.8, u, 1.15, c);
        disc(3 * cos(u), 3 * sin(u), 1, 1, h);
      }
      box(0, 0, white);
    }));
    drift(z, 12, b, h);
  } else {
    if (z.ground) kit.floor(z, () => {
      for (let i = 0; i < 3; i++) {
        let phase = t * 3 + i * 2.094;
        arc(0, 22, 28 - i * 3, 7, phase, 1.5, [c, h, b][i]);
        glint(cos(phase) * (28 - i * 3), 22 + 7 * sin(phase), c, 1);
      }
    });
  }
}
