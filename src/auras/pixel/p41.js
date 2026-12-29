export const preset = { id: "p41", kind: "pixel", name: "Serce kwazara", order: 20, art: true, dark: "#0e0a2b", alt: "#421392", metal: "#963aff", c: "#f452ff", light: "#fff1be" };
export const scenery = { ground: "authored", motif: "quasar", motion: "chart", tint: "#230842", accent: "#ffad42" };
export function draw(z, pass, kit) {
  const front = pass === "front", { line, path, halo, arc, disc, at, alpha, stroke, glint, dash, gem, gleam, blade, drift, cloud, sin, cos, A, T, fr } = kit;
  const { t, d, a, b, c, h, v } = z;
  if (pass === "ground") {
    cloud(z);
    for (let i = 0; i < 5; i++) {
      let u = i * T / 5 + t;
      let q = [];
      for (let j = 0; j <= 15; j++) {
        let l = u + j * 0.13;
        q.push((10 + j * 1.7) * cos(l), 21 + (3 + j * 0.47) * sin(l));
      }
      stroke(q, i % 2 ? c : b, a, 2);
      gleam(q, fr(t * 0.74 + i * 0.14), h);
    }
    return;
  }
  const tilt = 0.22 * sin(t * 0.9) + z.face * 0.21 - 0.26, Y = -12 + z.dy * 3 - v * 4;
  if (!front) {
    at(0, Y, () => {
      halo(0, 0, 38, b, 0.9);
      for (let s of [-1, 1]) {
        let r = s * (23 + v * 10), x = -r * tilt;
        blade(0, 0, x, r, 6, a, b, c, h);
        line(0, 0, x, r, h, 2);
        for (let i = 0; i < 3; i++) {
          let q = fr(i / 3 + t * 0.7);
          alpha(1 - q, () => arc(x * q, r * q, 9 - 5 * q, 2, 0, T, c, 1, tilt));
        }
      }
      disc(0, 0, 21, 21, a);
      disc(0, 0, 19, 19, c);
      disc(0, 0, 17, 17, "#0b0615");
      arc(0, 0, 18, 18, 3 + sin(t) * 0.5, 2.4, h, 2);
      dash(0, 0, 23, 23, b, 9, t * 0.5, 0.86);
    });
  }
  for (let i = 0; i < 7; i++) {
    let r = 24 + i * 2.7, tint = [c, h, "#ffb642", "#ff6726", b, c, b][i];
    for (let j = 0; j < 2; j++) {
      let u = fr(t * (0.5 - i * 0.029) + j / 2 + i * 0.041) * T;
      let path1 = [];
      for (let k = 0; k <= 32; k++) {
        let f = u - k * 0.094, x = r * cos(f), y = Y + (0.26 * r + v * 3) * sin(f) + x * tilt;
        if ((sin(f) > 0 && A(x) > 12) === front) path1.push(x, y);
        else {
          if (path1.length > 2) path(tint, path1, i < 3 ? 2 : 1);
          path1 = [];
        }
        if (!k && (sin(f) > 0 && A(x) > 12) === front && j === 1) glint(x, y, i % 2 ? h : c, 2);
      }
      if (path1.length > 2) path(tint, path1, i < 3 ? 2 : 1);
    }
  }
  if (!front) {
    drift(z, 24, c, h, 24, 66);
    for (let j = 0; j < 3; j++) for (let s of [-1, 1]) {
      let u = t * 0.82 + j * 1.92, x = s * (29 + 9 * cos(u)), y = 7 + sin(u) * 15;
      halo(x, y, 5, c);
      gem(x, y, 2, 3, d, b, c, h);
    }
  } else if (z.ground) kit.floor(z, () => {
    dash(0, 22, 29, 8, c, 7, -t, 0.52);
    gem(0, 29, 4, 4, a, b, c, h);
  });
}
