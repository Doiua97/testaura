export const preset = {
  id: "p23",
  kind: "pixel",
  name: "Serce lodowca",
  order: 2,
  art: true,
  dark: "#142049",
  alt: "#2445a2",
  metal: "#219cf8",
  c: "#74ecff",
  light: "#f2ffff"
};
export const scenery = { ground: "authored", motif: "snow", motion: "drift", tint: "#122a59", accent: "#7bdfff" };
export function draw(z, pass, kit) {
  const front = pass === "front", { line, path, star, halo, mirror, stroke, gem, gleam, blade, drift, cloud, sin, cos, T, white, fr } = kit;
  const { t, d, a, b, c, h, v, dx, dy, m } = z;
  if (pass === "ground") {
    cloud(z);
    for (let j = 0; j < 9; j++) {
      let f = j * T / 9;
      let x = cos(f), y = sin(f) * 0.38;
      const crack = [0, 21, x * 11, 21 + y * 11, x * 14 + y * 6, 21 + y * 13 - x * 1.5, x * 26, 21 + y * 26, x * 35 + y * 5, 21 + y * 35];
      stroke(crack, c, a, 2);
      if (j % 2 === 0) gleam(crack, fr(t * 0.45 + j * 0.5), white);
    }
    return;
  }
  if (!front) {
    mirror((s) => {
      let xx = 2 * v - dx * s * 3;
      const antler = [6, -14, 14, -19, 22, -23, 27 + xx, -31, 26 + xx, -39];
      for (let v1 of [antler, [18, -21, 17, -30, 19, -34], [22, -23, 31 + xx, -24, 36 + xx, -29], [26 + xx, -31, 32 + xx, -36]]) {
        path(a, v1, 3);
        path(b, v1, 2);
        path(h, v1);
      }
      for (let j = 0; j < 3; j++) gem(13 + j * 8 + xx, -18 - j * 4 + sin(t * 2 + j) * 2, 2, 4, a, b, c, h);
      for (let j = 4; j >= 0; j--) {
        let u = j / 4, x = 13 + u * 13, y = 22 - j * 0.6, Y = -15 + u * 17 - 6 * v + 3 * sin(j * 2 + t * 2.7), X = 18 + u * 20 - dx * s * 3 + sin(t * 1.8 + j) * 2;
        halo(X, Y, 12, b);
        blade(x, y, X, Y, 5, a, b, c, h);
        line(x, y, X * 0.55 + x * 0.45, Y * 0.55 + y * 0.45, c);
        if (j % 2 === 0) star(X, Y, h, 1);
      }
    });
    drift(z, 20, c, h, 19, 55);
  } else {
    for (let j = 0; j < 5; j++) {
      let u = t * 1.6 + j * T / 5, x = cos(u) * 25, y2 = 19 + 6 * sin(u) - 0.22 * x;
      if (sin(u) > 0) gem(x, y2, 3, 5, a, b, c, h);
    }
    let y = -32 + sin(t * 2);
    halo(0, y, 11, c);
    gem(0, y, 5, 8, a, b, c, h);
    star(0, y, c, 2);
  }
}
