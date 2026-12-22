export const preset = {
  id: "p26",
  kind: "pixel",
  name: "Oddech kniei",
  order: 5,
  art: true,
  dark: "#062024",
  alt: "#095449",
  metal: "#16ae6d",
  c: "#86e046",
  light: "#fffbb2"
};
export const scenery = { ground: "authored", motif: "leaf", motion: "petal", tint: "#052e24", accent: "#abef62" };
export function draw(z, pass, kit) {
  const front = pass === "front", { box, line, path, star, halo, disc, poly, at, mirror, stroke, curl, blade, drift, cloud, sin, cos, PI, R, T, gold, milk, white, shade, wave } = kit;
  let { d, a, b, c, h, t, v, dx, dy, side } = z;
  if (pass === "ground") {
    cloud(z);
    disc(0, 22, 28, 8, a);
    mirror((s) => {
      curl(18, 23, 14, PI / 2, c, 1, 0.48);
      curl(24, 18, 11, 0, b, 2, 0.56);
      for (let j = 0; j < 9; j++) {
        let x = 10 + j * 2, y = 26 - 12 * wave(j * 4);
        blade(x, y, x + 4 + 5 * sin(j), y - 6 - 4 * sin(j * 3), 2, d, b, c, h);
      }
    });
    drift(z, 29, c, h);
    return;
  }
  let q = side ? -z.face : 1;
  at(0, 0, () => {
    let nod = 2.2 * sin(t * 2.6) - 3 * v, X = 13 - 4 * v + 1.5 * cos(t * 2), Y = -28 + nod;
    function pos(f) {
      let u = f * T * 1.35 - 1.23, r = 25 + 5 * sin(f * PI);
      return [r * cos(u) + 1.5 * sin(f * 19 + t * 3) - dx * q * 5 * f, (Y + 3) * (1 - f) + 27 * f + 6 * sin(3 * PI * f) + 1.2 * sin(f * 12 + t * 2)];
    }
    for (let j = 112; j >= 0; j--) {
      let f = j / 112;
      if (f > 0.8 !== front) continue;
      let [x, y] = pos(f), w = R((4.8 - 3.1 * f) * (1 - f ** 9));
      if (j % 4 === 0) blade(x, y, x + Math.sign(x) * w * 1.75, y - 4, 2, a, b, c, h);
      disc(x, y, w + 1, w + 1, d);
      disc(x, y, w, w, a);
      disc(x - 1, y - 1, w * 0.76, w * 0.7, b);
    }
    for (let j = 1; j <= 110; j += 2) {
      let f = j / 112;
      if (f > 0.8 !== front) continue;
      let [x, y] = pos(f), [X1, Y1] = pos(f + 8e-3), w = 4.2 * (1 - f * 0.82), u = Math.atan2(Y1 - y, X1 - x) + PI / 2;
      let x1 = cos(u), y1 = sin(u);
      box(x - x1 * w, y - y1 * w, gold, 2, 1);
      box(x + x1 * w, y + y1 * w, c, 2, 1);
      if (j % 4 === 1) {
        line(x - x1 * 2, y - y1 * 2, x, y, c);
        box(x, y, h);
      }
    }
    if (!front) at(X, Y, () => {
      let p = [-10, 3, -4, -1, -6, -7, 0, -5, 6, -6, 9, -3, 13, -1, 8, 2, 8, 5, 0, 6, -6, 7, -10, 5];
      poly(a, p);
      path(d, p, 2);
      for (let j = 0; j < 4; j++) blade(3 + j, 2 - j, 12 + j * 2, 4 - j * 4, 3, d, b, c, h);
      stroke([0, -3, 5, -10, 8, -11, 11, -14], gold, shade, 2);
      line(7, -11, 13, -11, milk);
      stroke([-3, -2, -1, -8, -3, -12], gold, shade, 2);
      path(c, [-11, 3, -6, 2, -1, -2, 6, -4]);
      path(gold, [-10, 6, -6, 6, 0, 4, 4, 6]);
      line(-3, -1, 2, -2, d, 3);
      line(-3, 0, 1, -1, h);
      box(-2, 0, white, 2, 1);
      box(-9, 3, h);
      box(-6, 6, h, 1, 2);
      stroke([-8, 4, -13, 3, -16, 0, -20, -1, -24, 1 + sin(t * 3)], gold, a);
      path(h, [-7, 6, -10, 9, -15, 8 + sin(t * 4)]);
    });
  }, q);
  if (front) {
    halo(-15, 13, 8, c);
    star(-15, 13, h, 2);
  }
}
