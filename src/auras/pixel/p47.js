import { art } from '../../effects/living-art.js';
export const preset = {
  "id": "p47",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Smok przypływu",
  "order": 6,
  "art": true,
  "live": 6,
  "dark": "#102956",
  "alt": "#146499",
  "metal": "#08baba",
  "c": "#55ffdf",
  "light": "#fff4b3"
};
export const scenery = {"ground": "authored", "motif": "fish", "motion": "shoal", "tint": "#102956", "accent": "#08baba"};
export function draw(z, pass, kit) { art(5, z, pass, kit); }
