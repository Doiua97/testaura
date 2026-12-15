// Independent of the live map. Only the pixel renderer asks for a sprite crop.
export function encounters(catalog) {
  return [
    ['Ty · HD', 'nocturne'],
    ['Ty · pikselowa', 'p01'],
    ['Spotkanie · HD + pikselowa', 'nocturne', 'p01'],
    ['Spotkanie · dwie pikselowe', 'p01', 'p15'],
  ].map(([label, ...ids], i) => ({
    key: 'walk1.' + i,
    label,
    count: ids.length,
    patterns: ids.map((id) => catalog.get(id)),
    encounter: true,
  }));
}
export function walkingSheet(doc) {
  const Surface = doc.defaultView?.OffscreenCanvas;
  const sheet = Surface ? new Surface(96, 48) : doc.createElement('canvas');
  sheet.width = 96;
  sheet.height = 48;
  const g = sheet.getContext('2d');
  for (let i = 0; i < 3; i++) {
    const x = i * 32;
    g.fillRect(x + 10, 1, 12, 14);
    g.fillRect(x + 7, 15, 18, 21);
    g.fillRect(x + 6 + 2 * i, 36, 6, 12 - i);
    g.fillRect(x + 20 - 2 * i, 36, 6, 10 + i);
  }
  return sheet.transferToImageBitmap?.() ?? sheet;
}
