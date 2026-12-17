import { walkingSheet } from './encounters.js';

// One or more independent sheets with three cells each. These objects never enter the game's player registry.
export function actors(doc, count, styles = 1, stagger = false) {
  const sheets = Array.from({ length: styles }, (_, i) => walkingSheet(doc, i));
  const list = Array.from({ length: count }, (_, slot) => ({
    slot,
    virtualWearer: true,
    sprite: sheets[slot % styles],
    d: { id: slot + 1 },
    imgLoaded: true,
    fw: 32,
    fh: 48,
    getCharacterLeft() {
      return this.x - 16;
    },
    getCharacterTop() {
      return this.y - 46;
    },
    getOrder() {
      return this.ry + 1;
    },
    drawIcon(g) {
      g.drawImage(sheets[slot % styles], this.cell * 32, 0, 32, 48, 0, 0, 32, 48);
    },
    draw(g) {
      g.drawImage(sheets[slot % styles], this.cell * 32, 0, 32, 48, this.x - 16, this.y - 46, 32, 48);
    },
  }));
  function place(tick, w, h, move = true) {
    const cols = Math.ceil(Math.sqrt((count * w) / h)),
      rows = Math.ceil(count / cols);
    for (const a of list) {
      const i = a.slot,
        phase = i * 2.39 + tick * 0.072;
      a.x = Math.round((((i % cols) + 0.5 + (move ? 0.23 * Math.sin(phase) : 0)) * w) / cols);
      a.y = Math.round(
        ((Math.floor(i / cols) + 0.5 + (move ? 0.18 * Math.cos(phase) : 0)) * (h - 48)) / rows + 46,
      );
      a.rx = a.x / 32;
      a.ry = a.y / 32;
      const step = stagger ? tick + (i % 6) : tick;
      a.cell = move ? (Math.floor(step / 6) + i) % 3 : 0;
      a.dir = a.d.dir = move ? (Math.floor((tick + (stagger ? i % 15 : 0)) / 15) + i) % 4 : 0;
    }
    return list;
  }
  return {
    list,
    place,
    dispose() {
      for (const sheet of sheets) sheet.close?.();
    },
  };
}
