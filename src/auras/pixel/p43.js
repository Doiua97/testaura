import { art } from '../../effects/living-art.js';
export const preset = {
  "id": "p43",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Krew zmierzchu",
  "order": 2,
  "art": true,
  "live": 2,
  "dark": "#220d27",
  "alt": "#500e31",
  "metal": "#a9113d",
  "c": "#f63454",
  "light": "#ffd1b9"
};
export const scenery = {"ground": "authored", "motif": "oni", "motion": "fly", "tint": "#220d27", "accent": "#a9113d"};
export function draw(z, pass, kit) { art(1, z, pass, kit); }
