export const preset = {
  id: "p31",
  kind: "pixel",
  name: "Oko pustki",
  order: 10,
  art: true,
  dark: "#100923",
  alt: "#3d0c56",
  metal: "#822ae8",
  c: "#ef41ff",
  light: "#ffdb95"
};
export const scenery = { ground: "authored", motif: "iris", motion: "rise", tint: "#21082e", accent: "#ffa887" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, halo, arc, disc, at, mirror, glint, blade, drift, cloud, sin, PI, R, A, ink, white, sat, wave } = kit;
  function eye(x, y, r, u, t2, b2, c2, h2) {
    let blink = 0.11 + 0.89 * sat(A(sin(t2 * 1.48 + u)) * 5);
    at(x, y, () => {
      halo(0, 0, r + 6, b2);
      for (let i = -r; i <= r; i++) {
        let f = 1 - (i / r) ** 2, k = R(f * r * 0.53 * blink);
        box(i, -k - 2, ink, 1, k * 2 + 5);
        box(i, -k - 1, c2, 1, k * 2 + 3);
        box(i, -k, "#ffb088", 1, k * 2 + 1);
        let l = A(i - R(1.6 * sin(t2 * 2 + u)));
        if (l < r * 0.42) box(i, -k, l < r * 0.12 ? ink : "#e13870", 1, k * 2 + 1);
        if (r > 5) {
          if (k >= 3) {
            box(i, k - 2, "#ff746f", 1, 2);
            box(i, -k, "#fc5e77");
            if (l > 5 && l % 3 === 0) box(i, k - 3, h2);
          }
          if (l < 6 && l >= 2 && k > 2) {
            box(i, -k + 1, "#a31667", 1, 2);
            box(i, k - 2, "#ffce65", 1, 2);
          }
          if (k > 4 && i === -3) box(i, -3, white, 2, 2);
        }
        if (k > 2 && l === 2) box(i, -2, h2);
      }
    });
  }
  let { t, v, d, a, b, c, h, dx, dy, m } = z;
  if (pass === "ground") {
    cloud(z);
    halo(0, -14, 38, b, 0.6);
    for (let n = 0; n < 7; n++) arc(0, 22, 29 + n, 5 + n, n * 0.79 - t * 1.41, 2.1, [d, a, b][n % 3], 2);
    return;
  }
  if (!front) {
    if (!z.ground) halo(0, -14, 38, b, 0.6);
    disc(0, -12, 22, 22, d);
    for (let n = 0; n < 11; n++) {
      let u = n * 0.58 + t * 0.31;
      arc(0, -11, n + 13, n + 13, u, 1, n % 2 === 0 ? b : a);
    }
    drift(z, 18, c, h);
  }
  mirror((s) => {
    for (let k = 0; k < 4; k++) {
      if (k === 0 !== front) continue;
      let nodes = [], ph = t * 2.35 + s * 0.53 + k * 1.3;
      for (let j = 0; j < 39; j++) {
        let u = j / 38, base = 12 + u * (8 + 5 * k) + 4 * sin(PI * u);
        let x2 = base + u * (6 * sin(ph + 8 * u) + v * 4) - dx * s * 7 * u, y2 = 20 - u * (7 + k * 13) + 4 * sin(ph + 3 * u) * u;
        if (k === 0) {
          x2 = 4 + u * 26 + sin(ph + 6 * u) * 4;
          y2 = 25 - 6 * u + sin(ph + 6 * u) * 3;
        }
        nodes.push([x2, y2]);
      }
      for (let n = 0; n < nodes.length; n++) {
        const [x2, y2] = nodes[n], r = 4 - 2.8 * n / 38;
        disc(x2, y2, r + 1, r + 1, d);
        disc(x2 - 1, y2, r, r, a);
        disc(x2, y2, r * 0.54, r * 0.52, d);
      }
      for (let j = 0; j < nodes.length; j++) {
        let [x2, y2] = nodes[j];
        box(x2 - 2, y2, j % 5 ? b : c);
        if (j % 6 === 0) box(x2, y2, h);
      }
      let [x, y] = nodes.at(-1);
      if (k === 2 || k === 0) eye(x, y, 4, s + k, t, b, c, h);
      else glint(x, y, c, 2);
    }
  });
  if (!front) {
    let y = -32 + sin(2 * t) * 2;
    for (let j = 0; j < 9; j++) {
      let x = (j - 4) * 3;
      blade(x, y, x * 1.52, y - 8 - 6 * wave(j * 1.5 + 2 * t), 2, d, a, b, c);
    }
    eye(z.face * 3, y, 13, 0.4, t, b, c, h);
  }
}
