import { art } from '../../effects/living-art.js';
export const preset = {
  "id": "p50",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Pawi majestat",
  "order": 9,
  "art": true,
  "live": 9,
  "dark": "#092743",
  "alt": "#05507e",
  "metal": "#03a3ac",
  "c": "#5afac3",
  "light": "#ffe47d"
};
export const scenery = {"ground": "authored", "motif": "wolf", "motion": "aurora", "tint": "#092743", "accent": "#03a3ac"};
export function draw(z, pass, kit) { art(8, z, pass, kit); }
