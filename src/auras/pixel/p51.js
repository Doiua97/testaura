export const preset = {
  "id": "p51",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Duch Pradawnej Bestii",
  "order": 10,
  "art": true,
  "live": 10,
  "dark": "#06212b",
  "alt": "#095057",
  "metal": "#049881",
  "c": "#22ffc3",
  "light": "#baffdf"
};
export const scenery = {"ground": "authored", "motif": "wolf", "motion": "aurora", "tint": "#06212b", "accent": "#049881"};
export function draw(z, pass, kit) { return kit.direct(z, pass); }
