// Stable IDs separate from the classic p07–p12 patterns.
export const contours = [
  ['c07', 'Smok z jadeitu', 'Szlak smoka', '#6affbb', '#ffdc78', '#efffc8', '#6affbb', '#02463e'],
  ['c08', 'Spojrzenie Otchłani', 'Szczeliny Otchłani', '#eb91ff', '#ff6796', '#ffe880', '#ffa2fa', '#250c35'],
  ['c09', 'Korona szronu', 'Lodowy rozkwit', '#72d7ff', '#f2ffff', '#97c0ff', '#83ffff', '#17477e'],
  ['c10', 'Jedwabne sny', 'Ogród na wietrze', '#eea1ff', '#ffcc8f', '#ff9dda', '#a8f3ff', '#48205b'],
  ['c11', 'Przysięga serafina', 'Katedra światła', '#ffc855', '#fffbd3', '#8be7ff', '#ffe093', '#704117'],
  ['c12', 'Książę nocy', 'Karmazynowy przypływ', '#ff5968', '#ffc295', '#ff8eb2', '#ff6376', '#210f25'],
].map(([id, name, scene, c, light, metal, alt, dark]) => ({
  id,
  name,
  scene,
  c,
  light,
  metal,
  alt,
  dark,
  kind: 'contour',
}));
