// Independent of the live map. Only the pixel renderer asks for a sprite crop.
export function encounters(catalog) {
  return [
    ['Ty · ogony', 'p01'],
    ['Ty · ogony z obrotami', 'p01'],
    ['Spotkanie · wspólne ogony', 'p01', 'p01'],
    ['Spotkanie · wspólne ogony z obrotami', 'p01', 'p01'],
  ].map(([label, ...ids], i) => ({
    key: 'walk3.' + i,
    turn: i % 2 === 1,
    label,
    count: ids.length,
    patterns: ids.map((id) => catalog.get(id)),
    encounter: true,
  }));
}
export function walkingSheet(doc, style = 0) {
  const Surface = doc.defaultView?.OffscreenCanvas;
  const sheet = Surface ? new Surface(96, 48) : doc.createElement('canvas');
  sheet.width = 96;
  sheet.height = 48;
  const g = sheet.getContext('2d');
  for (let i = 0; i < 3; i++) {
    const x = i * 32;
    if (style) {
      g.fillStyle = ['#7b344b', '#315480', '#32594e', '#6a4979'][style % 4];
      const spread = style % 6;
      g.fillRect(x + 4 - spread / 2, 18, 24 + spread, 4 + (style % 7));
      g.fillRect(x + 7 - (style % 3), 2, 18 + 2 * (style % 3), 6);
      if (style % 2) g.fillRect(x + 24, 10 + i, 3, 33);
      if (style % 4 > 1) g.fillRect(x + 2, 24 - i, 10, 13);
    }
    g.fillRect(x + 10, 1, 12, 14);
    g.fillRect(x + 7, 15, 18, 21);
    g.fillRect(x + 6 + 2 * i, 36, 6, 12 - i);
    g.fillRect(x + 20 - 2 * i, 36, 6, 10 + i);
  }
  return sheet.transferToImageBitmap?.() ?? sheet;
}
