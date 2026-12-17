// One specification supplies both the CLI templates and the build checks.
// Numeric ranges are in seconds, local pixels and radians per second.
const options = {
  trail: {
    shape: ['spark', 'frost', 'petal'],
    spacing: [8, 4, 32],
    life: [0.65, 0.12, 2],
    count: [10, 1, 24],
  },
  inertia: { length: [24, 8, 42], response: [0.14, 0.04, 0.6] },
  stages: { idleAfter: [4, 1, 60], stopDuration: [0.65, 0.2, 1] },
  orbit: {
    shape: ['crystal', 'blade', 'star'],
    count: [3, 1, 8],
    radius: [34, 16, 56],
    speed: [1.65, 0.15, 6],
  },
  companion: { shape: ['bird', 'wisp'], distance: [33, 20, 48], side: ['left', 'right'] },
  atmosphere: { shape: ['wind', 'stars'], strength: [0.7, 0.1, 1] },
  transform: { shape: ['phoenix', 'lotus'], period: [15, 4, 120], duration: [2.6, 1, 6] },
};
export function template(names) {
  const effects = {};
  for (const name of names === 'all' ? Object.keys(options) : names.split(',')) {
    if (!Object.hasOwn(options, name) || Object.hasOwn(effects, name))
      throw Error('Wybierz po jednym z: ' + Object.keys(options).join(', '));
    effects[name] = Object.fromEntries(Object.entries(options[name]).map(([key, [value]]) => [key, value]));
  }
  return effects;
}
export function checkEffects(effects, fields, check) {
  fields(effects, 'effects', Object.keys(options));
  check(Object.keys(effects).length, 'effects');
  for (const [name, settings] of Object.entries(effects)) {
    const spec = options[name],
      path = 'effects.' + name;
    fields(settings, path, Object.keys(spec));
    for (const [key, allowed] of Object.entries(spec)) {
      const value = settings[key];
      const ok =
        typeof allowed[0] === 'string'
          ? allowed.includes(value)
          : Number.isFinite(value) &&
            value >= allowed[1] &&
            value <= allowed[2] &&
            (key !== 'count' || Number.isInteger(value));
      check(ok, path + '.' + key);
    }
    if (name === 'transform') check(settings.duration < settings.period, path + '.duration');
    if (name === 'stages') check(settings.stopDuration < settings.idleAfter, path + '.idleAfter');
  }
}
