import { surface } from '../../engine/surface.js';

// Small palette-indexed stamps. All wearers of one design share the same sheet.
const art = {
  spark: ['...2...', '..131..', '..232..', '1234321', '..232..', '..131..', '...2...'],
  frost: ['2..3..2', '.32323.', '..343..', '3344433', '..343..', '.32323.', '2..3..2'],
  petal: ['...22.', '..2442', '.24332', '23332.', '1322..', '11....'],
  star: [
    '.....1.....',
    '.....2.....',
    '..1.232.1..',
    '...23432...',
    '..2344432..',
    '12344444321',
    '..2344432..',
    '...23432...',
    '..1.232.1..',
    '.....2.....',
    '.....1.....',
  ],
  crystal: [
    '....1....',
    '...131...',
    '..13421..',
    '.1343221.',
    '134432221',
    '142232151',
    '142232151',
    '132232151',
    '132232151',
    '.122251..',
    '..1251...',
    '...11....',
  ],
  blade: [
    '....3....',
    '...343...',
    '...342...',
    '...342...',
    '...342...',
    '...342...',
    '...342...',
    '...342...',
    '...342...',
    '...231...',
    '51.232.15',
    '.5355535.',
    '..12521..',
    '....1....',
    '....5....',
    '...353...',
  ],
  wisp: [
    '......2....',
    '...2..32...',
    '...322231..',
    '..2342232..',
    '.234433332.',
    '.233333332.',
    '23211111232',
    '23214141232',
    '.321111123.',
    '.233333332.',
    '..1222221..',
    '....212....',
  ],
  bird: [
    '...........55..',
    '.........532...',
    '........34432..',
    '.......23241355',
    '.....22333321..',
    '...223344322...',
    '..323332221....',
    '.322221115.....',
    '22211...55.....',
    '21.............',
  ],
};
function stamp(g, rows, x, y, palette) {
  for (let j = 0; j < rows.length; j++) {
    const row = rows[j];
    for (let i = 0; i < row.length; i++) {
      if (row[i] === '.') continue;
      g.fillStyle = palette[row[i]];
      g.fillRect(x + i, y + j, 1, 1);
    }
  }
}
function feather(g, x, y, w, h, angle, p) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  for (let i = 0; i < h; i++) {
    const k = i / h,
      r = Math.max(1, Math.round(w * Math.sin(k * Math.PI) ** 0.7 * (1 - 0.42 * k)));
    g.fillStyle = p[1];
    g.fillRect(-r, -i, r * 2 + 1, 1);
    g.fillStyle = p[2];
    g.fillRect(-r + 1, -i, r, 1);
    g.fillStyle = p[5];
    g.fillRect(0, -i, r, 1);
    if (k < 0.82) {
      g.fillStyle = p[3];
      g.fillRect(0, -i, 1, 1);
    }
  }
  g.restore();
}
export function createStamps(p) {
  const fx = p.effects,
    palette = [null, p.dark, p.c, p.light, '#fffef9', p.metal];
  const image = surface(96, fx.transform ? 88 : 40),
    g = image.getContext('2d');
  const tiles = { image };
  function icon(name, shape, x, y) {
    const rows = art[shape],
      w = rows[0].length,
      h = rows.length;
    stamp(g, rows, x, y, palette);
    tiles[name] = [x, y, w, h];
  }
  icon('star', 'star', 0, 0);
  if (fx.trail) icon('mark', fx.trail.shape, 12, 0);
  if (fx.orbit) icon('orb', fx.orbit.shape, 21, 0);
  if (fx.companion) {
    icon('pet', fx.companion.shape, 34, 0);
    if (fx.companion.shape === 'bird') {
      for (let i = 0; i < 3; i++) {
        g.save();
        g.translate(11 + i * 23, 28);
        for (let n = 0; n < 5; n++) feather(g, 2 - n, 0, 2, 10 - n, -1.25 + i * 0.8 + n * 0.22, palette);
        g.restore();
      }
      tiles.wings = [
        [0, 17, 22, 22],
        [23, 17, 22, 22],
        [46, 17, 22, 22],
      ];
    }
  }
  const glow = g.createRadialGradient(82, 15, 0, 82, 15, 14);
  glow.addColorStop(0, p.light + 'e4');
  glow.addColorStop(0.35, p.c + '84');
  glow.addColorStop(1, p.c + '00');
  g.fillStyle = glow;
  g.fillRect(68, 1, 28, 28);
  tiles.glow = [68, 1, 28, 28];
  if (fx.transform) {
    g.save();
    g.translate(48, 85);
    const phoenix = fx.transform.shape === 'phoenix';
    for (let side of [-1, 1]) {
      g.save();
      g.scale(side, 1);
      if (phoenix) {
        for (let j = 0; j < 9; j++) {
          const a = j / 8;
          feather(g, 4 + 12 * a, -7 * a, 4, 36 - 11 * a, 0.75 + a, palette);
          feather(g, 3 + 6 * a, -3 * a, 2, 22 - 9 * a, 0.91 + a, palette);
        }
      } else {
        for (let j = 4; j >= 0; j--) feather(g, 0, 0, 9, 38 - j * 2, j * 0.35, palette);
      }
      g.restore();
    }
    if (phoenix) {
      feather(g, 0, 0, 5, 21, 0, palette);
      stamp(g, art.bird, -8, -24, palette);
      stamp(g, art.star, -5, -34, palette);
    } else stamp(g, art.crystal, -4, -14, palette);
    g.restore();
    tiles.crest = [0, 40, 96, 48];
  }
  return tiles;
}

export function print(g, a, tile, x, y, scale = 1) {
  const w = Math.max(1, Math.round(tile[2] * scale)),
    h = Math.max(1, Math.round(tile[3] * scale));
  g.drawImage(
    a.image,
    tile[0],
    tile[1],
    tile[2],
    tile[3],
    Math.round(x - w / 2),
    Math.round(y - h / 2),
    w,
    h,
  );
}
