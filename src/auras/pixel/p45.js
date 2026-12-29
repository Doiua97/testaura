import { art } from '../../effects/living-art.js';
export const preset = {
  "id": "p45",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Jad skorpiona",
  "order": 4,
  "art": true,
  "live": 4,
  "dark": "#152132",
  "alt": "#124636",
  "metal": "#389949",
  "c": "#a4ed39",
  "light": "#f8ffa9"
};
export const scenery = {"ground": "authored", "motif": "cobra", "motion": "spore", "tint": "#152132", "accent": "#389949"};
export function draw(z, pass, kit) { art(3, z, pass, kit); }
