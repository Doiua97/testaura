import { art } from '../../effects/living-art.js';
export const preset = {
  "id": "p42",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Żar feniksa",
  "order": 1,
  "art": true,
  "live": 1,
  "dark": "#801431",
  "alt": "#d22a19",
  "metal": "#ff6118",
  "c": "#ffb32a",
  "light": "#fff6ae"
};
export const scenery = {"ground": "authored", "motif": "sunburst", "motion": "rise", "tint": "#801431", "accent": "#ff6118"};
export function draw(z, pass, kit) { art(0, z, pass, kit); }
