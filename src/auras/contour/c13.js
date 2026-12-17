export const preset = {
  id: 'c13',
  name: 'Lotos zimowej zorzy',
  kind: 'contour',
  scene: 'Płatki zorzy',
  c: '#85ceff',
  light: '#edffff',
  metal: '#f196ff',
  alt: '#dbb1ff',
  dark: '#382060',
  accent: '#9180e9',
  effects: {
    trail: { shape: 'petal', spacing: 7, life: 0.9, count: 14 },
    stages: { idleAfter: 4, stopDuration: 0.8 },
    companion: { shape: 'wisp', distance: 29, side: 'right' },
    atmosphere: { shape: 'stars', strength: 0.9 },
    transform: { shape: 'lotus', period: 12, duration: 3.2 },
  },
};
export const scenery = { ground: 'winter', decoration: 'silk', sky: 'ice' };
