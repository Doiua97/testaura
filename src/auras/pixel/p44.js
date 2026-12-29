import { art } from '../../effects/living-art.js';
export const preset = {
  "id": "p44",
  "kind": "pixel",
  "baseScale": 100,
  "name": "Lodowe ostrza",
  "order": 3,
  "art": true,
  "live": 3,
  "dark": "#152859",
  "alt": "#1956a2",
  "metal": "#468fea",
  "c": "#71ebff",
  "light": "#efffff"
};
export const scenery = {"ground": "authored", "motif": "snow", "motion": "drift", "tint": "#152859", "accent": "#468fea"};
export function draw(z, pass, kit) { art(2, z, pass, kit); }
