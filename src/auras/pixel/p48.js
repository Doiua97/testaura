import { art } from '../../effects/living-art.js';
export const preset = {
  "id": "p48",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Świt serafina",
  "order": 7,
  "art": true,
  "live": 7,
  "dark": "#765039",
  "alt": "#b18045",
  "metal": "#f7be53",
  "c": "#fff1be",
  "light": "#ffffff"
};
export const scenery = {"ground": "authored", "motif": "sunburst", "motion": "solar", "tint": "#765039", "accent": "#f7be53"};
export function draw(z, pass, kit) { art(6, z, pass, kit); }
