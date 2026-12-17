export const preset = {
  id: 'p21',
  name: 'Skrzydła przesilenia',
  kind: 'pixel',
  order: 20,
  c: '#ff7536',
  light: '#fff3b7',
  metal: '#ffc72f',
  alt: '#ffad56',
  dark: '#7d1a42',
  effects: {
    trail: { shape: 'spark', spacing: 9, life: 0.62, count: 10 },
    inertia: { length: 28, response: 0.16 },
    stages: { idleAfter: 3.5, stopDuration: 0.64 },
    orbit: { shape: 'blade', count: 3, radius: 36, speed: 1.85 },
    companion: { shape: 'bird', distance: 33, side: 'left' },
    atmosphere: { shape: 'wind', strength: 0.76 },
    transform: { shape: 'phoenix', period: 14, duration: 2.8 },
  },
};
export const scenery = {
  ground: 'sun',
  motif: 'flame',
  count: 6,
  tint: '#411431',
  accent: '#ffbc4c',
  motion: 'rise',
};

export function draw({ t, front, C, H, D, ring, star, glow, line, dust }) {
  if (front) {
    dust(11, H, 30, 44);
    return;
  }
  const bob = 2 * Math.sin(t * 2.7);
  glow(0, -29, 36, C, 0.27);
  ring(0, -28, 25, 25, D, 0.85);
  for (let i = 0; i < 8; i++) {
    const a = t * 0.42 + (i * Math.PI) / 4;
    ring(0, -28, 25, 25, H, 0.8, a, 0.54);
    const x = 27 * Math.cos(a),
      y = 27 * Math.sin(a);
    line(x, y - 28, 1.14 * x, 1.14 * y - 28, C, 0.95, 2);
    star(x, y - 28, 2, H, 0.92);
  }
  for (const d of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = d * (32 - i * 2),
        y = -49 + i * 6 + bob;
      line(13 * d, -21 + i * 2, x, y, D, 0.9, 4);
      line(13 * d, -21 + i * 2, x, y, C, 1, 2);
      line(x, y, x - 5 * d, y + 7, H, 0.9);
    }
  }
  star(0, -55 + bob, 4, H);
}
