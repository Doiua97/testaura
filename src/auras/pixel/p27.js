export const preset = {
  id: "p27",
  kind: "pixel",
  name: "Gwiezdny splot",
  order: 6,
  art: true,
  staticGround: true,
  dark: "#170d41",
  alt: "#352297",
  metal: "#8b55fe",
  c: "#efadff",
  light: "#fff2c7"
};
export const scenery = { ground: "authored", motif: "eclipse", motion: "chart", tint: "#231440", accent: "#ffc85e" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, path, halo, arc, disc, at, alpha, dash, gem, blade, drift, cloud, sin, cos, PI, T, gold, milk, white, rng, wave } = kit;
  let { t, m, v, a, b, c, h, d } = z;
  const planet = (u, w, r, k) => [w * cos(u) - z.dx * 4, -3 + 10 * sin(u) + k * w * cos(u) + 2 * z.dy];
  if (pass === "ground") {
    cloud(z);
    return;
  }
  if (!front) {
    halo(0, -6, 44, b);
    disc(0, -6, 25, 25, d + "df");
    for (let j = 0; j < 90; j++) {
      let u = rng(j) * T, r = rng(j + 300) * 25, x = cos(u) * r, y = sin(u) * r - 6;
      alpha(0.4 + 0.56 * wave(j * 7 + t * 4), () => box(x, y, j % 4 ? c : h));
    }
    arc(0, -6, 25, 25, 0, T, "#a262d6");
    dash(0, -6, 27, 27, milk, 12, t * 0.2, 0.2);
    for (let j = 0; j < 8; j++) {
      let u = j * T / 8 + t * 0.16;
      const x = 26 * cos(u), y = -6 + 26 * sin(u);
      blade(x * 0.89, (y + 6) * 0.89 - 6, x * 1.27, (y + 6) * 1.27 - 6, 3, d, b, c, h);
    }
    if (z.ground) kit.floor(z, () => {
      dash(0, 23, 29, 8, b, 8, t * 0.45);
      dash(0, 23, 21, 6, c, 4, -t * 0.77);
    });
    drift(z, 17, c, h);
  }
  for (let j = 0; j < 2; j++) {
    let k = j === 0 ? 0.52 : -0.52, u = t * (j ? 1.18 : -1.45) + 1.03 + PI * j, w = 34 + v * 5;
    let trajectory = [];
    for (let i = 0; i < 80; i++) {
      let f = i * PI / 79 + (front ? 0 : PI), [x, y] = planet(f, w, 0, k);
      trajectory.push(x, y);
    }
    alpha(front ? 0.54 : 1, () => {
      path(j ? b : a, trajectory, 2);
      path(j ? milk : c, trajectory);
    });
    if (sin(u) > 0 === front) {
      let [x, y] = planet(u, w, 0, k);
      for (let n = 0; n < 12; n++) {
        const [x0, y0] = planet(u + (j ? -1 : 1) * n * 0.04, w, 0, k);
        alpha(1 - n / 12, () => box(x0, y0, h, 2, 1));
      }
      at(x, y, () => {
        halo(0, 0, 9, j ? gold : c);
        disc(0, 0, 5, 5, d);
        disc(0, 0, 4, 4, j ? "#d4754f" : b);
        disc(-1, -1, 3, 3, j ? gold : c);
        path(white, [-3, -1, -2, -3, 0, -3]);
        arc(0, 0, 7, 2, 0, PI, h, 1, -0.38);
      });
    }
  }
  if (!front) at(-z.dx * 3, -34 + sin(2 * t), () => {
    for (let j = 0; j < 8; j++) {
      let u = j * PI / 4 + sin(t) * 0.23;
      blade(0, 0, cos(u) * (j % 2 ? 7 : 11), sin(u) * (j % 2 ? 7 : 11), 2, a, b, c, h);
    }
    halo(0, 0, 9, c);
    gem(0, 0, 3, 5, a, b, gold, h);
    box(0, 0, white);
  });
}
